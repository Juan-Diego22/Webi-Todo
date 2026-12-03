import { observer } from 'mobx-react-lite'
import type { BoardColumn as BoardColumnModel, TaskStatus } from '../stores/BoardStore'
import { useStores } from '../stores/useStores'
import { TaskCard } from './TaskCard'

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

  return (
    <section className="flex min-h-0 flex-col rounded-card border border-navy-700 bg-navy-950">
      <header className="flex items-center justify-between px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className={`size-2.5 rounded-full ${styles.dot}`} />
          <h2 className="text-sm font-semibold tracking-wide text-white">{column.title}</h2>
        </div>
        <span
          aria-label={`${tasks.length} tarjetas`}
          className={`min-w-7 rounded-full px-2 py-0.5 text-center text-xs font-semibold ${styles.badge}`}
        >
          {tasks.length}
        </span>
      </header>

      {/* Scroll propio de la columna */}
      <div
        className={`accent-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 pb-3 ${styles.border}`}
      >
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} />
        ))}
      </div>
    </section>
  )
})
