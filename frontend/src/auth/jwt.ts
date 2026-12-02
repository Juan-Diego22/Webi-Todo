// Devuelve el vencimiento (claim `exp`) del JWT en milisegundos, o null si no se puede leer.
// Solo decodifica el payload: la verificación de la firma le corresponde al backend.
export function getTokenExpiry(token: string): number | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(payload)) as { exp?: number }
    return typeof exp === 'number' ? exp * 1000 : null
  } catch {
    return null
  }
}
