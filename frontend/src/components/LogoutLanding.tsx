import { useEffect } from 'react'
import { useStores } from '../stores/useStores'
import { LoginScreen } from './LoginScreen'

// Destino al que Cognito redirige tras cerrar su sesión (la logout URL registrada).
// Repite la limpieza local por seguridad (es idempotente) y deja la URL en la raíz.
export function LogoutLanding() {
  const { sessionStore } = useStores()

  useEffect(() => {
    sessionStore.logout()
    window.history.replaceState(null, '', '/')
  }, [sessionStore])

  return <LoginScreen />
}
