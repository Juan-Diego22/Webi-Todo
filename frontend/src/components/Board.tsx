import { BOARD_COLUMNS } from '../stores/BoardStore'
import { BoardColumn } from './BoardColumn'

export function Board() {
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[repeat(3,minmax(0,1fr))] gap-4 md:grid-cols-3 md:grid-rows-1">
      {BOARD_COLUMNS.map((column) => (
        <BoardColumn key={column.status} column={column} />
      ))}
    </div>
  )
}
