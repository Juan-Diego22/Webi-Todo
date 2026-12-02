import { useEffect, useState, type ReactNode } from 'react'
import { RootStore } from './RootStore'
import { StoreContext } from './StoreContext'

export function StoreProvider({ children }: { children: ReactNode }) {
  const [rootStore] = useState(() => new RootStore())

  // La renovación de la sesión arranca (y se detiene) con el ciclo de vida de la app.
  useEffect(() => {
    rootStore.sessionStore.start()
    return () => rootStore.sessionStore.stop()
  }, [rootStore])

  return <StoreContext.Provider value={rootStore}>{children}</StoreContext.Provider>
}
