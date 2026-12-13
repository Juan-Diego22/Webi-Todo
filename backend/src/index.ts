import express, { type NextFunction, type Request, type Response } from 'express'
import { warmUpAuth } from './auth.js'
import { config } from './config.js'
import { connectDb, disconnectDb } from './db.js'
import { TaskModel } from './models/Task.js'
import { healthRouter } from './routes/health.js'
import { tasksRouter } from './routes/tasks.js'

const app = express()

app.use(express.json())

const api = express.Router()
api.use('/health', healthRouter)
api.use('/tasks', tasksRouter)
app.use('/api', api)

// Manejo de errores: un JSON mal formado es un 400; cualquier otro fallo, un 500 genérico.
app.use((error: { type?: string }, _req: Request, res: Response, _next: NextFunction) => {
  if (error.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'JSON inválido' })
    return
  }
  console.error('[server] Error no controlado:', error)
  res.status(500).json({ error: 'Error interno' })
})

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
