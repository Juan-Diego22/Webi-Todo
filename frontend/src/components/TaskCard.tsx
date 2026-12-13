import { Draggable } from '@hello-pangea/dnd'
import { useState } from 'react'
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

// Duración de la vuelta del borde animado; debe coincidir con `border-spin` en index.css.
const BORDER_SPIN_MS = 5000

interface TaskCardProps {
  task: Task
  index: number
  // true mientras el movimiento de esta tarjeta aún se está guardando en el backend.
  updating: boolean
  onEdit: (task: Task) => void
}

export function TaskCard({ task, index, updating, onEdit }: TaskCardProps) {
  const styles = STATUS_STYLES[task.status]
  // Al soltar en otra columna la tarjeta se vuelve a montar y su borde animado arrancaba de cero,
  // lo que se veía como un destello. Con este retraso negativo la animación entra ya en la fase
  // que le toca según el reloj, igual para todas las tarjetas, y no se nota el reinicio.
  const dim = updating ? 'opacity-60' : ''
  const [borderPhase] = useState(() => `-${Date.now() % BORDER_SPIN_MS}ms`)

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
    // El elemento arrastrable es este contenedor y la separación entre tarjetas va como padding suyo
    // (no como `gap` de la columna): la librería mide cada elemento con sus márgenes y ni el `gap`
    // ni el espacio fuera de la caja entran en esos cálculos, lo que descuadraba el punto de inserción.
    <div
      ref={provided.innerRef}
      {...provided.draggableProps}
      {...provided.dragHandleProps}
      className="pb-3"
    >
    {/* El borde animado lo dibuja .task-card (ver index.css); el interior lleva el contenido.
        Al arrastrar, la tarjeta se levanta (escala, giro leve y sombra) y vuelve con una transición suave. */}
    <article
      aria-busy={updating}
      style={{ animationDelay: borderPhase }}
      className={`task-card group transition-[rotate,scale,box-shadow] duration-150 ${styles.border} ${
        snapshot.isDragging ? 'rotate-2 scale-[1.03] shadow-2xl shadow-black/50' : ''
      } ${
        // Mientras se arrastra, se suelta o se guarda, el borde es fijo y uniforme: sin el destello
        // que recorre el contorno (utilidades que anulan la animación y el degradado de .task-card).
        snapshot.isDragging || updating
          ? 'animate-none [background:color-mix(in_srgb,var(--accent)_45%,transparent)]'
          : ''
      }`}
    >
      {/* El fondo de este contenedor debe ser siempre opaco: si se le baja la opacidad, el degradado
          del borde (que está detrás) se transparenta y se ve como un brillo desde el centro de la tarjeta.
          Por eso "actualizando" atenúa solo el contenido (`dim`), no el contenedor. */}
      <div className="relative rounded-[calc(var(--radius-card)-1.5px)] bg-board p-3.5">
        {updating && (
          <span
            role="status"
            aria-label="Actualizando"
            className="absolute right-11 top-3.5 size-4 animate-spin rounded-full border-2 border-(--accent) border-t-transparent"
          />
        )}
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
        <h3 className={`pr-8 text-sm font-semibold leading-snug text-white transition-opacity duration-200 ${dim}`}>
          {task.title}
        </h3>
        <p className={`mt-1.5 line-clamp-3 text-sm text-slate-400 transition-opacity duration-200 ${dim}`}>
          {task.description}
        </p>

        <footer
          className={`mt-3 flex items-center justify-between gap-2 text-xs text-slate-400 transition-opacity duration-200 ${dim}`}
        >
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
    </div>
      )}
    </Draggable>
  )
}
