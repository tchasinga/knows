import pool from '../db/pool.js'
import { HttpError } from '../lib/httpError.js'

export async function isBlockedEitherWay (userId, otherId) {
  const { rows } = await pool.query(
    `SELECT 1 FROM blocks
     WHERE (blocker_id = $1 AND blocked_id = $2)
        OR (blocker_id = $2 AND blocked_id = $1)
     LIMIT 1`,
    [userId, otherId]
  )
  return rows.length > 0
}

export async function assertNotBlocked (userId, otherId) {
  if (await isBlockedEitherWay(userId, otherId)) {
    throw new HttpError(403, 'FORBIDDEN', 'This action is not allowed')
  }
}

export async function areConnected (userId, otherId) {
  const userA = userId < otherId ? userId : otherId
  const userB = userId < otherId ? otherId : userId
  const { rows } = await pool.query(
    'SELECT 1 FROM connections WHERE user_a = $1 AND user_b = $2',
    [userA, userB]
  )
  return rows.length > 0
}

export function orderedPair (a, b) {
  return a < b ? [a, b] : [b, a]
}
