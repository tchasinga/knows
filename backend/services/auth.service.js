import { randomUUID } from 'crypto'
import bcrypt from 'bcrypt'
import User from '../models/user.models.js'
import pool from '../db/pool.js'
import { HttpError } from '../lib/httpError.js'
import {
  createRawToken,
  hashToken,
  issueRefreshToken,
  revokeAllRefreshTokens,
  revokeRefreshToken,
  rotateRefreshToken,
  signAccessToken
} from '../lib/tokens.js'
import { sendPasswordResetEmail, sendVerificationEmail } from '../lib/mail.js'

function publicUser (user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    profilepic: user.profilepic,
    gender: user.gender,
    username: user.username,
    headline: user.headline,
    bio: user.bio,
    emailVerifiedAt: user.emailVerifiedAt,
    onboardingCompletedAt: user.onboardingCompletedAt,
    profileVisibility: user.profileVisibility,
    connectionRequestPolicy: user.connectionRequestPolicy,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  }
}

async function issueSession (user) {
  return {
    user: publicUser(user),
    accessToken: signAccessToken(user._id),
    refreshToken: await issueRefreshToken(user._id),
    token: signAccessToken(user._id)
  }
}

async function storeAndSendVerification (user) {
  const raw = createRawToken()
  await pool.query(
    `INSERT INTO email_verification_tokens (id, user_id, token_hash, expires_at)
     VALUES ($1, $2, $3, now() + interval '24 hours')`,
    [randomUUID(), user._id, hashToken(raw)]
  )
  await sendVerificationEmail(user.email, raw)
}

export async function signup ({ name, email, password, gender }) {
  const existing = await User.findUserByEmail(email)
  if (existing) {
    throw new HttpError(409, 'CONFLICT', 'User already exists')
  }

  const hashedPassword = await bcrypt.hash(password, 10)
  const user = await User.createUser({
    profilepic: '',
    name,
    email: email.toLowerCase(),
    password: hashedPassword,
    gender: gender || null
  })

  let emailSent = false
  let emailError = null
  try {
    await storeAndSendVerification(user)
    emailSent = true
  } catch (error) {
    emailError = error.message
  }

  const session = await issueSession(user)
  return { ...session, emailSent, emailError }
}

export async function login ({ email, password }) {
  const user = await User.findUserByEmail(email.toLowerCase())
  if (!user) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'Invalid email or password')
  }

  const valid = await bcrypt.compare(password, user.password)
  if (!valid) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'Invalid email or password')
  }

  return issueSession(user)
}

export async function refresh (refreshToken) {
  const rotated = await rotateRefreshToken(refreshToken)
  if (!rotated) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'Refresh token is invalid')
  }
  const user = await User.findUserById(rotated.userId)
  if (!user || user.deletedAt) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'User not found')
  }
  return {
    user: publicUser(user),
    accessToken: rotated.accessToken,
    refreshToken: rotated.refreshToken,
    token: rotated.accessToken
  }
}

export async function logout (refreshToken) {
  await revokeRefreshToken(refreshToken)
}

export async function me (userId) {
  const user = await User.findUserById(userId)
  if (!user || user.deletedAt) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'User not found')
  }
  return publicUser(user)
}

export async function verifyEmail (token) {
  const { rows } = await pool.query(
    `SELECT * FROM email_verification_tokens
     WHERE token_hash = $1 AND consumed_at IS NULL AND expires_at > now()`,
    [hashToken(token)]
  )
  const record = rows[0]
  if (!record) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Verification token is invalid or expired')
  }

  await pool.query(
    'UPDATE email_verification_tokens SET consumed_at = now() WHERE id = $1',
    [record.id]
  )
  await pool.query(
    'UPDATE users SET email_verified_at = now() WHERE id = $1',
    [record.user_id]
  )
  return me(record.user_id)
}

export async function resendVerification (user) {
  if (user.emailVerifiedAt) {
    throw new HttpError(409, 'CONFLICT', 'Email is already verified')
  }
  await storeAndSendVerification(user)
}

export async function forgotPassword (email) {
  const user = await User.findUserByEmail(email.toLowerCase())
  if (!user) return

  const raw = createRawToken()
  await pool.query(
    `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at)
     VALUES ($1, $2, $3, now() + interval '1 hour')`,
    [randomUUID(), user._id, hashToken(raw)]
  )
  await sendPasswordResetEmail(user.email, raw)
}

export async function resetPassword (token, password) {
  const { rows } = await pool.query(
    `SELECT * FROM password_reset_tokens
     WHERE token_hash = $1 AND consumed_at IS NULL AND expires_at > now()`,
    [hashToken(token)]
  )
  const record = rows[0]
  if (!record) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Reset token is invalid or expired')
  }

  const hashedPassword = await bcrypt.hash(password, 10)
  await pool.query('UPDATE users SET password = $1 WHERE id = $2', [
    hashedPassword,
    record.user_id
  ])
  await pool.query(
    'UPDATE password_reset_tokens SET consumed_at = now() WHERE id = $1',
    [record.id]
  )
  await revokeAllRefreshTokens(record.user_id)
}

export { publicUser }
