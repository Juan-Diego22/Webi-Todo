// Parámetros públicos del app client de Cognito, leídos de las variables VITE_ del entorno.
function required(name: string): string {
  const value = import.meta.env[name] as string | undefined
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name} (ver .env.example)`)
  }
  return value
}

export const authConfig = {
  region: required('VITE_COGNITO_REGION'),
  domain: required('VITE_COGNITO_DOMAIN'),
  clientId: required('VITE_COGNITO_CLIENT_ID'),
  redirectUri: required('VITE_COGNITO_REDIRECT_URI'),
  logoutUri: required('VITE_COGNITO_LOGOUT_URI'),
  scopes: required('VITE_COGNITO_SCOPES'),
  // Cuánto antes del vencimiento del token se renueva la sesión.
  refreshMarginMs: Number(required('VITE_TOKEN_REFRESH_MARGIN_SECONDS')) * 1000,
}
