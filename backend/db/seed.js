import dotenv from 'dotenv'
import pg from 'pg'
import { migrate } from './migrate.js'

dotenv.config()

const INTERESTS = [
  {
    id: 'cat-product',
    name: 'Product',
    slug: 'product',
    interests: [
      ['int-product-design', 'Product design', 'product-design'],
      ['int-product-management', 'Product management', 'product-management'],
      ['int-ux-research', 'UX research', 'ux-research']
    ]
  },
  {
    id: 'cat-engineering',
    name: 'Engineering',
    slug: 'engineering',
    interests: [
      ['int-mobile', 'Mobile engineering', 'mobile-engineering'],
      ['int-backend', 'Backend engineering', 'backend-engineering'],
      ['int-ml', 'Machine learning', 'machine-learning']
    ]
  },
  {
    id: 'cat-business',
    name: 'Business',
    slug: 'business',
    interests: [
      ['int-startups', 'Startups', 'startups'],
      ['int-marketing', 'Marketing', 'marketing'],
      ['int-sales', 'Sales', 'sales']
    ]
  },
  {
    id: 'cat-creative',
    name: 'Creative',
    slug: 'creative',
    interests: [
      ['int-writing', 'Writing', 'writing'],
      ['int-photography', 'Photography', 'photography'],
      ['int-film', 'Film', 'film']
    ]
  }
]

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

    for (const category of INTERESTS) {
      await client.query(
        `INSERT INTO interest_categories (id, name, slug)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO NOTHING`,
        [category.id, category.name, category.slug]
      )
      for (const [id, name, slug] of category.interests) {
        await client.query(
          `INSERT INTO interests (id, category_id, name, slug)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (id) DO NOTHING`,
          [id, category.id, name, slug]
        )
      }
    }

    const users = await client.query('SELECT COUNT(*)::int AS count FROM users')
    const books = await client.query('SELECT COUNT(*)::int AS count FROM books')
    const interests = await client.query('SELECT COUNT(*)::int AS count FROM interests')

    console.log('Seed complete. Existing data was preserved.')
    console.log(`users: ${users.rows[0].count}`)
    console.log(`books: ${books.rows[0].count}`)
    console.log(`interests: ${interests.rows[0].count}`)
    console.log('Interest categories were upserted. No demo users were inserted.')
  } finally {
    await client.end()
  }
}

run().catch(error => {
  console.error('Failed to seed database:', error.message)
  process.exit(1)
})
