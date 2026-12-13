import { Router } from 'express'
import { pingDb } from '../db.js'

// Público: no exige autenticación para que el monitoreo pueda consultarlo.
export const healthRouter = Router()

healthRouter.get('/', async (_req, res) => {
  const databaseUp = await pingDb()
  res
    .status(databaseUp ? 200 : 503)
    .json({ status: databaseUp ? 'ok' : 'degraded', database: databaseUp ? 'up' : 'down' })
})
