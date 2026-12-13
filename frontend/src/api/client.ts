import type { SessionStore } from '../stores/SessionStore'

// Error de una respuesta HTTP no exitosa del backend.
export class ApiError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`El backend respondió ${status}`)
    this.status = status
  }
}

// Petición JSON al backend (por el proxy de Vite) con el access token de la sesión.
// Si el backend responde 401, renueva la sesión una vez y reintenta; si no se recupera, lanza ApiError.
export async function apiRequest(
  session: Pick<SessionStore, 'tokens' | 'refresh'>,
  path: string,
  init: { method: string; body?: unknown },
): Promise<unknown> {
  const send = () => {
    const accessToken = session.tokens?.accessToken
    if (!accessToken) throw new ApiError(401)
    return fetch(path, {
      method: init.method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    })
  }

  let response = await send()
  if (response.status === 401) {
    await session.refresh()
    response = await send()
  }
  if (!response.ok) throw new ApiError(response.status)
  // 204: respuesta sin cuerpo (por ejemplo, al eliminar).
  return response.status === 204 ? undefined : response.json()
}
