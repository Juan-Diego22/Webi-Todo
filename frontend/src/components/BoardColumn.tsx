import { Droppable } from '@hello-pangea/dnd'
import { observer } from 'mobx-react-lite'
import { useCallback, useState } from 'react'
import type { BoardColumn as BoardColumnModel, Task, TaskInput, TaskStatus } from '../stores/BoardStore'
import { useStores } from '../stores/useStores'
import { TaskCard } from './TaskCard'
import { TaskFormModal } from './TaskFormModal'
import { Toast } from './Toast'

// Clases completas por estado (Tailwind necesita ver los nombres literales).
export const STATUS_STYLES: Record<
  TaskStatus,
  { dot: string; badge: string; border: string }
> = {
  todo: { dot: 'bg-todo', badge: 'bg-todo/15 text-todo', border: '[--accent:var(--color-todo)]' },
  'in-progress': {
    dot: 'bg-progress',
    badge: 'bg-progress/15 text-progress',
    border: '[--accent:var(--color-progress)]',
  },
  done: { dot: 'bg-done', badge: 'bg-done/15 text-done', border: '[--accent:var(--color-done)]' },
}

export const BoardColumn = observer(function BoardColumn({ column }: { column: BoardColumnModel }) {
  const { boardStore } = useStores()
  const tasks = boardStore.tasksByStatus(column.status)
  const styles = STATUS_STYLES[column.status]
  const [creating, setCreating] = useState(false)
  // Tarea que se está editando desde esta columna; null si no hay edición abierta.
  const [editing, setEditing] = useState<Task | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const clearNotice = useCallback(() => setNotice(null), [])

  async function handleCreate(input: TaskInput) {
    await boardStore.createTask(input)
    setCreating(false)
    setNotice('Tarea creada')
  }

  async function handleDelete(task: Task) {
    await boardStore.deleteTask(task.id)
    setEditing(null)
    setNotice('Tarea eliminada')
  }

  async function handleUpdate(task: Task, input: TaskInput) {
    await boardStore.updateTask(task.id, input)
    setEditing(null)
    setNotice('Tarea actualizada')
  }

  return (
    <section
      className={`flex min-h-0 flex-col rounded-card border border-navy-700 bg-navy-950 ${styles.border}`}
    >
      <header className="flex items-center justify-between px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className={`size-2.5 rounded-full ${styles.dot}`} />
          <h2 className="text-sm font-semibold tracking-wide text-white">{column.title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span
            aria-label={`${tasks.length} tarjetas`}
            className={`min-w-7 rounded-full px-2 py-0.5 text-center text-xs font-semibold ${styles.badge}`}
          >
            {tasks.length}
          </span>
          <button
            type="button"
            onClick={() => setCreating(true)}
            aria-label={`Crear tarea en ${column.title}`}
            className="flex size-7 items-center justify-center rounded-full border border-navy-700 text-slate-300 transition-colors hover:border-(--accent) hover:text-(--accent) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="currentColor">
              <path d="M10 3a1 1 0 0 1 1 1v5h5a1 1 0 1 1 0 2h-5v5a1 1 0 1 1-2 0v-5H4a1 1 0 1 1 0-2h5V4a1 1 0 0 1 1-1Z" />
            </svg>
          </button>
        </div>
      </header>

      {/* Scroll propio de la columna */}
      <Droppable droppableId={column.status}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`accent-scroll flex min-h-0 flex-1 flex-col overflow-y-auto rounded-b-card px-3 pt-1 transition-colors ${
              snapshot.isDraggingOver ? 'bg-(--accent)/10' : ''
            }`}
          >
            {!boardStore.loaded && tasks.length === 0 && !boardStore.loadError && (
              <p className="px-1 py-2 text-sm text-navy-500">Cargando…</p>
            )}
            {tasks.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                index={index}
                updating={boardStore.isUpdating(task.id)}
                onEdit={setEditing}
              />
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>

      {creating && (
        <TaskFormModal column={column} onSubmit={handleCreate} onClose={() => setCreating(false)} />
      )}
      {editing && (
        <TaskFormModal
          key={editing.id}
          column={column}
          task={editing}
          onSubmit={(input) => handleUpdate(editing, input)}
          onDelete={() => handleDelete(editing)}
          onClose={() => setEditing(null)}
        />
      )}
      {notice && <Toast message={notice} onDone={clearNotice} />}
    </section>
  )
})
