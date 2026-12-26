import { randomUUID } from 'crypto'
import pool from '../db/pool.js'
import { mapNotification, NOTIFICATION_TYPES } from './notifications.service.js'
import { decodeCursor, encodeCursor, parseLimit } from '../lib/cursor.js'
import { emitToUser } from '../lib/realtime.js'

export async function unreadNotificationCount (userId) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count
     FROM notifications
     WHERE user_id = $1 AND read_at IS NULL`,
    [userId]
  )
  return rows[0].count
}

export async function listNotifications (userId, query) {
  const limit = parseLimit(query.limit)
  const cursor = decodeCursor(query.cursor)
  const params = [userId]
  let sql = `
    SELECT n.*, u.name AS actor_name, u.username AS actor_username, u.profilepic AS actor_pic
    FROM notifications n
    LEFT JOIN users u ON u.id = n.actor_id
    WHERE n.user_id = $1`
  if (cursor) {
    params.push(cursor.createdAt, cursor.id)
    sql += ' AND (n.created_at, n.id) < ($2::timestamptz, $3)'
  }
  params.push(limit + 1)
  sql += ` ORDER BY n.created_at DESC, n.id DESC LIMIT $${params.length}`
  const { rows } = await pool.query(sql, params)
  const hasMore = rows.length > limit
  const page = hasMore ? rows.slice(0, limit) : rows
  const last = page[page.length - 1]
  const unreadCount = await unreadNotificationCount(userId)
  return {
    data: page.map(row => ({
      ...mapNotification(row),
      actor: row.actor_id
        ? {
            _id: row.actor_id,
            name: row.actor_name,
            username: row.actor_username,
            profilepic: row.actor_pic
          }
        : null
    })),
    meta: {
      nextCursor: hasMore && last ? encodeCursor(last.created_at, last.id) : null,
      unreadCount
    }
  }
}

export async function markNotificationsRead (userId, { ids, all }) {
  if (all) {
    await pool.query(
      'UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL',
      [userId]
    )
  } else if (Array.isArray(ids) && ids.length > 0) {
    await pool.query(
      `UPDATE notifications SET read_at = now()
       WHERE user_id = $1 AND id = ANY($2) AND read_at IS NULL`,
      [userId, ids]
    )
  }
  emitToUser(userId, 'notification:read', { ids: ids || [], all: Boolean(all) })
}

export async function getSettings (userId) {
  const { rows } = await pool.query(
    'SELECT type, in_app, push FROM notification_settings WHERE user_id = $1',
    [userId]
  )
  const byType = Object.fromEntries(rows.map(row => [row.type, row]))
  return NOTIFICATION_TYPES.map(type => ({
    type,
    inApp: byType[type]?.in_app ?? true,
    push: byType[type]?.push ?? true
  }))
}

export async function putSettings (userId, settings) {
  for (const item of settings) {
    await pool.query(
      `INSERT INTO notification_settings (user_id, type, in_app, push)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, type)
       DO UPDATE SET in_app = EXCLUDED.in_app, push = EXCLUDED.push`,
      [userId, item.type, item.inApp, item.push]
    )
  }
  return getSettings(userId)
}

export async function registerPushToken (userId, { token, platform }) {
  await pool.query(
    `INSERT INTO push_tokens (id, user_id, token, platform)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (token)
     DO UPDATE SET user_id = EXCLUDED.user_id, platform = EXCLUDED.platform, last_seen_at = now()`,
    [randomUUID(), userId, token, platform]
  )
}

export async function deletePushToken (userId, token) {
  await pool.query(
    'DELETE FROM push_tokens WHERE user_id = $1 AND token = $2',
    [userId, token]
  )
}
