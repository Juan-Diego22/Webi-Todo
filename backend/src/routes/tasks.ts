import { Router } from 'express'
import { Error as MongooseError } from 'mongoose'
import { requireAuth } from '../auth.js'
import { TASK_STATUSES, TaskModel, type TaskStatus } from '../models/Task.js'

export const tasksRouter = Router()

// Todas las rutas de tareas exigen un access token válido.
tasksRouter.use(requireAuth)

function isTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === 'string' && (TASK_STATUSES as readonly string[]).includes(value)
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
    // Orden = máximo de la columna + 1 (0 si la columna está vacía o ninguna tarea tiene `order` numérico).
    const last = await TaskModel.findOne({ status }).sort({ order: -1 }).select('order').lean()
    const order = typeof last?.order === 'number' ? last.order + 1 : 0

    const task = await TaskModel.create({
      title,
      description,
      assignee,
      // Una fecha vacía equivale a "sin fecha".
      dueDate: dueDate || undefined,
      status,
      order,
    })
    res.status(201).json(task)
  } catch (error) {
    if (error instanceof MongooseError.ValidationError) {
      res.status(400).json({ error: 'Datos inválidos', fields: Object.keys(error.errors) })
      return
    }
    console.error('[tasks] No se pudo crear la tarea:', error instanceof Error ? error.message : error)
    res.status(500).json({ error: 'Error interno' })
  }
})
