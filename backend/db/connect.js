import dotenv from 'dotenv'
import pg from 'pg'
import pool from './pool.js'
import { migrate } from './migrate.js'

dotenv.config()

const connectDb = async () => {
  const client = await pool.connect()
  try {
    await client.query('SELECT 1')
  } finally {
    client.release()
  }

  const migrationUrl =
    process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
  const migrationClient = new pg.Client({
    connectionString: migrationUrl,
    enableChannelBinding: true
  })

  await migrationClient.connect()
  try {
    await migrate(migrationClient)
  } finally {
    await migrationClient.end()
  }

  console.log('Connected successfully to PostgreSQL')
}

export default connectDb
