import express from 'express'
import dotenv from 'dotenv'
import connectDb from './db/connect.js'
import UserAuth from './routes/user.routes.js'
import BookNews from './routes/book.routes.js'
import cors from 'cors'
import job from './db/cron.js'

const app = express()

dotenv.config()
const PORT = process.env.PORT || 8000

job.start()
app.use(cors())

app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ limit: '50mb', extended: true }))

app.use('/api/v1/user', UserAuth)
app.use('/api/v2/book', BookNews)

const startServer = async () => {
  try {
    await connectDb()
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server is running on port ${PORT}`)
    })
  } catch (error) {
    console.error('Failed to start server:', error.message)
    process.exit(1)
  }
}

startServer()
