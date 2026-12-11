import express from 'express'
import { requireAuth, warmUpAuth } from './auth.js'
import { config } from './config.js'
import { connectDb, disconnectDb, pingDb } from './db.js'
import { TaskModel } from './models/Task.js'

const app = express()

const api = express.Router()

api.get('/health', async (_req, res) => {
  const databaseUp = await pingDb()
  res
    .status(databaseUp ? 200 : 503)
    .json({ status: databaseUp ? 'ok' : 'degraded', database: databaseUp ? 'up' : 'down' })
})

// TEMPORAL: sirve solo para probar la validación del access token; eliminar cuando los
// endpoints del CRUD estén protegidos con requireAuth.
api.get('/auth-check', requireAuth, (_req, res) => {
  res.json({ authenticated: true })
})

app.use('/api', api)

async function main() {
  // Conectar primero y escuchar después: si MongoDB no responde, el proceso termina con error.
  await connectDb()
  // Crea la colección y el índice si no existen (idempotente).
  await TaskModel.init()
  await warmUpAuth()

  const server = app.listen(config.port, () => {
    console.log(`Backend escuchando en http://localhost:${config.port}`)
  })

  const shutdown = () => {
    server.close(() => {
      void disconnectDb().finally(() => process.exit(0))
    })
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

main().catch((error: unknown) => {
  console.error('No se pudo iniciar el backend:', error instanceof Error ? error.message : error)
  process.exit(1)
})
