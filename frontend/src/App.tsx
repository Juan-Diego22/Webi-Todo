import { observer } from 'mobx-react-lite'
import { AppShell } from './components/AppShell'
import { AuthCallback } from './components/AuthCallback'
import { LoginScreen } from './components/LoginScreen'
import { LogoutLanding } from './components/LogoutLanding'
import { useStores } from './stores/useStores'

// Enrutamiento simple: se decide la vista por la ruta y el estado de sesión.
const App = observer(function App() {
  const { sessionStore } = useStores()

  if (window.location.pathname === '/callback') return <AuthCallback />
  if (window.location.pathname === '/logout') return <LogoutLanding />
  if (sessionStore.verifying) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-ink-muted">Cargando…</p>
      </div>
    )
  }
  if (!sessionStore.isAuthenticated) return <LoginScreen />
  return <AppShell />
})

export default App
