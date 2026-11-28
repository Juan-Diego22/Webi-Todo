import { Logo } from './Logo'

export function Header() {
  return (
    <header className="border-b border-navy-700 bg-navy-950">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Logo />

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-8 items-center justify-center rounded-full bg-navy-900 text-sm font-semibold text-brand-400 ring-1 ring-navy-700"
              aria-hidden="true"
            >
              U
            </span>
            <span className="hidden text-sm text-white sm:inline">Usuario</span>
          </div>
          <button
            type="button"
            className="rounded-lg border border-navy-700 px-3 py-1.5 text-sm text-navy-500 transition-colors hover:border-brand-400 hover:text-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </header>
  )
}
