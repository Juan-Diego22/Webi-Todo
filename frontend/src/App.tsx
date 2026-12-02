import { observer } from 'mobx-react-lite'
import { AppShell } from './components/AppShell'
import { AuthCallback } from './components/AuthCallback'
import { LoginScreen } from './components/LoginScreen'
import { useStores } from './stores/useStores'

// Enrutamiento simple: se decide la vista por la ruta y el estado de sesión.
const App = observer(function App() {
  const { sessionStore } = useStores()

  if (window.location.pathname === '/callback') return <AuthCallback />
  if (!sessionStore.isAuthenticated) return <LoginScreen />
  return <AppShell />
})

export default App
