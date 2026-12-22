import { randomUUID } from 'crypto'
import pool from '../db/pool.js'

function mapUser (row, includePassword = false) {
  if (!row) return null

  const user = {
    _id: row.id,
    profilepic: row.profilepic,
    name: row.name,
    email: row.email,
    gender: row.gender,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }

  if (includePassword) {
    user.password = row.password
  }

  return user
}

export async function findUserByEmail (email) {
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [
    email
  ])
  return mapUser(rows[0], true)
}

export async function findUserById (id) {
  const { rows } = await pool.query(
    `SELECT id, profilepic, name, email, gender, created_at, updated_at
     FROM users
     WHERE id = $1`,
    [id]
  )
  return mapUser(rows[0])
}

export async function createUser ({
  profilepic,
  name,
  email,
  password,
  gender
}) {
  const id = randomUUID()
  const { rows } = await pool.query(
    `INSERT INTO users (id, profilepic, name, email, password, gender)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, profilepic, name, email, gender, created_at, updated_at`,
    [id, profilepic, name, email, password, gender]
  )
  return mapUser(rows[0])
}

const User = {
  findUserByEmail,
  findUserById,
  createUser
}

export default User
