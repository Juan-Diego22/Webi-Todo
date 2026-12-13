import { Router, type Response } from 'express'
import { Error as MongooseError } from 'mongoose'
import { requireAuth } from '../auth.js'
import { TASK_STATUSES, TaskModel, type TaskStatus } from '../models/Task.js'

export const tasksRouter = Router()

// Todas las rutas de tareas exigen un access token válido.
tasksRouter.use(requireAuth)

function isTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === 'string' && (TASK_STATUSES as readonly string[]).includes(value)
}

const OBJECT_ID = /^[a-f\d]{24}$/i

// Orden de una tarea que entra a una columna: el máximo de la columna + 1
// (0 si está vacía o ninguna tarea tiene `order` numérico).
async function nextOrder(status: TaskStatus): Promise<number> {
  const last = await TaskModel.findOne({ status }).sort({ order: -1 }).select('order').lean()
  return typeof last?.order === 'number' ? last.order + 1 : 0
}

interface EditableFields {
  title: unknown
  description: unknown
  assignee: unknown
  dueDate: unknown
  status: TaskStatus
}

// Actualiza la tarea con ese `_id`; devuelve null si el id no es válido o no existe.
// Si cambia de columna, pasa al final de la nueva; si no, conserva su posición.
export async function updateTaskById(id: string, fields: EditableFields) {
  const task = OBJECT_ID.test(id) ? await TaskModel.findById(id) : null
  if (!task) return null

  if (fields.status !== task.status) task.order = await nextOrder(fields.status)
  task.set({
    title: fields.title,
    description: fields.description ?? '',
    assignee: fields.assignee ?? '',
    // Una fecha vacía equivale a "sin fecha": se elimina el campo.
    dueDate: fields.dueDate || undefined,
    status: fields.status,
  })
  return task.save()
}

// Ids de las tareas de una columna en su orden actual (desempate por `_id` para que sea estable).
async function columnIds(status: TaskStatus, excludeId?: string): Promise<string[]> {
  const tasks = await TaskModel.find(excludeId ? { status, _id: { $ne: excludeId } } : { status })
    .sort({ order: 1, _id: 1 })
    .select('_id')
    .lean()
  return tasks.map((t) => String(t._id))
}

// Mueve la tarea a `index` dentro de la columna `status` (0 = al inicio; un índice mayor que el
// tamaño de la columna equivale a "al final"). Reinserta la tarjeta y recalcula `order` como 0..n-1
// en la columna destino; si cambió de columna, también recompacta la de origen.
// Devuelve false si el id no es válido o no existe.
export async function moveTaskById(id: string, status: TaskStatus, index: number): Promise<boolean> {
  const task = OBJECT_ID.test(id) ? await TaskModel.findById(id).select('status') : null
  if (!task) return false

  const sourceStatus = task.status
  const destination = await columnIds(status, id)
  destination.splice(Math.min(Math.max(index, 0), destination.length), 0, id)

  const ops = destination.map((taskId, order) => ({
    updateOne: {
      filter: { _id: taskId },
      update: { $set: taskId === id ? { status, order } : { order } },
    },
  }))
  if (sourceStatus !== status) {
    const source = await columnIds(sourceStatus, id)
    source.forEach((taskId, order) => {
      ops.push({ updateOne: { filter: { _id: taskId }, update: { $set: { order } } } })
    })
  }

  await TaskModel.bulkWrite(ops)
  return true
}

// Elimina la tarea con ese `_id`; devuelve false si el id no es válido o no existe.
export async function deleteTaskById(id: string): Promise<boolean> {
  if (!OBJECT_ID.test(id)) return false
  const result = await TaskModel.deleteOne({ _id: id })
  return result.deletedCount === 1
}

// Responde 400 si los datos no pasan el esquema y 500 genérico para cualquier otro fallo.
function sendError(res: Response, error: unknown, action: string) {
  if (error instanceof MongooseError.ValidationError) {
    res.status(400).json({ error: 'Datos inválidos', fields: Object.keys(error.errors) })
    return
  }
  console.error(`[tasks] No se pudo ${action}:`, error instanceof Error ? error.message : error)
  res.status(500).json({ error: 'Error interno' })
}

// Todas las tareas agrupadas por columna y ordenadas por `order` dentro de cada una.
// Las tres columnas siempre están presentes, aunque estén vacías.
export async function listTasksGrouped() {
  const grouped: Record<TaskStatus, InstanceType<typeof TaskModel>[]> = {
    todo: [],
    'in-progress': [],
    done: [],
  }
  // Un solo recorrido por el índice (status, order): ya llegan agrupadas y ordenadas.
  const tasks = await TaskModel.find().sort({ status: 1, order: 1 })
  for (const task of tasks) grouped[task.status].push(task)
  return grouped
}

tasksRouter.get('/', async (_req, res) => {
  try {
    res.json(await listTasksGrouped())
  } catch (error) {
    console.error('[tasks] No se pudieron listar las tareas:', error instanceof Error ? error.message : error)
    res.status(500).json({ error: 'Error interno' })
  }
})

// Crea una tarea al final de su columna. El cliente no envía `order`: lo calcula el servidor.
tasksRouter.post('/', async (req, res) => {
  // Solo se toman los campos permitidos; el resto del cuerpo se ignora.
  const { title, description, assignee, dueDate, status } = req.body ?? {}

  // `status` se comprueba antes de usarlo en la consulta: debe ser uno de los tres valores conocidos.
  if (!isTaskStatus(status)) {
    res.status(400).json({ error: 'Datos inválidos', fields: ['status'] })
    return
  }

  try {
    const task = await TaskModel.create({
      title,
      description,
      assignee,
      // Una fecha vacía equivale a "sin fecha".
      dueDate: dueDate || undefined,
      status,
      order: await nextOrder(status),
    })
    res.status(201).json(task)
  } catch (error) {
    sendError(res, error, 'crear la tarea')
  }
})

// Elimina una tarea. Responde 204 sin cuerpo, o 404 si no existe.
tasksRouter.delete('/:id', async (req, res) => {
  try {
    const deleted = await deleteTaskById(req.params.id)
    if (!deleted) {
      res.status(404).json({ error: 'No encontrada' })
      return
    }
    res.status(204).end()
  } catch (error) {
    sendError(res, error, 'eliminar la tarea')
  }
})

// Reordena: coloca la tarea en `index` de la columna `status` y recalcula los órdenes afectados.
// Responde 204 sin cuerpo, 400 si los datos no son válidos o 404 si la tarea no existe.
tasksRouter.put('/:id/position', async (req, res) => {
  const { status, index } = req.body ?? {}

  if (!isTaskStatus(status)) {
    res.status(400).json({ error: 'Datos inválidos', fields: ['status'] })
    return
  }
  if (!Number.isInteger(index) || index < 0) {
    res.status(400).json({ error: 'Datos inválidos', fields: ['index'] })
    return
  }

  try {
    if (!(await moveTaskById(req.params.id, status, index))) {
      res.status(404).json({ error: 'No encontrada' })
      return
    }
    res.status(204).end()
  } catch (error) {
    sendError(res, error, 'reordenar la tarea')
  }
})

// Edita una tarea. Reemplaza todos los campos editables: los opcionales que no se envíen quedan vacíos.
tasksRouter.put('/:id', async (req, res) => {
  const { title, description, assignee, dueDate, status } = req.body ?? {}

  if (!isTaskStatus(status)) {
    res.status(400).json({ error: 'Datos inválidos', fields: ['status'] })
    return
  }

  try {
    const task = await updateTaskById(req.params.id, { title, description, assignee, dueDate, status })
    if (!task) {
      res.status(404).json({ error: 'No encontrada' })
      return
    }
    res.json(task)
  } catch (error) {
    sendError(res, error, 'editar la tarea')
  }
})
