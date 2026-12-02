export interface TokenClaims {
  exp?: number
  email?: string
  name?: string
  picture?: string
}

// Decodifica el payload (claims) de un JWT, o devuelve null si no se puede leer.
// Solo decodifica: la verificación de la firma le corresponde al backend.
export function decodeClaims(token: string): TokenClaims | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(payload), (c) => c.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes)) as TokenClaims
  } catch {
    return null
  }
}

// Devuelve el vencimiento (claim `exp`) del JWT en milisegundos, o null si no se puede leer.
export function getTokenExpiry(token: string): number | null {
  const exp = decodeClaims(token)?.exp
  return typeof exp === 'number' ? exp * 1000 : null
}
