import { Header } from './Header'

export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto flex w-full max-w-7xl flex-1 p-4 sm:p-6">
        <div className="flex flex-1 items-center justify-center rounded-card border-2 border-dashed border-line bg-surface/60">
          <p className="text-sm text-ink-muted">Aquí irá el tablero</p>
        </div>
      </main>
    </div>
  )
}
