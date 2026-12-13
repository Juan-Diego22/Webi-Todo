import type { SessionStore } from '../stores/SessionStore'
import type { Task, TaskInput, TasksByStatus, TaskStatus } from '../stores/BoardStore'
import { apiRequest } from './client'

type Session = Pick<SessionStore, 'tokens' | 'refresh'>

// Forma de la tarea tal como la devuelve el backend.
interface TaskDto {
  id: string
  title: string
  description?: string
  assignee?: string
  dueDate?: string
  status: TaskStatus
}

function toTask(dto: TaskDto): Task {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description ?? '',
    assignee: dto.assignee ?? '',
    dueDate: dto.dueDate ?? null,
    status: dto.status,
  }
}

// GET /api/tasks: todas las tareas agrupadas por columna y ya ordenadas por el backend.
export async function fetchTasks(session: Session): Promise<TasksByStatus> {
  const dto = (await apiRequest(session, '/api/tasks', { method: 'GET' })) as Record<TaskStatus, TaskDto[]>
  return {
    todo: dto.todo.map(toTask),
    'in-progress': dto['in-progress'].map(toTask),
    done: dto.done.map(toTask),
  }
}

// POST /api/tasks: el backend asigna el orden (al final de la columna).
export async function createTask(session: Session, input: TaskInput): Promise<void> {
  await apiRequest(session, '/api/tasks', { method: 'POST', body: input })
}

// DELETE /api/tasks/:id: elimina la tarea.
export async function deleteTask(session: Session, id: string): Promise<void> {
  await apiRequest(session, `/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// PUT /api/tasks/:id/position: coloca la tarea en `index` de la columna `status`; el backend
// recalcula el orden de las columnas afectadas.
export async function moveTask(session: Session, id: string, status: TaskStatus, index: number): Promise<void> {
  await apiRequest(session, `/api/tasks/${encodeURIComponent(id)}/position`, {
    method: 'PUT',
    body: { status, index },
  })
}

// PUT /api/tasks/:id: reemplaza los campos editables de la tarea. Si cambia el estado,
// el backend la pasa al final de la nueva columna.
export async function updateTask(session: Session, id: string, input: TaskInput): Promise<void> {
  await apiRequest(session, `/api/tasks/${encodeURIComponent(id)}`, { method: 'PUT', body: input })
}
