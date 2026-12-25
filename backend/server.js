import http from 'http'
import express from 'express'
import connectDb from './db/connect.js'
import UserAuth from './routes/user.routes.js'
import BookNews from './routes/book.routes.js'
import v1Routes from './routes/v1.routes.js'
import cors from 'cors'
import helmet from 'helmet'
import job from './db/cron.js'
import pool from './db/pool.js'
import { loadEnv } from './lib/env.js'
import { sendSuccess } from './lib/http.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'
import { apiLimiter } from './middleware/rateLimit.js'
import { attachSockets } from './sockets/index.js'

const env = loadEnv()
const app = express()
const server = http.createServer(app)

job.start()

app.set('trust proxy', 1)
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}))
app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ limit: '10mb', extended: true }))
app.use(apiLimiter)

app.get('/health', async (req, res) => {
  await pool.query('SELECT 1')
  return sendSuccess(res, 200, { data: { status: 'ok' } })
})

function escapeHtml (value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function tokenPage (title, token) {
  const safeToken = escapeHtml(token || '')
  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>${title}</title></head>
  <body>
    <h1>${title}</h1>
    <p>Open the Knows app and paste this token:</p>
    <p><code>${safeToken}</code></p>
  </body>
</html>`
}

app.get('/verify-email', (req, res) => {
  res.type('html').send(tokenPage('Verify your Knows email', req.query.token))
})

app.get('/reset-password', (req, res) => {
  res.type('html').send(tokenPage('Reset your Knows password', req.query.token))
})

app.use('/api/v1/user', UserAuth)
app.use('/api/v2/book', BookNews)
app.use('/api/v1', v1Routes)

app.use(notFound)
app.use(errorHandler)

attachSockets(server)

const startServer = async () => {
  try {
    await connectDb()
    server.listen(env.port, '0.0.0.0', () => {
      console.log(`Server is running on port ${env.port}`)
    })
  } catch (error) {
    console.error('Failed to start server:', error.message)
    process.exit(1)
  }
}

startServer()
