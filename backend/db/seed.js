import dotenv from 'dotenv'
import pg from 'pg'
import { migrate } from './migrate.js'

dotenv.config()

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

    const users = await client.query('SELECT COUNT(*)::int AS count FROM users')
    const books = await client.query('SELECT COUNT(*)::int AS count FROM books')

    console.log('Seed complete. Existing data was preserved.')
    console.log(`users: ${users.rows[0].count}`)
    console.log(`books: ${books.rows[0].count}`)
    console.log(
      'No demo rows were inserted. Phase 1 seed only applies additive schema and reports current counts.'
    )
  } finally {
    await client.end()
  }
}

run().catch(error => {
  console.error('Failed to seed database:', error.message)
  process.exit(1)
})
