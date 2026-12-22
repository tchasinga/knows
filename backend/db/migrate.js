import { readFile } from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import pg from 'pg'

dotenv.config()

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export async function migrate (clientOrPool) {
  const schema = await readFile(path.join(__dirname, 'schema.sql'), 'utf8')
  await clientOrPool.query(schema)
}

async function run () {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL

  if (!connectionString) {
    throw new Error('DATABASE_URL_UNPOOLED or DATABASE_URL is required')
  }

  const client = new pg.Client({
    connectionString,
    enableChannelBinding: true
  })

  await client.connect()
  try {
    await migrate(client)
    console.log('PostgreSQL schema is ready')
  } finally {
    await client.end()
  }
}

const isDirectRun = process.argv[1] === fileURLToPath(import.meta.url)

if (isDirectRun) {
  run().catch(error => {
    console.error('Failed to migrate PostgreSQL schema:', error.message)
    process.exit(1)
  })
}
