import { useState } from 'react'
import { startLogin } from '../auth/authService'
import { Logo } from './Logo'

export function LoginScreen({ error }: { error?: string }) {
  const [redirecting, setRedirecting] = useState(false)

  const handleLogin = () => {
    setRedirecting(true)
    void startLogin()
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-navy-700 bg-navy-950">
        <div className="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6">
          <Logo />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-card bg-surface p-8 text-center shadow-card">
          <h1 className="text-lg font-semibold">No estás autenticado</h1>
          <p className="mt-2 text-sm text-ink-muted">Haz clic aquí para iniciar sesión.</p>
          {error && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={handleLogin}
            disabled={redirecting}
            className="mt-6 w-full rounded-lg bg-brand-400 px-4 py-2 text-sm font-semibold text-navy-950 transition-colors hover:bg-brand-300 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
          >
            {redirecting ? 'Redirigiendo…' : 'Iniciar sesión'}
          </button>
        </div>
      </main>
    </div>
  )
}
