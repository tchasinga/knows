import { randomUUID } from 'crypto'
import pool from '../db/pool.js'
import User from '../models/user.models.js'
import { HttpError } from '../lib/httpError.js'
import { areConnected, assertNotBlocked, orderedPair } from './safety.service.js'
import { createNotification } from './notifications.service.js'

function mapPerson (row) {
  return {
    _id: row.id,
    name: row.name,
    username: row.username,
    profilepic: row.profilepic,
    headline: row.headline
  }
}

async function canRequest (sender, recipient) {
  if (recipient.connectionRequestPolicy === 'nobody') return false
  if (recipient.connectionRequestPolicy === 'everyone') return true

  const { rows } = await pool.query(
    `SELECT 1 FROM connections c1
     JOIN connections c2
       ON (
         CASE WHEN c1.user_a = $1 THEN c1.user_b ELSE c1.user_a END
         =
         CASE WHEN c2.user_a = $2 THEN c2.user_b ELSE c2.user_a END
       )
     WHERE (c1.user_a = $1 OR c1.user_b = $1)
       AND (c2.user_a = $2 OR c2.user_b = $2)
     LIMIT 1`,
    [sender._id, recipient._id]
  )
  return rows.length > 0
}

export async function sendRequest (sender, { recipientId, note }) {
  if (sender._id === recipientId) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'You cannot connect with yourself')
  }
  const recipient = await User.findUserById(recipientId)
  if (!recipient || recipient.deletedAt) {
    throw new HttpError(404, 'NOT_FOUND', 'User not found')
  }
  await assertNotBlocked(sender._id, recipientId)
  if (await areConnected(sender._id, recipientId)) {
    throw new HttpError(409, 'CONFLICT', 'You are already connected')
  }
  if (!(await canRequest(sender, recipient))) {
    throw new HttpError(403, 'FORBIDDEN', 'This person is not accepting connection requests')
  }

  const id = randomUUID()
  try {
    await pool.query(
      `INSERT INTO connection_requests (id, sender_id, recipient_id, note, status)
       VALUES ($1, $2, $3, $4, 'pending')`,
      [id, sender._id, recipientId, note || '']
    )
  } catch (error) {
    if (error.code === '23505') {
      throw new HttpError(409, 'CONFLICT', 'A pending request already exists')
    }
    throw error
  }

  await createNotification({
    userId: recipientId,
    type: 'connection_request',
    actorId: sender._id,
    entityType: 'connection_request',
    entityId: id
  })

  return { id, senderId: sender._id, recipientId, note: note || '', status: 'pending' }
}

export async function listRequests (userId, direction) {
  const column = direction === 'incoming' ? 'recipient_id' : 'sender_id'
  const other = direction === 'incoming' ? 'sender_id' : 'recipient_id'
  const { rows } = await pool.query(
    `SELECT r.id AS request_id, r.note, r.status, r.created_at,
            u.id, u.name, u.username, u.profilepic, u.headline
     FROM connection_requests r
     JOIN users u ON u.id = r.${other}
     WHERE r.${column} = $1 AND r.status = 'pending'
     ORDER BY r.created_at DESC`,
    [userId]
  )
  return rows.map(row => ({
    id: row.request_id,
    note: row.note,
    status: row.status,
    createdAt: row.created_at,
    user: mapPerson(row)
  }))
}

async function getPendingRequest (id) {
  const { rows } = await pool.query(
    `SELECT * FROM connection_requests WHERE id = $1 AND status = 'pending'`,
    [id]
  )
  if (!rows[0]) throw new HttpError(404, 'NOT_FOUND', 'Request not found')
  return rows[0]
}

export async function acceptRequest (userId, requestId) {
  const request = await getPendingRequest(requestId)
  if (request.recipient_id !== userId) {
    throw new HttpError(403, 'FORBIDDEN', 'Only the recipient can accept this request')
  }
  await assertNotBlocked(request.sender_id, request.recipient_id)
  const [userA, userB] = orderedPair(request.sender_id, request.recipient_id)
  await pool.query(
    `UPDATE connection_requests
     SET status = 'accepted', responded_at = now()
     WHERE id = $1`,
    [requestId]
  )
  await pool.query(
    `INSERT INTO connections (user_a, user_b) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [userA, userB]
  )
  await createNotification({
    userId: request.sender_id,
    type: 'connection_accepted',
    actorId: userId,
    entityType: 'user',
    entityId: userId
  })
}

export async function declineRequest (userId, requestId) {
  const request = await getPendingRequest(requestId)
  if (request.recipient_id !== userId) {
    throw new HttpError(403, 'FORBIDDEN', 'Only the recipient can decline this request')
  }
  await pool.query(
    `UPDATE connection_requests
     SET status = 'declined', responded_at = now()
     WHERE id = $1`,
    [requestId]
  )
}

export async function withdrawRequest (userId, requestId) {
  const request = await getPendingRequest(requestId)
  if (request.sender_id !== userId) {
    throw new HttpError(403, 'FORBIDDEN', 'Only the sender can withdraw this request')
  }
  await pool.query(
    `UPDATE connection_requests
     SET status = 'withdrawn', responded_at = now()
     WHERE id = $1`,
    [requestId]
  )
}

export async function listConnections (userId) {
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.username, u.profilepic, u.headline, c.created_at
     FROM connections c
     JOIN users u ON u.id = CASE WHEN c.user_a = $1 THEN c.user_b ELSE c.user_a END
     WHERE (c.user_a = $1 OR c.user_b = $1) AND u.deleted_at IS NULL
     ORDER BY c.created_at DESC`,
    [userId]
  )
  return rows.map(row => ({ ...mapPerson(row), connectedAt: row.created_at }))
}

export async function removeConnection (userId, otherId) {
  const [userA, userB] = orderedPair(userId, otherId)
  await pool.query(
    'DELETE FROM connections WHERE user_a = $1 AND user_b = $2',
    [userA, userB]
  )
}

export async function listMutuals (viewerId, userId) {
  await assertNotBlocked(viewerId, userId)
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.username, u.profilepic, u.headline
     FROM users u
     WHERE u.deleted_at IS NULL
       AND EXISTS (
         SELECT 1 FROM connections c
         WHERE (c.user_a = LEAST($1, u.id) AND c.user_b = GREATEST($1, u.id))
       )
       AND EXISTS (
         SELECT 1 FROM connections c
         WHERE (c.user_a = LEAST($2, u.id) AND c.user_b = GREATEST($2, u.id))
       )
     ORDER BY u.name`,
    [viewerId, userId]
  )
  return rows.map(mapPerson)
}

export async function blockUser (userId, otherId) {
  if (userId === otherId) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'You cannot block yourself')
  }
  await pool.query(
    `INSERT INTO blocks (blocker_id, blocked_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [userId, otherId]
  )
  await removeConnection(userId, otherId)
  await pool.query(
    `UPDATE connection_requests
     SET status = 'declined', responded_at = now()
     WHERE status = 'pending'
       AND ((sender_id = $1 AND recipient_id = $2) OR (sender_id = $2 AND recipient_id = $1))`,
    [userId, otherId]
  )
}

export async function unblockUser (userId, otherId) {
  await pool.query(
    'DELETE FROM blocks WHERE blocker_id = $1 AND blocked_id = $2',
    [userId, otherId]
  )
}

export async function muteUser (userId, otherId) {
  if (userId === otherId) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'You cannot mute yourself')
  }
  await pool.query(
    `INSERT INTO mutes (muter_id, muted_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [userId, otherId]
  )
}

export async function unmuteUser (userId, otherId) {
  await pool.query(
    'DELETE FROM mutes WHERE muter_id = $1 AND muted_id = $2',
    [userId, otherId]
  )
}

export async function createReport (userId, payload) {
  if (!payload.targetUserId && !payload.targetPostId && !payload.targetCommentId) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'A report target is required')
  }
  const id = randomUUID()
  await pool.query(
    `INSERT INTO reports (id, reporter_id, target_user_id, target_post_id, target_comment_id, reason, details)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      id,
      userId,
      payload.targetUserId || null,
      payload.targetPostId || null,
      payload.targetCommentId || null,
      payload.reason,
      payload.details || ''
    ]
  )
  return { id }
}
