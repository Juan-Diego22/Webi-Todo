import { makeAutoObservable, runInAction } from 'mobx'
import { createTask, deleteTask, fetchTasks, moveTask, updateTask } from '../api/tasks'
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

// Datos que captura el formulario de crear o editar; el orden lo asigna el backend.
export interface TaskInput {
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

export type TasksByStatus = Record<TaskStatus, Task[]>

function emptyColumns(): TasksByStatus {
  return { todo: [], 'in-progress': [], done: [] }
}

// Modela el tablero: las tareas de cada columna, tal como las devuelve el backend (ya ordenadas).
export class BoardStore {
  columns: TasksByStatus = emptyColumns()
  // true cuando ya se completó al menos una carga correcta.
  loaded = false
  // Mensaje de la última carga fallida; null si la última carga salió bien.
  loadError: string | null = null

  // Tareas cuyo movimiento aún no confirma el backend (id → movimientos pendientes de esa tarea).
  updating = new Map<string, number>()

  private readonly session: SessionStore
  // Identifica la última carga pedida: una respuesta antigua no pisa a una más reciente.
  private latestLoad = 0
  // Cola que mantiene en orden las peticiones de movimiento, y cuántas hay sin terminar.
  private moveQueue: Promise<unknown> = Promise.resolve()
  private movesInFlight = 0

  constructor(session: SessionStore) {
    this.session = session
    makeAutoObservable<BoardStore, 'session' | 'latestLoad' | 'moveQueue' | 'movesInFlight'>(this, {
      session: false,
      latestLoad: false,
      moveQueue: false,
      movesInFlight: false,
    })
  }

  // Tareas de una columna, en el orden que entrega el backend.
  tasksByStatus(status: TaskStatus): Task[] {
    return this.columns[status]
  }

  // Recarga todas las columnas con una sola consulta. No lanza: si falla, deja `loadError`
  // y conserva lo que ya se mostraba.
  async loadTasks(): Promise<void> {
    const load = ++this.latestLoad
    try {
      const columns = await fetchTasks(this.session)
      if (load !== this.latestLoad) return
      runInAction(() => {
        this.columns = columns
        this.loaded = true
        this.loadError = null
      })
    } catch {
      if (load !== this.latestLoad) return
      runInAction(() => {
        this.loadError = 'No se pudo cargar el tablero.'
      })
    }
  }

  // Crea la tarea en el backend y recarga el tablero para reflejar el estado real.
  // Si la creación falla, el error se propaga y el tablero no cambia.
  async createTask(input: TaskInput): Promise<void> {
    await createTask(this.session, input)
    await this.loadTasks()
  }

  // Elimina la tarea con ese `id` y recarga el tablero.
  // Si la eliminación falla, el error se propaga y el tablero no cambia.
  async deleteTask(id: string): Promise<void> {
    await deleteTask(this.session, id)
    await this.loadTasks()
  }

  // true mientras el movimiento de esa tarea aún se está guardando en el backend.
  isUpdating(id: string): boolean {
    return this.updating.has(id)
  }

  // Mueve la tarea a la posición `index` de la columna `status`.
  // - La parte síncrona (antes del primer `await`) reubica la tarjeta en el estado local al instante,
  //   para que al soltarla no vuelva al origen mientras el backend responde. Quien la llame desde el
  //   arrastre debe invocarla dentro de `flushSync` para que ese cambio se pinte antes de que la
  //   librería termine su animación de soltado.
  // - Después se persiste. Las peticiones salen en fila, una tras otra, para que el backend aplique
  //   los movimientos en el mismo orden en que el usuario los hizo.
  // - Cuando ya no queda ninguno pendiente se recarga el tablero: reconcilia con lo guardado y, si
  //   alguna petición falló, devuelve las tarjetas a su posición real. El error se propaga.
  async moveTask(id: string, status: TaskStatus, index: number): Promise<void> {
    const source = (Object.keys(this.columns) as TaskStatus[]).find((s) =>
      this.columns[s].some((t) => t.id === id),
    )
    if (!source) return
    const task = this.columns[source].find((t) => t.id === id)!

    this.columns[source] = this.columns[source].filter((t) => t.id !== id)
    const target = [...this.columns[status]]
    target.splice(Math.min(Math.max(index, 0), target.length), 0, { ...task, status })
    this.columns[status] = target

    // Una carga anterior aún en vuelo traería el estado previo al movimiento: se descarta.
    this.latestLoad++
    this.updating.set(id, (this.updating.get(id) ?? 0) + 1)
    this.movesInFlight++

    const request = this.moveQueue.then(() => moveTask(this.session, id, status, index))
    this.moveQueue = request.catch(() => undefined)

    let failure: unknown
    try {
      await request
    } catch (error) {
      failure = error ?? new Error('No se pudo mover la tarea')
    }

    runInAction(() => {
      const left = (this.updating.get(id) ?? 1) - 1
      if (left > 0) this.updating.set(id, left)
      else this.updating.delete(id)
      this.movesInFlight--
    })
    if (this.movesInFlight === 0) await this.loadTasks()
    if (failure) throw failure
  }

  // Edita la tarea con ese `id` (el `_id` de Mongo) y recarga el tablero: si cambió de estado,
  // aparece en su nueva columna. Si la edición falla, el error se propaga y el tablero no cambia.
  async updateTask(id: string, input: TaskInput): Promise<void> {
    await updateTask(this.session, id, input)
    await this.loadTasks()
  }
}
