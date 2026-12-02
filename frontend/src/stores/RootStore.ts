import { makeAutoObservable } from 'mobx'
import { SessionStore } from './SessionStore'

// Contenedor raíz de los stores de la aplicación.
// Los stores concretos se agregan aquí como propiedades en los siguientes slices:
//   - boardStore (Slice 03)
export class RootStore {
  sessionStore = new SessionStore()

  constructor() {
    makeAutoObservable(this)
  }
}
