import dotenv from 'dotenv'
import pg from 'pg'

dotenv.config()

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  enableChannelBinding: true,
  max: 10
})

export default pool
