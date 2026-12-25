import { randomUUID } from 'crypto'
import pool from '../db/pool.js'

export function mapUser (row, includePassword = false) {
  if (!row) return null

  const user = {
    _id: row.id,
    profilepic: row.profilepic,
    name: row.name,
    email: row.email,
    gender: row.gender,
    username: row.username,
    headline: row.headline || '',
    bio: row.bio || '',
    emailVerifiedAt: row.email_verified_at,
    onboardingCompletedAt: row.onboarding_completed_at,
    profileVisibility: row.profile_visibility || 'public',
    connectionRequestPolicy: row.connection_request_policy || 'everyone',
    deletedAt: row.deleted_at,
    lastSeenAt: row.last_seen_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }

  if (includePassword) {
    user.password = row.password
  }

  return user
}

export async function findUserByEmail (email) {
  const { rows } = await pool.query(
    'SELECT * FROM users WHERE email = $1 AND deleted_at IS NULL',
    [email]
  )
  return mapUser(rows[0], true)
}

export async function findUserById (id) {
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id])
  return mapUser(rows[0])
}

export async function findUserByUsername (username) {
  const { rows } = await pool.query(
    'SELECT * FROM users WHERE username = $1 AND deleted_at IS NULL',
    [username]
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
     RETURNING *`,
    [id, profilepic || '', name, email, password, gender || null]
  )
  return mapUser(rows[0])
}

const User = {
  findUserByEmail,
  findUserById,
  findUserByUsername,
  createUser
}

export default User
