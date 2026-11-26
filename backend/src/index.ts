import express from 'express'

const app = express()
const port = Number(process.env.PORT) || 3000

const api = express.Router()

api.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.use('/api', api)

app.listen(port, () => {
  console.log(`Backend escuchando en http://localhost:${port}`)
})
