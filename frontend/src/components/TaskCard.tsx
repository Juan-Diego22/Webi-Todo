import { Draggable } from '@hello-pangea/dnd'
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

export function TaskCard({ task, index, onEdit }: { task: Task; index: number; onEdit: (task: Task) => void }) {
  const styles = STATUS_STYLES[task.status]

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
    // El contenedor dibuja el borde animado (ver .task-card en index.css); el interior lleva el contenido.
    // Mientras se arrastra, la tarjeta se levanta (escala, giro leve y sombra) como feedback visual.
    <article
      ref={provided.innerRef}
      {...provided.draggableProps}
      {...provided.dragHandleProps}
      className={`task-card group ${styles.border} ${
        snapshot.isDragging ? 'rotate-2 scale-[1.03] shadow-2xl shadow-black/50' : ''
      }`}
    >
      <div className="relative rounded-[calc(var(--radius-card)-1.5px)] bg-board p-3.5">
        {/* Visible al pasar el puntero o al enfocarlo con el teclado; siempre visible en pantallas táctiles. */}
        <button
          type="button"
          onClick={() => onEdit(task)}
          aria-label={`Editar la tarea ${task.title}`}
          className="absolute right-2.5 top-2.5 flex size-7 items-center justify-center rounded-full border border-navy-700 bg-navy-950 text-slate-300 opacity-0 transition-opacity hover:border-(--accent) hover:text-(--accent) focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) group-hover:opacity-100 pointer-coarse:opacity-100"
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" className="size-3.5" fill="currentColor">
            <path d="M13.6 2.6a2 2 0 0 1 2.8 0l1 1a2 2 0 0 1 0 2.8L7.9 15.9a1 1 0 0 1-.5.27l-3.5.7a.75.75 0 0 1-.88-.88l.7-3.5a1 1 0 0 1 .27-.5L13.6 2.6Z" />
          </svg>
        </button>
        <h3 className="pr-8 text-sm font-semibold leading-snug text-white">{task.title}</h3>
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
      )}
    </Draggable>
  )
}
