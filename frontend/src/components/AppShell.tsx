import { Board } from './Board'
import { Header } from './Header'

export function AppShell() {
  return (
    <div className="flex h-screen flex-col bg-board">
      <Header />
      <main className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col p-4 sm:p-6">
        <Board />
      </main>
    </div>
  )
}
