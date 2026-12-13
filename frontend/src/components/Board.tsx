import { observer } from 'mobx-react-lite'
import { useEffect } from 'react'
import { BOARD_COLUMNS } from '../stores/BoardStore'
import { useStores } from '../stores/useStores'
import { BoardColumn } from './BoardColumn'

export const Board = observer(function Board() {
  const { boardStore } = useStores()

  // Al mostrarse el tablero se cargan las tareas de todas las columnas.
  useEffect(() => {
    void boardStore.loadTasks()
  }, [boardStore])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {boardStore.loadError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-sm text-red-300"
        >
          <span>{boardStore.loadError}</span>
          <button
            type="button"
            onClick={() => void boardStore.loadTasks()}
            className="rounded-md border border-red-400/40 px-3 py-1 text-red-200 transition-colors hover:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300"
          >
            Reintentar
          </button>
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[repeat(3,minmax(0,1fr))] gap-4 md:grid-cols-3 md:grid-rows-1">
        {BOARD_COLUMNS.map((column) => (
          <BoardColumn key={column.status} column={column} />
        ))}
      </div>
    </div>
  )
})
