// Configuración leída del entorno (el .env se carga con el flag --env-file de Node; ver package.json).

function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}. Copia .env.example como .env y complétala.`)
  }
  return value
}

export const config = {
  port: Number(process.env.PORT) || 3000,
  mongodbUri: required('MONGODB_URI'),
  // Identificadores públicos de Cognito (no son secretos). La región va dentro del ID del User Pool.
  cognitoUserPoolId: required('COGNITO_USER_POOL_ID'),
  cognitoClientId: required('COGNITO_CLIENT_ID'),
}
