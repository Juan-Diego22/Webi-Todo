import { useState, type ReactNode } from 'react'
import { RootStore } from './RootStore'
import { StoreContext } from './StoreContext'

export function StoreProvider({ children }: { children: ReactNode }) {
  const [rootStore] = useState(() => new RootStore())

  return <StoreContext.Provider value={rootStore}>{children}</StoreContext.Provider>
}
