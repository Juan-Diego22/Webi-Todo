import mongoose from 'mongoose'
import { config } from './config.js'

// Abre la conexión (una sola, reutilizada por todos los modelos). Falla si MongoDB no responde.
export async function connectDb(): Promise<void> {
  await mongoose.connect(config.mongodbUri, { serverSelectionTimeoutMS: 5000 })
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect()
}

// Ping real contra MongoDB; devuelve false si no hay conexión o el servidor no responde.
export async function pingDb(): Promise<boolean> {
  try {
    await mongoose.connection.db?.admin().ping()
    return mongoose.connection.readyState === 1
  } catch {
    return false
  }
}
