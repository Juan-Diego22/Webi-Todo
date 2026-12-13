import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../api/client'
import { BOARD_COLUMNS, type BoardColumn, type Task, type TaskInput, type TaskStatus } from '../stores/BoardStore'

interface TaskFormModalProps {
  // Columna donde se abrió el modal: en modo crear define el estado de la tarea nueva.
  column: BoardColumn
  // Tarea a editar; si no se pasa, el modal crea una tarea nueva.
  task?: Task
  // Debe resolverse si se guardó y rechazarse si falló; el padre cierra el modal al resolverse.
  onSubmit: (input: TaskInput) => Promise<void>
  onClose: () => void
}

const TITLE_MAX_LENGTH = 120

const fieldClass =
  'w-full rounded-lg border border-navy-700 bg-board px-3 py-2 text-sm text-white placeholder:text-navy-500 focus-visible:border-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 disabled:opacity-60'

function describeError(error: unknown, editing: boolean): string {
  if (error instanceof ApiError) {
    if (error.status === 400) return 'Los datos no son válidos. Revisa el formulario e inténtalo de nuevo.'
    if (error.status === 401) return 'Tu sesión ya no es válida. Vuelve a iniciar sesión.'
    if (error.status === 404) return 'La tarea ya no existe. Cierra el formulario para ver el tablero actualizado.'
  }
  return editing
    ? 'No se pudo guardar la tarea. Inténtalo de nuevo en unos momentos.'
    : 'No se pudo crear la tarea. Inténtalo de nuevo en unos momentos.'
}

export function TaskFormModal({ column, task, onSubmit, onClose }: TaskFormModalProps) {
  const editing = task !== undefined
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  // En modo editar el formulario parte de los valores actuales de la tarea.
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [assignee, setAssignee] = useState(task?.assignee ?? '')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? '')
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? column.status)
  const [titleError, setTitleError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // El modal se monta al abrirse: se muestra como diálogo modal nativo (con foco atrapado y Esc).
  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (submitting) return

    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setTitleError('El título es obligatorio.')
      titleRef.current?.focus()
      return
    }

    setTitleError(null)
    setFormError(null)
    setSubmitting(true)
    try {
      await onSubmit({
        title: trimmedTitle,
        description: description.trim() || undefined,
        assignee: assignee.trim() || undefined,
        dueDate: dueDate || undefined,
        status,
      })
    } catch (error) {
      setFormError(describeError(error, editing))
      setSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="task-form-title"
      // Esc cierra el modal, salvo mientras se envía.
      onCancel={(event) => {
        event.preventDefault()
        if (!submitting) onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-navy-700 bg-navy-950 p-0 text-white shadow-card backdrop:bg-black/60"
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 p-5">
        <h2 id="task-form-title" className="text-base font-semibold">
          {editing ? (
            'Editar tarea'
          ) : (
            <>
              Nueva tarea en <span className="text-brand-300">{column.title}</span>
            </>
          )}
        </h2>

        {formError && (
          <p
            role="alert"
            className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-300"
          >
            {formError}
          </p>
        )}

        <fieldset disabled={submitting} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="task-title" className="text-sm text-slate-300">
              Título <span aria-hidden="true">*</span>
            </label>
            <input
              id="task-title"
              ref={titleRef}
              type="text"
              value={title}
              maxLength={TITLE_MAX_LENGTH}
              onChange={(event) => setTitle(event.target.value)}
              aria-required="true"
              aria-invalid={titleError !== null}
              aria-describedby={titleError ? 'task-title-error' : undefined}
              placeholder="¿Qué hay que hacer?"
              className={fieldClass}
            />
            {titleError && (
              <p id="task-title-error" className="text-xs text-red-300">
                {titleError}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="task-description" className="text-sm text-slate-300">
              Descripción
            </label>
            <textarea
              id="task-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              className={`${fieldClass} resize-none`}
            />
          </div>

          {/* El estado solo se elige al editar; al crear lo define la columna. */}
          {editing && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="task-status" className="text-sm text-slate-300">
                Estado
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(event) => setStatus(event.target.value as TaskStatus)}
                className={fieldClass}
              >
                {BOARD_COLUMNS.map((option) => (
                  <option key={option.status} value={option.status}>
                    {option.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="task-assignee" className="text-sm text-slate-300">
                Persona asignada
              </label>
              <input
                id="task-assignee"
                type="text"
                value={assignee}
                onChange={(event) => setAssignee(event.target.value)}
                className={fieldClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="task-due-date" className="text-sm text-slate-300">
                Fecha de vencimiento
              </label>
              <input
                id="task-due-date"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                className={`${fieldClass} [color-scheme:dark]`}
              />
            </div>
          </div>
        </fieldset>

        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-navy-700 px-4 py-2 text-sm text-slate-300 transition-colors hover:border-brand-400 hover:text-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-brand-300 px-4 py-2 text-sm font-semibold text-navy-950 transition-colors hover:bg-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Creando…' : 'Aceptar'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
