import { randomUUID } from 'crypto'
import pool from '../db/pool.js'
import { HttpError } from '../lib/httpError.js'
import { decodeCursor, encodeCursor, parseLimit } from '../lib/cursor.js'
import { areConnected, assertNotBlocked, orderedPair } from './safety.service.js'
import { createNotification } from './notifications.service.js'
import { emitToConversation, emitToUser } from '../lib/realtime.js'

async function getConversationForUser (userId, conversationId) {
  const { rows } = await pool.query(
    `SELECT c.* FROM conversations c
     JOIN conversation_members m ON m.conversation_id = c.id
     WHERE c.id = $1 AND m.user_id = $2`,
    [conversationId, userId]
  )
  if (!rows[0]) throw new HttpError(404, 'NOT_FOUND', 'Conversation not found')
  return rows[0]
}

function otherUserId (conversation, userId) {
  return conversation.user_a === userId ? conversation.user_b : conversation.user_a
}

export async function assertConversationAccess (userId, conversationId) {
  const conversation = await getConversationForUser(userId, conversationId)
  const otherId = otherUserId(conversation, userId)
  await assertNotBlocked(userId, otherId)
  if (!(await areConnected(userId, otherId))) {
    throw new HttpError(403, 'FORBIDDEN', 'Chat is available to connections only')
  }
  return conversation
}

export async function listConversations (userId) {
  const { rows } = await pool.query(
    `SELECT c.*,
            u.id AS other_id, u.name, u.username, u.profilepic, u.headline,
            lm.id AS last_id, lm.body AS last_body, lm.image_url AS last_image, lm.created_at AS last_created,
            (
              SELECT COUNT(*)::int FROM messages m
              WHERE m.conversation_id = c.id
                AND m.sender_id <> $1
                AND NOT EXISTS (
                  SELECT 1 FROM message_reads r
                  WHERE r.message_id = m.id AND r.user_id = $1
                )
            ) AS unread
     FROM conversations c
     JOIN conversation_members mem ON mem.conversation_id = c.id AND mem.user_id = $1
     JOIN users u ON u.id = CASE WHEN c.user_a = $1 THEN c.user_b ELSE c.user_a END
     LEFT JOIN LATERAL (
       SELECT * FROM messages m
       WHERE m.conversation_id = c.id
       ORDER BY m.created_at DESC, m.id DESC
       LIMIT 1
     ) lm ON true
     WHERE u.deleted_at IS NULL
     ORDER BY COALESCE(c.last_message_at, c.created_at) DESC`,
    [userId]
  )

  return rows.map(row => ({
    id: row.id,
    lastMessageAt: row.last_message_at,
    unread: row.unread,
    user: {
      _id: row.other_id,
      name: row.name,
      username: row.username,
      profilepic: row.profilepic,
      headline: row.headline
    },
    lastMessage: row.last_id
      ? {
          id: row.last_id,
          body: row.last_body,
          imageUrl: row.last_image,
          createdAt: row.last_created
        }
      : null
  }))
}

export async function openConversation (userId, otherId) {
  if (userId === otherId) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'You cannot message yourself')
  }
  await assertNotBlocked(userId, otherId)
  if (!(await areConnected(userId, otherId))) {
    throw new HttpError(403, 'FORBIDDEN', 'Chat is available to connections only')
  }

  const [userA, userB] = orderedPair(userId, otherId)
  const existing = await pool.query(
    'SELECT * FROM conversations WHERE user_a = $1 AND user_b = $2',
    [userA, userB]
  )
  if (existing.rows[0]) return existing.rows[0]

  const id = randomUUID()
  await pool.query(
    'INSERT INTO conversations (id, user_a, user_b) VALUES ($1, $2, $3)',
    [id, userA, userB]
  )
  await pool.query(
    `INSERT INTO conversation_members (conversation_id, user_id)
     VALUES ($1, $2), ($1, $3)`,
    [id, userA, userB]
  )
  return { id, user_a: userA, user_b: userB }
}

export async function listMessages (userId, conversationId, query) {
  await assertConversationAccess(userId, conversationId)
  const limit = parseLimit(query.limit, 30)
  const cursor = decodeCursor(query.cursor)
  const params = [conversationId]
  let sql = 'SELECT * FROM messages WHERE conversation_id = $1'
  if (cursor) {
    params.push(cursor.createdAt, cursor.id)
    sql += ' AND (created_at, id) < ($2::timestamptz, $3)'
  }
  params.push(limit + 1)
  sql += ` ORDER BY created_at DESC, id DESC LIMIT $${params.length}`
  const { rows } = await pool.query(sql, params)
  const hasMore = rows.length > limit
  const page = hasMore ? rows.slice(0, limit) : rows
  const last = page[page.length - 1]
  return {
    data: page.reverse().map(mapMessage),
    meta: { nextCursor: hasMore && last ? encodeCursor(last.created_at, last.id) : null }
  }
}

export function mapMessage (row) {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    clientId: row.client_id,
    body: row.body,
    imageUrl: row.image_url,
    createdAt: row.created_at,
    deliveredAt: row.delivered_at
  }
}

export async function sendMessage (userId, conversationId, { clientId, body, imageUrl }) {
  const conversation = await assertConversationAccess(userId, conversationId)
  if (!clientId) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'clientId is required')
  }
  if (!body?.trim() && !imageUrl) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Message body or image is required')
  }

  const existing = await pool.query(
    'SELECT * FROM messages WHERE sender_id = $1 AND client_id = $2',
    [userId, clientId]
  )
  if (existing.rows[0]) return mapMessage(existing.rows[0])

  const id = randomUUID()
  const { rows } = await pool.query(
    `INSERT INTO messages (id, conversation_id, sender_id, client_id, body, image_url)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [id, conversationId, userId, clientId, body?.trim() || '', imageUrl || null]
  )
  await pool.query(
    'UPDATE conversations SET last_message_at = now() WHERE id = $1',
    [conversationId]
  )

  const message = mapMessage(rows[0])
  const otherId = otherUserId(conversation, userId)
  emitToConversation(conversationId, 'message:new', message)
  emitToUser(userId, 'message:ack', { clientId, message })
  emitToUser(otherId, 'conversation:updated', { conversationId })
  emitToUser(userId, 'conversation:updated', { conversationId })
  await createNotification({
    userId: otherId,
    type: 'message',
    actorId: userId,
    entityType: 'conversation',
    entityId: conversationId,
    groupKey: `message:${conversationId}`
  })
  return message
}

export async function markRead (userId, conversationId) {
  await assertConversationAccess(userId, conversationId)
  await pool.query(
    `INSERT INTO message_reads (message_id, user_id)
     SELECT id, $2 FROM messages
     WHERE conversation_id = $1 AND sender_id <> $2
     ON CONFLICT DO NOTHING`,
    [conversationId, userId]
  )
  await pool.query(
    `UPDATE conversation_members SET last_read_at = now()
     WHERE conversation_id = $1 AND user_id = $2`,
    [conversationId, userId]
  )
  const conversation = await getConversationForUser(userId, conversationId)
  emitToUser(otherUserId(conversation, userId), 'message:read', {
    conversationId,
    userId,
    at: new Date().toISOString()
  })
}

export async function markDelivered (userId, conversationId, messageId) {
  await assertConversationAccess(userId, conversationId)
  await pool.query(
    `UPDATE messages SET delivered_at = COALESCE(delivered_at, now())
     WHERE id = $1 AND conversation_id = $2 AND sender_id <> $3`,
    [messageId, conversationId, userId]
  )
  emitToConversation(conversationId, 'message:delivered', {
    messageId,
    userId,
    at: new Date().toISOString()
  })
}

export async function catchup (userId, conversationId, afterMessageId) {
  await assertConversationAccess(userId, conversationId)
  if (!afterMessageId) {
    const result = await listMessages(userId, conversationId, { limit: 50 })
    return result.data
  }
  const { rows } = await pool.query(
    `SELECT * FROM messages
     WHERE conversation_id = $1
       AND created_at > (SELECT created_at FROM messages WHERE id = $2)
     ORDER BY created_at ASC, id ASC`,
    [conversationId, afterMessageId]
  )
  return rows.map(mapMessage)
}
