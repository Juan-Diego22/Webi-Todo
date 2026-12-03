import { makeAutoObservable, runInAction } from 'mobx'
import { authConfig } from '../auth/authConfig'
import { buildLogoutUrl, refreshTokens, verifyAccessToken, type Tokens } from '../auth/authService'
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
// Al cargar valida el token contra Cognito y, un margen antes de que venza, lo renueva con el refresh token.
export class SessionStore {
  tokens: Tokens | null = null
  // true mientras se valida (y, si hace falta, se renueva) la sesión cargada desde localStorage.
  verifying = false
  private timer: ReturnType<typeof setTimeout> | undefined
  private refreshing: Promise<void> | null = null
  private verification: Promise<void> | null = null

  constructor() {
    makeAutoObservable<SessionStore, 'timer' | 'refreshing' | 'verification'>(this, {
      timer: false,
      refreshing: false,
      verification: false,
    })
    this.loadFromStorage()
    this.verifying = this.tokens !== null
  }

  get isAuthenticated(): boolean {
    return this.tokens !== null && !this.verifying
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

  // Arranca la sesión cargada desde localStorage: la valida contra Cognito y programa la renovación.
  start() {
    if (!this.tokens) return
    this.verification ??= this.verifySession().finally(() => {
      this.verification = null
    })
  }

  stop() {
    clearTimeout(this.timer)
  }

  setTokens(tokens: Tokens) {
    this.tokens = tokens
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens))
    this.scheduleRefresh()
  }

  // Limpia la sesión local para forzar una nueva autenticación.
  logout() {
    this.stop()
    this.tokens = null
    this.verifying = false
    localStorage.removeItem(STORAGE_KEY)
  }

  // Cierra la sesión local y luego la de Cognito (navega a su endpoint de logout).
  signOut() {
    this.logout()
    window.location.assign(buildLogoutUrl())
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
        this.verifying = false
        this.setTokens({ ...renewed, refreshToken: current.refreshToken })
      })
    } catch {
      runInAction(() => this.logout())
    }
  }

  // Valida el access token contra Cognito. Si no resulta válido (vencido o rechazado) se intenta
  // recuperar la sesión con el refresh token; solo se cierra la sesión si eso tampoco funciona.
  private async verifySession() {
    // Trazas de verificación: permiten comprobar en la consola que la validación ocurre al cargar.
    const current = this.tokens
    if (!current) return
    console.log('[auth] Validando el token contra Cognito…')

    let valid = false
    if (this.expiresInMs(current) <= 0) {
      console.warn('[auth] Validación fallida: el access token está vencido.')
    } else {
      try {
        valid = await verifyAccessToken(current.accessToken)
      } catch (e) {
        console.warn('[auth] No se pudo contactar a Cognito para validar el token.', e)
      }
      if (valid) console.log('[auth] Validación exitosa: Cognito aceptó el token.')
      else console.warn('[auth] Validación fallida: Cognito rechazó el token.')
    }

    if (valid) {
      runInAction(() => {
        this.verifying = false
        this.scheduleRefresh()
      })
      return
    }

    console.log('[auth] Intentando recuperar la sesión con el refresh token…')
    await this.refresh()
    if (this.tokens) console.log('[auth] Sesión recuperada con el refresh token.')
    else console.error('[auth] No se pudo recuperar la sesión; se cerró la sesión.')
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
