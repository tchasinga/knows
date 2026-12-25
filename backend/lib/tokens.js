import { createHash, randomBytes, randomUUID } from 'crypto'
import jwt from 'jsonwebtoken'
import pool from '../db/pool.js'
import { loadEnv } from './env.js'

const env = loadEnv()

export function hashToken (token) {
  return createHash('sha256').update(token).digest('hex')
}

export function createRawToken () {
  return randomBytes(32).toString('hex')
}

export function signAccessToken (userId) {
  return jwt.sign({ id: userId, typ: 'access' }, env.jwtSecret, {
    expiresIn: '15m'
  })
}

export async function issueRefreshToken (userId) {
  const raw = createRawToken()
  const id = randomUUID()
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  await pool.query(
    `INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [id, userId, hashToken(raw), expiresAt.toISOString()]
  )
  return raw
}

export async function rotateRefreshToken (rawToken) {
  const tokenHash = hashToken(rawToken)
  const { rows } = await pool.query(
    `SELECT * FROM refresh_tokens
     WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now()`,
    [tokenHash]
  )
  const current = rows[0]
  if (!current) return null

  await pool.query(
    'UPDATE refresh_tokens SET revoked_at = now() WHERE id = $1',
    [current.id]
  )

  const refreshToken = await issueRefreshToken(current.user_id)
  return {
    userId: current.user_id,
    accessToken: signAccessToken(current.user_id),
    refreshToken
  }
}

export async function revokeRefreshToken (rawToken) {
  if (!rawToken) return
  await pool.query(
    'UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL',
    [hashToken(rawToken)]
  )
}

export async function revokeAllRefreshTokens (userId) {
  await pool.query(
    'UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL',
    [userId]
  )
}
