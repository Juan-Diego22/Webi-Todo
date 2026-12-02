import { makeAutoObservable } from 'mobx'
import type { Tokens } from '../auth/authService'

const STORAGE_KEY = 'webi-todo.session'

// Sesión del usuario: tokens en memoria (observables) y persistidos en localStorage.
export class SessionStore {
  tokens: Tokens | null = null

  constructor() {
    makeAutoObservable(this)
    this.loadFromStorage()
  }

  get isAuthenticated(): boolean {
    return this.tokens !== null
  }

  setTokens(tokens: Tokens) {
    this.tokens = tokens
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens))
  }

  private loadFromStorage() {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    try {
      this.tokens = JSON.parse(raw) as Tokens
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    }
  }
}
