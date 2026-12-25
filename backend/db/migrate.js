import { readdir, readFile } from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import pg from 'pg'

dotenv.config()

const __dirname = path.dirname(fileURLToPath(import.meta.url))

async function applySqlFile (clientOrPool, filePath) {
  const sql = await readFile(filePath, 'utf8')
  await clientOrPool.query(sql)
}

export async function migrate (clientOrPool) {
  await applySqlFile(clientOrPool, path.join(__dirname, 'schema.sql'))
  await applySqlFile(
    clientOrPool,
    path.join(__dirname, 'migrations/001_schema_migrations.sql')
  )

  const migrationsDir = path.join(__dirname, 'migrations')
  const files = (await readdir(migrationsDir))
    .filter(file => file.endsWith('.sql'))
    .sort()

  for (const file of files) {
    const id = file.replace(/\.sql$/, '')
    const existing = await clientOrPool.query(
      'SELECT 1 FROM schema_migrations WHERE id = $1',
      [id]
    )

    if (existing.rowCount > 0) {
      continue
    }

    if (file !== '001_schema_migrations.sql') {
      await applySqlFile(clientOrPool, path.join(migrationsDir, file))
    }

    await clientOrPool.query(
      'INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING',
      [id]
    )
  }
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
