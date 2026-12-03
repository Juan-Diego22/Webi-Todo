import { authConfig } from './authConfig'
import { createCodeChallenge, randomString } from './pkce'

const VERIFIER_KEY = 'webi-todo.pkce_verifier'
const STATE_KEY = 'webi-todo.pkce_state'

export interface Tokens {
  idToken: string
  accessToken: string
  refreshToken: string
}

// Genera PKCE y state, los guarda para el regreso del callback y redirige al Hosted UI.
export async function startLogin(): Promise<void> {
  const verifier = randomString(48)
  const state = randomString(16)
  sessionStorage.setItem(VERIFIER_KEY, verifier)
  sessionStorage.setItem(STATE_KEY, state)

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: authConfig.clientId,
    redirect_uri: authConfig.redirectUri,
    scope: authConfig.scopes,
    state,
    code_challenge: await createCodeChallenge(verifier),
    code_challenge_method: 'S256',
  })
  window.location.assign(`https://${authConfig.domain}/oauth2/authorize?${params}`)
}

// Pregunta a Cognito (endpoint userInfo) si el access token sigue siendo válido.
// true = Cognito lo acepta; false = lo rechaza (vencido, inválido o revocado).
// Si no se puede contactar a Cognito (red), lanza el error.
export async function verifyAccessToken(accessToken: string): Promise<boolean> {
  const response = await fetch(`https://${authConfig.domain}/oauth2/userInfo`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  return response.ok
}

// URL del endpoint de logout de Cognito: cierra su sesión y vuelve a la logout URL registrada.
export function buildLogoutUrl(): string {
  const params = new URLSearchParams({
    client_id: authConfig.clientId,
    logout_uri: authConfig.logoutUri,
  })
  return `https://${authConfig.domain}/logout?${params}`
}

// Intercambia el refresh token por un ID token y un access token nuevos.
// Cognito no devuelve un refresh token nuevo: el llamador conserva el que ya tiene.
export async function refreshTokens(
  refreshToken: string,
): Promise<Pick<Tokens, 'idToken' | 'accessToken'>> {
  const response = await fetch(`https://${authConfig.domain}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: authConfig.clientId,
      refresh_token: refreshToken,
    }),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(`No se pudo renovar la sesión (${body.error ?? response.status}).`)
  }
  const data = await response.json()
  return { idToken: data.id_token, accessToken: data.access_token }
}

// Valida el callback e intercambia el authorization code por los tokens.
export async function completeLogin(search: string): Promise<Tokens> {
  const params = new URLSearchParams(search)
  const error = params.get('error')
  if (error) throw new Error(params.get('error_description') ?? error)

  const code = params.get('code')
  const verifier = sessionStorage.getItem(VERIFIER_KEY)
  const expectedState = sessionStorage.getItem(STATE_KEY)
  if (!code) throw new Error('La respuesta de Cognito no incluye el código de autorización.')
  if (!verifier || params.get('state') !== expectedState) {
    throw new Error('La respuesta no corresponde a un inicio de sesión iniciado desde esta aplicación.')
  }

  const response = await fetch(`https://${authConfig.domain}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: authConfig.clientId,
      redirect_uri: authConfig.redirectUri,
      code,
      code_verifier: verifier,
    }),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(`No se pudo intercambiar el código por tokens (${body.error ?? response.status}).`)
  }

  sessionStorage.removeItem(VERIFIER_KEY)
  sessionStorage.removeItem(STATE_KEY)
  const data = await response.json()
  return { idToken: data.id_token, accessToken: data.access_token, refreshToken: data.refresh_token }
}
