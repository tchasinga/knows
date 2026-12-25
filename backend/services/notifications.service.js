import { randomUUID } from 'crypto'
import pool from '../db/pool.js'
import { emitToUser, isUserOnline } from '../lib/realtime.js'
import { loadEnv } from '../lib/env.js'

const env = loadEnv()

export const NOTIFICATION_TYPES = [
  'like',
  'comment',
  'reply',
  'mention',
  'connection_request',
  'connection_accepted',
  'message'
]

async function settingFor (userId, type) {
  const { rows } = await pool.query(
    'SELECT in_app, push FROM notification_settings WHERE user_id = $1 AND type = $2',
    [userId, type]
  )
  return rows[0] || { in_app: true, push: true }
}

async function sendPush (userId, title, body, data) {
  const { rows } = await pool.query(
    'SELECT token FROM push_tokens WHERE user_id = $1',
    [userId]
  )
  if (rows.length === 0) return

  const messages = rows.map(row => ({
    to: row.token,
    title,
    body,
    data,
    sound: 'default'
  }))

  const headers = { 'Content-Type': 'application/json' }
  if (env.expoAccessToken) {
    headers.Authorization = `Bearer ${env.expoAccessToken}`
  }

  const response = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers,
    body: JSON.stringify(messages)
  })

  if (!response.ok) {
    const text = await response.text()
    console.error('Expo push failed:', response.status, text)
  }
}

export async function createNotification ({
  userId,
  type,
  actorId,
  entityType,
  entityId,
  groupKey
}) {
  if (userId === actorId) return null

  const setting = await settingFor(userId, type)
  if (!setting.in_app && !setting.push) return null

  const id = randomUUID()
  const { rows } = await pool.query(
    `INSERT INTO notifications (id, user_id, type, actor_id, entity_type, entity_id, group_key)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [id, userId, type, actorId || null, entityType || null, entityId || null, groupKey || null]
  )

  const notification = mapNotification(rows[0])
  if (setting.in_app) {
    emitToUser(userId, 'notification:new', notification)
  }

  if (setting.push && !isUserOnline(userId)) {
    await sendPush(userId, 'Knows', notificationLabel(type), {
      type,
      entityType,
      entityId
    })
  }

  return notification
}

function notificationLabel (type) {
  switch (type) {
    case 'like':
      return 'Someone liked your post'
    case 'comment':
      return 'Someone commented on your post'
    case 'reply':
      return 'Someone replied to your comment'
    case 'mention':
      return 'Someone mentioned you'
    case 'connection_request':
      return 'You have a new connection request'
    case 'connection_accepted':
      return 'Your connection request was accepted'
    case 'message':
      return 'You have a new message'
    default: {
      const exhaustive = type
      return exhaustive
    }
  }
}

export function mapNotification (row) {
  return {
    id: row.id,
    type: row.type,
    actorId: row.actor_id,
    entityType: row.entity_type,
    entityId: row.entity_id,
    groupKey: row.group_key,
    readAt: row.read_at,
    createdAt: row.created_at
  }
}
