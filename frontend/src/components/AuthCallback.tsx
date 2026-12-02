import { useEffect, useRef, useState } from 'react'
import { completeLogin } from '../auth/authService'
import { useStores } from '../stores/useStores'
import { LoginScreen } from './LoginScreen'

export function AuthCallback() {
  const { sessionStore } = useStores()
  const [error, setError] = useState<string>()
  // El code es de un solo uso: StrictMode ejecuta los efectos dos veces en desarrollo.
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    completeLogin(window.location.search)
      .then((tokens) => {
        sessionStore.setTokens(tokens)
        window.location.replace('/')
      })
      .catch((e: Error) => {
        window.history.replaceState(null, '', '/')
        setError(e.message)
      })
  }, [sessionStore])

  if (error) return <LoginScreen error={error} />
  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-sm text-ink-muted">Iniciando sesión…</p>
    </div>
  )
}
