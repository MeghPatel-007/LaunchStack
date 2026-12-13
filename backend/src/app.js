import express from 'express'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import cors from 'cors'
import { writingLogs } from './utils/ensureLogsDir.js'
import projectRouter from './routes/projectRoutes.js'
import projectPhaseRouter from './routes/projectPhaseRoutes.js'
import taskRouter from './routes/taskRoutes.js'
import activityRouter from './routes/activityRoutes.js'
import authRouter from './routes/authRoutes.js'
import { authenticate } from './middleware/authMiddleware.js'
import { corsOptions } from './config/cors.js'
import { validateOrigin } from './middleware/validateOrigin.js'
export const app = express()

// app.get('/', (req, res) => {
//   res.send('hello world')
// })
app.use(helmet())

// checking for server health
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'LaunchStack API',
  })
})

app.use('/', async (req, res, next) => {
  try {
    const logs = req.method + req.path + '\n'
    await writingLogs(logs)
    next()
  } catch (error) {
    next(error)
  }
})

// cors origins means to allow other origins to communicate with this origins api req and responses
app.use(cors(corsOptions))
app.use(validateOrigin)

app.use(express.json())
app.use(cookieParser())

app.use('/auth', authRouter)
app.use('/projects', authenticate, projectRouter)
app.use('/', authenticate, projectPhaseRouter)
app.use('/', authenticate, taskRouter)
app.use('/', authenticate, activityRouter)

app.use((err, req, res, next) => {
  console.error(err)
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON' })
  }
  if (err.code === '23505') {
    return res.status(409).json({ error: 'Resource already exists' })
  }
  if (err.code === '23514') {
    return res.status(400).json({ error: 'Invalid data' })
  }
  res.status(500).json({ error: 'Internal Server Error' })
})
