import { makeAutoObservable, runInAction } from 'mobx'
import { createTask } from '../api/tasks'
import type { SessionStore } from './SessionStore'

export type TaskStatus = 'todo' | 'in-progress' | 'done'

export interface Task {
  id: string
  title: string
  description: string
  // Fecha de vencimiento en formato ISO (YYYY-MM-DD); null si no tiene.
  dueDate: string | null
  // Persona asignada como texto abierto (la solución aún no modela usuarios).
  assignee: string
  status: TaskStatus
}

// Datos que captura el formulario de creación; el orden lo asigna el backend.
export interface NewTask {
  title: string
  description?: string
  assignee?: string
  // YYYY-MM-DD
  dueDate?: string
  status: TaskStatus
}

export interface BoardColumn {
  status: TaskStatus
  title: string
}

// Columnas del tablero, en el orden en que se muestran.
export const BOARD_COLUMNS: BoardColumn[] = [
  { status: 'todo', title: 'To Do' },
  { status: 'in-progress', title: 'In progress' },
  { status: 'done', title: 'Done' },
]

// Datos de prueba: se reemplazarán por los del backend al conectar el tablero.
const SEED_TASKS: Task[] = [
  {
    id: 't1',
    title: 'Definir el modelo de tareas',
    description: 'Acordar los campos de la tarjeta y cómo se guardará el orden dentro de cada columna.',
    dueDate: '2026-12-10',
    assignee: 'Ana Torres',
    status: 'todo',
  },
  {
    id: 't2',
    title: 'Diseñar el formulario de creación',
    description: 'Formulario con título, descripción, fecha de vencimiento y persona asignada.',
    dueDate: '2026-12-12',
    assignee: 'Luis Ramírez',
    status: 'todo',
  },
  {
    id: 't3',
    title: 'Revisar criterios de aceptación',
    description: 'Validar con el equipo que los criterios del slice cubren todos los casos.',
    dueDate: null,
    assignee: 'Marta Ruiz',
    status: 'todo',
  },
  {
    id: 't4',
    title: 'Crear endpoints del microservicio',
    description: 'Endpoints de crear, consultar, editar y eliminar tareas sobre MongoDB.',
    dueDate: '2026-12-15',
    assignee: 'Carlos Peña',
    status: 'in-progress',
  },
  {
    id: 't5',
    title: 'Maquetar el tablero',
    description: 'Tres columnas con conteo, scroll propio y tarjetas siguiendo el tema.',
    dueDate: '2026-12-08',
    assignee: 'Ana Torres',
    status: 'in-progress',
  },
  {
    id: 't6',
    title: 'Configurar el proxy de Vite',
    description: 'Enrutar las llamadas del frontend al microservicio sin configurar CORS.',
    dueDate: '2026-12-01',
    assignee: 'Luis Ramírez',
    status: 'done',
  },
  {
    id: 't7',
    title: 'Implementar el login con Cognito',
    description: 'Flujo Authorization Code + PKCE, sesión en store y cierre de sesión.',
    dueDate: '2026-11-28',
    assignee: 'Marta Ruiz',
    status: 'done',
  },
  {
    id: 't8',
    title: 'Aplicar el tema base',
    description: 'Tokens de color, tipografía y estilos base disponibles para toda la app.',
    dueDate: null,
    assignee: 'Carlos Peña',
    status: 'done',
  },
]

// Tarjetas extra en To Do para comprobar visualmente el scroll interno de la columna.
const EXTRA_TODO_TASKS: Task[] = [
  ['Definir esquema de la colección en MongoDB', 'Campos, índices y tipos de la colección de tareas.', '2026-12-14', 'Carlos Peña'],
  ['Crear endpoint GET de tareas', 'Devolver las tareas agrupadas por estado y ordenadas.', '2026-12-16', 'Carlos Peña'],
  ['Crear endpoint POST de tareas', 'Alta de tarea con el estado de la columna y orden al final.', '2026-12-16', 'Luis Ramírez'],
  ['Crear endpoint PUT de tareas', 'Edición de título, descripción, estado y fecha.', '2026-12-17', 'Luis Ramírez'],
  ['Crear endpoint DELETE de tareas', 'Eliminar una tarea existente por su identificador.', '2026-12-17', 'Marta Ruiz'],
  ['Middleware de validación de token', 'Validar el access token de Cognito antes de responder.', '2026-12-18', 'Ana Torres'],
  ['Cliente HTTP del frontend', 'Envolver fetch para enviar el access token en cada petición.', '2026-12-18', 'Ana Torres'],
  ['Cargar el tablero desde el backend', 'Reemplazar los datos de prueba por la consulta al microservicio.', '2026-12-19', 'Marta Ruiz'],
  ['Botón "+" en cada columna', 'Abrir el formulario de creación desde la columna elegida.', '2026-12-20', 'Ana Torres'],
  ['Formulario de creación de tarea', 'Capturar título, descripción, fecha y persona asignada.', '2026-12-21', 'Luis Ramírez'],
  ['Formulario de edición de tarea', 'Permitir cambiar los campos y el estado de una tarjeta.', '2026-12-22', 'Luis Ramírez'],
  ['Confirmación al eliminar', 'Pedir confirmación antes de quitar una tarjeta.', null, 'Marta Ruiz'],
  ['Estados vacíos de columna', 'Mensaje amable cuando una columna no tiene tarjetas.', null, 'Carlos Peña'],
  ['Manejo de errores de red', 'Mostrar aviso cuando falle una operación contra el backend.', '2026-12-23', 'Carlos Peña'],
  ['Pruebas del flujo CRUD', 'Verificar crear, editar y eliminar de punta a punta.', '2026-12-28', 'Marta Ruiz'],
].map(([title, description, dueDate, assignee], i) => ({
  id: `todo-extra-${i + 1}`,
  title: title as string,
  description: description as string,
  dueDate: dueDate as string | null,
  assignee: assignee as string,
  status: 'todo' as const,
}))

// Modela el tablero: la lista de tareas y su agrupación por estado.
export class BoardStore {
  tasks: Task[] = [...SEED_TASKS, ...EXTRA_TODO_TASKS]

  private readonly session: SessionStore

  constructor(session: SessionStore) {
    this.session = session
    makeAutoObservable<BoardStore, 'session'>(this, { session: false })
  }

  // Crea la tarea en el backend y, si sale bien, la agrega al final de su columna.
  // Si el backend falla, el error se propaga y el tablero no cambia.
  async createTask(input: NewTask): Promise<Task> {
    const task = await createTask(this.session, input)
    runInAction(() => this.tasks.push(task))
    return task
  }

  // Tareas de una columna, en el orden en que están en la lista.
  tasksByStatus(status: TaskStatus): Task[] {
    return this.tasks.filter((task) => task.status === status)
  }

  countByStatus(status: TaskStatus): number {
    return this.tasksByStatus(status).length
  }
}
