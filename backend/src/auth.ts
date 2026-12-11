import { CognitoJwtVerifier } from 'aws-jwt-verify'
import type { RequestHandler } from 'express'
import { config } from './config.js'

// Verifica los access tokens de Cognito: firma (con las claves públicas JWKS, que descarga y cachea),
// emisor (el User Pool), vencimiento, tipo de token y client ID de la SPA.
const verifier = CognitoJwtVerifier.create({
  userPoolId: config.cognitoUserPoolId,
  tokenUse: 'access',
  clientId: config.cognitoClientId,
})

// Descarga las claves públicas al arrancar para que la primera petición no sea más lenta.
export async function warmUpAuth(): Promise<void> {
  await verifier.hydrate()
}

// Middleware: exige un access token válido en `Authorization: Bearer <token>`.
// Si falta o no es válido responde 401 con un cuerpo genérico; el motivo real solo va al log.
export const requireAuth: RequestHandler = async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ')
  if (scheme !== 'Bearer' || !token) {
    res.status(401).json({ error: 'No autenticado' })
    return
  }

  try {
    // Los claims verificados (p. ej. `sub`) quedan disponibles para las rutas que los necesiten.
    res.locals.auth = await verifier.verify(token)
    next()
  } catch (error) {
    console.warn('[auth] Token rechazado:', error instanceof Error ? error.message : error)
    res.status(401).json({ error: 'No autenticado' })
  }
}
