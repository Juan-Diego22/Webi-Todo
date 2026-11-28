import { useContext } from 'react'
import { StoreContext } from './StoreContext'

export function useStores() {
  const rootStore = useContext(StoreContext)
  if (!rootStore) {
    throw new Error('useStores debe usarse dentro de un StoreProvider')
  }
  return rootStore
}
