import { makeAutoObservable } from 'mobx'

// Contenedor raíz de los stores de la aplicación.
// Los stores concretos se agregan aquí como propiedades en los siguientes slices:
//   - sessionStore (Slice 02)
//   - boardStore (Slice 03)
export class RootStore {
  constructor() {
    makeAutoObservable(this)
  }
}
