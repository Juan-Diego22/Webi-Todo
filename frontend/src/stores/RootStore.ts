import { makeAutoObservable } from 'mobx'
import { BoardStore } from './BoardStore'
import { SessionStore } from './SessionStore'

// Contenedor raíz de los stores de la aplicación.
export class RootStore {
  sessionStore = new SessionStore()
  boardStore = new BoardStore(this.sessionStore)

  constructor() {
    makeAutoObservable(this)
  }
}
