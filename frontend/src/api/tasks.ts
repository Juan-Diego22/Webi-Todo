import type { SessionStore } from '../stores/SessionStore'
import type { NewTask, Task, TaskStatus } from '../stores/BoardStore'
import { apiRequest } from './client'

// Forma de la tarea tal como la devuelve el backend.
interface TaskDto {
  id: string
  title: string
  description?: string
  assignee?: string
  dueDate?: string
  status: TaskStatus
}

// POST /api/tasks: el backend asigna el orden (al final de la columna) y devuelve la tarea creada.
export async function createTask(
  session: Pick<SessionStore, 'tokens' | 'refresh'>,
  input: NewTask,
): Promise<Task> {
  const dto = (await apiRequest(session, '/api/tasks', { method: 'POST', body: input })) as TaskDto
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description ?? '',
    assignee: dto.assignee ?? '',
    dueDate: dto.dueDate ?? null,
    status: dto.status,
  }
}
