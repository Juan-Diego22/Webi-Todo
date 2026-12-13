import { model, Schema } from 'mongoose'

export const TASK_STATUSES = ['todo', 'in-progress', 'done'] as const
export type TaskStatus = (typeof TASK_STATUSES)[number]

export interface Task {
  title: string
  description: string
  // Fecha de vencimiento YYYY-MM-DD (opcional).
  dueDate?: string
  // Persona asignada como texto abierto (la solución aún no modela usuarios).
  assignee: string
  status: TaskStatus
  // Posición de la tarea dentro de su columna (0 = primera). Al crear se coloca al final.
  order: number
}

const taskSchema = new Schema<Task>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '' },
    dueDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    assignee: { type: String, default: '', trim: true },
    status: { type: String, enum: TASK_STATUSES, required: true },
    order: { type: Number, required: true, min: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      // Expone `id` en lugar de `_id`, como lo espera el frontend.
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret._id
        return ret
      },
    },
  },
)

// Lista cada columna ya ordenada.
taskSchema.index({ status: 1, order: 1 })

export const TaskModel = model<Task>('Task', taskSchema)
