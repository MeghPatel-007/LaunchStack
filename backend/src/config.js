import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env'

dotenv.config({
  path: path.resolve(__dirname, `../../${envFile}`), // dynamic relative path
})

export function validatePortNumber() {
  const port = process.env.PORT ?? '8000'

  if (port.trim() === '') {
    throw new Error('PORT env var is missing or empty')
  }
  const validPort = Number(port)
  if (!Number.isInteger(validPort) || validPort < 1 || validPort > 65535) {
    throw new Error('PORT env var is invalid')
  }
  return validPort
}

export function getDatabaseConfig() {
  const databaseUrl = process.env.DATABASE_URL

  if (typeof databaseUrl === 'string' && databaseUrl.trim() !== '') {
    return {
      connectionString: databaseUrl.trim(),
    }
  }

  const host = process.env.DB_HOST
  const port = process.env.DB_PORT
  const database = process.env.DB_NAME
  const user = process.env.DB_USER
  const password = process.env.DB_PASSWORD

  if (typeof host !== 'string' || host.trim() === '') {
    throw new Error('Database Host name is empty or missing')
  }

  if (typeof port !== 'string' || port.trim() === '') {
    throw new Error('Database port number is empty or missing')
  }

  const validPort = Number(port)

  if (
    Number.isNaN(validPort) ||
    !Number.isInteger(validPort) ||
    validPort < 1 ||
    validPort > 65535
  ) {
    throw new Error('Database port number is not valid')
  }

  if (typeof database !== 'string' || database.trim() === '') {
    throw new Error('Database name is empty or missing')
  }

  if (typeof user !== 'string' || user.trim() === '') {
    throw new Error('Database user name is empty or missing')
  }

  if (typeof password !== 'string' || password.trim() === '') {
    throw new Error('Database password is empty or missing')
  }

  return {
    host: host.trim(),
    port: validPort,
    database: database.trim(),
    user: user.trim(),
    password: password.trim(),
    ...(isRemoteHost(host) ? { ssl: { rejectUnauthorized: true } } : {}),
    ...(process.env.NODE_ENV === 'production' && {
      ssl: {
        rejectUnauthorized: true,
      },
    }),
  }
}

function isRemoteHost(host) {
  const loopback = ['localhost', '127.0.0.1', '::1', '::ffff:127.0.0.1']
  return typeof host === 'string' && !loopback.includes(host.trim()) && host.trim() !== ''
}
