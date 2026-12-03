import type { Task } from '../stores/BoardStore'
import { STATUS_STYLES } from './BoardColumn'

const dateFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' })

function formatDueDate(iso: string): string {
  // Se fuerza mediodía local para evitar que la zona horaria desplace el día.
  return dateFormat.format(new Date(`${iso}T12:00:00`))
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export function TaskCard({ task }: { task: Task }) {
  const styles = STATUS_STYLES[task.status]

  return (
    // El contenedor dibuja el borde animado (ver .task-card en index.css); el interior lleva el contenido.
    <article className={`task-card ${styles.border}`}>
      <div className="rounded-[calc(var(--radius-card)-1.5px)] bg-board p-3.5">
        <h3 className="text-sm font-semibold leading-snug text-white">{task.title}</h3>
        <p className="mt-1.5 line-clamp-3 text-sm text-slate-400">{task.description}</p>

        <footer className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-400">
          <span className="flex min-w-0 items-center gap-1.5">
            <span
              aria-hidden="true"
              className="flex size-6 shrink-0 items-center justify-center rounded-full border border-navy-700 bg-navy-950 text-[10px] font-semibold text-brand-300"
            >
              {initials(task.assignee)}
            </span>
            <span className="truncate">{task.assignee}</span>
          </span>
          {task.dueDate ? (
            <time dateTime={task.dueDate} className="shrink-0">
              {formatDueDate(task.dueDate)}
            </time>
          ) : (
            <span className="shrink-0">Sin fecha</span>
          )}
        </footer>
      </div>
    </article>
  )
}
