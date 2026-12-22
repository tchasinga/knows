import { randomUUID } from 'crypto'
import pool from '../db/pool.js'

function mapBook (row, { populateUser = false, userFields = [] } = {}) {
  if (!row) return null

  const book = {
    _id: row.id,
    title: row.title,
    caption: row.caption,
    image: row.image,
    rating: Number(row.rating),
    user: row.user_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }

  if (populateUser) {
    const user = { _id: row.user_id }
    if (userFields.includes('name')) user.name = row.user_name
    if (userFields.includes('profilepic')) user.profilepic = row.user_profilepic
    book.user = user
  }

  return book
}

export async function createBook ({ title, caption, image, rating, userId }) {
  const id = randomUUID()
  const { rows } = await pool.query(
    `INSERT INTO books (id, title, caption, image, rating, user_id)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, title, caption, image, rating, user_id, created_at, updated_at`,
    [id, title, caption, image, rating, userId]
  )
  return mapBook(rows[0])
}

export async function findBooks ({ skip = 0, limit = 3 } = {}) {
  const { rows } = await pool.query(
    `SELECT
       b.id,
       b.title,
       b.caption,
       b.image,
       b.rating,
       b.user_id,
       b.created_at,
       b.updated_at,
       u.name AS user_name,
       u.profilepic AS user_profilepic
     FROM books b
     JOIN users u ON u.id = b.user_id
     ORDER BY b.created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, skip]
  )

  return rows.map(row =>
    mapBook(row, { populateUser: true, userFields: ['name', 'profilepic'] })
  )
}

export async function countBooks () {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM books')
  return rows[0].count
}

export async function findBookById (id, { populateUserName = false } = {}) {
  if (populateUserName) {
    const { rows } = await pool.query(
      `SELECT
         b.id,
         b.title,
         b.caption,
         b.image,
         b.rating,
         b.user_id,
         b.created_at,
         b.updated_at,
         u.name AS user_name
       FROM books b
       JOIN users u ON u.id = b.user_id
       WHERE b.id = $1`,
      [id]
    )
    return mapBook(rows[0], { populateUser: true, userFields: ['name'] })
  }

  const { rows } = await pool.query(
    `SELECT id, title, caption, image, rating, user_id, created_at, updated_at
     FROM books
     WHERE id = $1`,
    [id]
  )
  return mapBook(rows[0])
}

export async function findBooksByUserId (userId) {
  const { rows } = await pool.query(
    `SELECT id, title, caption, image, rating, user_id, created_at, updated_at
     FROM books
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId]
  )
  return rows.map(row => mapBook(row))
}

export async function deleteBookById (id) {
  await pool.query('DELETE FROM books WHERE id = $1', [id])
}

const Book = {
  createBook,
  findBooks,
  countBooks,
  findBookById,
  findBooksByUserId,
  deleteBookById
}

export default Book
