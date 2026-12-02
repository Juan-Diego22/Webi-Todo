import { makeAutoObservable, runInAction } from 'mobx'
import { authConfig } from '../auth/authConfig'
import { refreshTokens, type Tokens } from '../auth/authService'
import { decodeClaims, getTokenExpiry } from '../auth/jwt'

const STORAGE_KEY = 'webi-todo.session'

export interface UserInfo {
  // Nombre a mostrar: el claim `name` o, si no existe, el email.
  displayName: string
  email: string | null
  // Claim `picture`; null si el token no lo trae.
  avatarUrl: string | null
}

// Sesión del usuario: tokens en memoria (observables) y persistidos en localStorage.
// Renueva los tokens con el refresh token un margen antes de que venzan.
export class SessionStore {
  tokens: Tokens | null = null
  // true mientras se renueva una sesión cargada con el token ya vencido.
  restoring = false
  private timer: ReturnType<typeof setTimeout> | undefined
  private refreshing: Promise<void> | null = null

  constructor() {
    makeAutoObservable<SessionStore, 'timer' | 'refreshing'>(this, {
      timer: false,
      refreshing: false,
    })
    this.loadFromStorage()
    this.restoring = this.tokens !== null && this.expiresInMs(this.tokens) <= 0
  }

  get isAuthenticated(): boolean {
    return this.tokens !== null && !this.restoring
  }

  // Datos del usuario, derivados de los claims del ID token.
  get user(): UserInfo | null {
    if (!this.tokens) return null
    const claims = decodeClaims(this.tokens.idToken)
    if (!claims) return null
    const email = claims.email || null
    const displayName = claims.name || email
    if (!displayName) return null
    return { displayName, email, avatarUrl: claims.picture || null }
  }

  // Arranca el ciclo de renovación de la sesión cargada desde localStorage.
  start() {
    if (!this.tokens) return
    if (this.restoring) void this.refresh()
    else this.scheduleRefresh()
  }

  stop() {
    clearTimeout(this.timer)
  }

  setTokens(tokens: Tokens) {
    this.tokens = tokens
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens))
    this.scheduleRefresh()
  }

  // Limpia la sesión para forzar una nueva autenticación.
  logout() {
    this.stop()
    this.tokens = null
    this.restoring = false
    localStorage.removeItem(STORAGE_KEY)
  }

  // Renueva los tokens; si falla, cierra la sesión. Reutiliza la renovación en curso.
  refresh(): Promise<void> {
    this.refreshing ??= this.doRefresh().finally(() => {
      this.refreshing = null
    })
    return this.refreshing
  }

  private async doRefresh() {
    const current = this.tokens
    if (!current) return
    try {
      const renewed = await refreshTokens(current.refreshToken)
      runInAction(() => {
        this.restoring = false
        this.setTokens({ ...renewed, refreshToken: current.refreshToken })
      })
    } catch {
      runInAction(() => this.logout())
    }
  }

  private expiresInMs(tokens: Tokens): number {
    const exp = getTokenExpiry(tokens.accessToken)
    return exp === null ? 0 : exp - Date.now()
  }

  private scheduleRefresh() {
    this.stop()
    if (!this.tokens) return
    const delay = Math.max(0, this.expiresInMs(this.tokens) - authConfig.refreshMarginMs)
    this.timer = setTimeout(() => void this.refresh(), delay)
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
