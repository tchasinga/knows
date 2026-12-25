import { randomUUID } from 'crypto'
import pool from '../db/pool.js'
import User from '../models/user.models.js'
import { HttpError } from '../lib/httpError.js'
import { publicUser } from './auth.service.js'
import { areConnected, assertNotBlocked, isBlockedEitherWay } from './safety.service.js'
import { decodeCursor, encodeCursor, parseLimit } from '../lib/cursor.js'

const USERNAME_RE = /^[a-z0-9_]{3,24}$/

async function loadProfileExtras (userId) {
  const [skills, experiences, interests, connections] = await Promise.all([
    pool.query(
      `SELECT s.id, s.name
       FROM user_skills us
       JOIN skills s ON s.id = us.skill_id
       WHERE us.user_id = $1
       ORDER BY s.name`,
      [userId]
    ),
    pool.query(
      `SELECT id, title, company, location, start_date, end_date, description
       FROM experiences WHERE user_id = $1
       ORDER BY start_date DESC NULLS LAST`,
      [userId]
    ),
    pool.query(
      `SELECT i.id, i.name, i.slug, c.name AS category
       FROM user_interests ui
       JOIN interests i ON i.id = ui.interest_id
       JOIN interest_categories c ON c.id = i.category_id
       WHERE ui.user_id = $1
       ORDER BY c.name, i.name`,
      [userId]
    ),
    pool.query(
      `SELECT COUNT(*)::int AS count FROM connections
       WHERE user_a = $1 OR user_b = $1`,
      [userId]
    )
  ])

  return {
    skills: skills.rows,
    experiences: experiences.rows.map(row => ({
      id: row.id,
      title: row.title,
      company: row.company,
      location: row.location,
      startDate: row.start_date,
      endDate: row.end_date,
      description: row.description
    })),
    interests: interests.rows,
    connectionCount: connections.rows[0].count
  }
}

export async function getProfile (viewerId, userId) {
  const user = await User.findUserById(userId)
  if (!user || user.deletedAt) {
    throw new HttpError(404, 'NOT_FOUND', 'User not found')
  }

  if (viewerId !== userId && (await isBlockedEitherWay(viewerId, userId))) {
    throw new HttpError(404, 'NOT_FOUND', 'User not found')
  }

  if (
    viewerId !== userId &&
    user.profileVisibility === 'connections' &&
    !(await areConnected(viewerId, userId))
  ) {
    throw new HttpError(403, 'FORBIDDEN', 'This profile is visible to connections only')
  }

  return {
    ...publicUser(user),
    ...(await loadProfileExtras(userId)),
    isSelf: viewerId === userId,
    isConnected: viewerId === userId ? false : await areConnected(viewerId, userId)
  }
}

export async function updateMe (userId, patch) {
  const fields = []
  const values = []
  let index = 1

  const map = {
    name: 'name',
    headline: 'headline',
    bio: 'bio',
    profilepic: 'profilepic',
    profileVisibility: 'profile_visibility',
    connectionRequestPolicy: 'connection_request_policy'
  }

  for (const [key, column] of Object.entries(map)) {
    if (patch[key] !== undefined) {
      fields.push(`${column} = $${index}`)
      values.push(patch[key])
      index += 1
    }
  }

  if (patch.username !== undefined) {
    const username = String(patch.username).trim().toLowerCase()
    if (!USERNAME_RE.test(username)) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Username must be 3-24 characters of lowercase letters, numbers, or underscore')
    }
    const existing = await User.findUserByUsername(username)
    if (existing && existing._id !== userId) {
      throw new HttpError(409, 'CONFLICT', 'Username is already taken')
    }
    fields.push(`username = $${index}`)
    values.push(username)
    index += 1
  }

  if (fields.length > 0) {
    values.push(userId)
    await pool.query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${index}`,
      values
    )
  }

  if (Array.isArray(patch.skills)) {
    await pool.query('DELETE FROM user_skills WHERE user_id = $1', [userId])
    for (const name of patch.skills) {
      const skillName = String(name).trim()
      if (!skillName) continue
      const skillId = randomUUID()
      const inserted = await pool.query(
        `INSERT INTO skills (id, name) VALUES ($1, $2)
         ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [skillId, skillName]
      )
      await pool.query(
        `INSERT INTO user_skills (user_id, skill_id) VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [userId, inserted.rows[0].id]
      )
    }
  }

  if (Array.isArray(patch.experiences)) {
    await pool.query('DELETE FROM experiences WHERE user_id = $1', [userId])
    for (const item of patch.experiences) {
      await pool.query(
        `INSERT INTO experiences (id, user_id, title, company, location, start_date, end_date, description)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          randomUUID(),
          userId,
          item.title,
          item.company,
          item.location || '',
          item.startDate || null,
          item.endDate || null,
          item.description || ''
        ]
      )
    }
  }

  return getProfile(userId, userId)
}

export async function completeOnboarding (userId, payload) {
  if (payload.username || payload.headline || payload.bio || payload.profilepic) {
    await updateMe(userId, payload)
  }
  if (Array.isArray(payload.interestIds)) {
    await setInterests(userId, payload.interestIds)
  }

  const user = await User.findUserById(userId)
  if (!user.username) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Username is required to finish onboarding')
  }

  await pool.query(
    'UPDATE users SET onboarding_completed_at = COALESCE(onboarding_completed_at, now()) WHERE id = $1',
    [userId]
  )
  return getProfile(userId, userId)
}

export async function listInterests () {
  const { rows } = await pool.query(
    `SELECT c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
            i.id, i.name, i.slug
     FROM interest_categories c
     JOIN interests i ON i.category_id = c.id
     ORDER BY c.name, i.name`
  )

  const categories = []
  for (const row of rows) {
    let category = categories.find(item => item.id === row.category_id)
    if (!category) {
      category = {
        id: row.category_id,
        name: row.category_name,
        slug: row.category_slug,
        interests: []
      }
      categories.push(category)
    }
    category.interests.push({ id: row.id, name: row.name, slug: row.slug })
  }
  return categories
}

export async function setInterests (userId, interestIds) {
  await pool.query('DELETE FROM user_interests WHERE user_id = $1', [userId])
  for (const interestId of interestIds) {
    await pool.query(
      `INSERT INTO user_interests (user_id, interest_id)
       VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [userId, interestId]
    )
  }
}

export async function deleteAccount (userId) {
  await pool.query(
    `UPDATE users
     SET deleted_at = now(), email = email || '.deleted.' || id, username = NULL
     WHERE id = $1`,
    [userId]
  )
}

export async function listUserPosts (viewerId, userId, query) {
  await getProfile(viewerId, userId)
  const limit = parseLimit(query.limit)
  const cursor = decodeCursor(query.cursor)
  const params = [userId, viewerId]
  let sql = `
    SELECT p.* FROM posts p
    WHERE p.author_id = $1 AND p.deleted_at IS NULL
      AND NOT EXISTS (
        SELECT 1 FROM mutes m WHERE m.muter_id = $2 AND m.muted_id = p.author_id
      )`
  if (cursor) {
    params.push(cursor.createdAt, cursor.id)
    sql += ` AND (p.created_at, p.id) < ($3::timestamptz, $4)`
  }
  params.push(limit + 1)
  sql += ` ORDER BY p.created_at DESC, p.id DESC LIMIT $${params.length}`
  const { rows } = await pool.query(sql, params)
  return rows
}

export async function suggestions (userId) {
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.username, u.profilepic, u.headline,
            (
              SELECT COUNT(*) FROM connections c1
              JOIN connections c2
                ON (c1.user_a = $1 OR c1.user_b = $1)
               AND (c2.user_a = u.id OR c2.user_b = u.id)
               AND (
                 CASE WHEN c1.user_a = $1 THEN c1.user_b ELSE c1.user_a END
                 =
                 CASE WHEN c2.user_a = u.id THEN c2.user_b ELSE c2.user_a END
               )
            )::int AS mutuals,
            (
              SELECT COUNT(*) FROM user_interests a
              JOIN user_interests b ON a.interest_id = b.interest_id
              WHERE a.user_id = $1 AND b.user_id = u.id
            )::int AS shared_interests
     FROM users u
     WHERE u.id <> $1
       AND u.deleted_at IS NULL
       AND u.onboarding_completed_at IS NOT NULL
       AND NOT EXISTS (
         SELECT 1 FROM blocks b
         WHERE (b.blocker_id = $1 AND b.blocked_id = u.id)
            OR (b.blocker_id = u.id AND b.blocked_id = $1)
       )
       AND NOT EXISTS (
         SELECT 1 FROM connections c
         WHERE (c.user_a = LEAST($1, u.id) AND c.user_b = GREATEST($1, u.id))
       )
     ORDER BY mutuals DESC, shared_interests DESC, u.created_at DESC
     LIMIT 20`,
    [userId]
  )

  return rows.map(row => ({
    _id: row.id,
    name: row.name,
    username: row.username,
    profilepic: row.profilepic,
    headline: row.headline,
    mutuals: row.mutuals,
    sharedInterests: row.shared_interests
  }))
}

export { encodeCursor }
