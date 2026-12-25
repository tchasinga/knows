import { randomUUID } from 'crypto'
import pool from '../db/pool.js'
import { HttpError } from '../lib/httpError.js'
import { decodeCursor, encodeCursor, parseLimit } from '../lib/cursor.js'
import { assertNotBlocked, isBlockedEitherWay } from './safety.service.js'
import { createNotification } from './notifications.service.js'
import User from '../models/user.models.js'

async function hydratePosts (viewerId, rows) {
  if (rows.length === 0) return []
  const ids = rows.map(row => row.id)
  const [images, likes, comments, saved, authors] = await Promise.all([
    pool.query(
      'SELECT * FROM post_images WHERE post_id = ANY($1) ORDER BY position',
      [ids]
    ),
    pool.query(
      `SELECT post_id, COUNT(*)::int AS count,
              BOOL_OR(user_id = $2) AS liked
       FROM post_likes WHERE post_id = ANY($1)
       GROUP BY post_id`,
      [ids, viewerId]
    ),
    pool.query(
      `SELECT post_id, COUNT(*)::int AS count
       FROM comments WHERE post_id = ANY($1) AND deleted_at IS NULL
       GROUP BY post_id`,
      [ids]
    ),
    pool.query(
      'SELECT post_id FROM saved_posts WHERE user_id = $1 AND post_id = ANY($2)',
      [viewerId, ids]
    ),
    pool.query(
      `SELECT id, name, username, profilepic, headline
       FROM users WHERE id = ANY($1)`,
      [rows.map(row => row.author_id)]
    )
  ])

  const imageMap = groupBy(images.rows, 'post_id')
  const likeMap = Object.fromEntries(likes.rows.map(row => [row.post_id, row]))
  const commentMap = Object.fromEntries(comments.rows.map(row => [row.post_id, row.count]))
  const savedSet = new Set(saved.rows.map(row => row.post_id))
  const authorMap = Object.fromEntries(authors.rows.map(row => [row.id, row]))

  return rows.map(row => {
    const author = authorMap[row.author_id] || {}
    const like = likeMap[row.id]
    return {
      id: row.id,
      body: row.body,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      author: {
        _id: row.author_id,
        name: author.name,
        username: author.username,
        profilepic: author.profilepic,
        headline: author.headline
      },
      images: (imageMap[row.id] || []).map(image => ({
        id: image.id,
        url: image.url,
        width: image.width,
        height: image.height
      })),
      likeCount: like?.count || 0,
      liked: Boolean(like?.liked),
      commentCount: commentMap[row.id] || 0,
      saved: savedSet.has(row.id)
    }
  })
}

function groupBy (rows, key) {
  return rows.reduce((acc, row) => {
    acc[row[key]] = acc[row[key]] || []
    acc[row[key]].push(row)
    return acc
  }, {})
}

async function getVisiblePost (viewerId, postId) {
  const { rows } = await pool.query(
    'SELECT * FROM posts WHERE id = $1 AND deleted_at IS NULL',
    [postId]
  )
  const post = rows[0]
  if (!post) throw new HttpError(404, 'NOT_FOUND', 'Post not found')
  if (await isBlockedEitherWay(viewerId, post.author_id)) {
    throw new HttpError(404, 'NOT_FOUND', 'Post not found')
  }
  return post
}

export async function getFeed (viewerId, query) {
  const limit = parseLimit(query.limit)
  const cursor = decodeCursor(query.cursor)
  const params = [viewerId]
  let sql = `
    SELECT p.* FROM posts p
    WHERE p.deleted_at IS NULL
      AND (
        p.author_id = $1
        OR EXISTS (
          SELECT 1 FROM connections c
          WHERE (c.user_a = LEAST($1, p.author_id) AND c.user_b = GREATEST($1, p.author_id))
        )
      )
      AND NOT EXISTS (
        SELECT 1 FROM blocks b
        WHERE (b.blocker_id = $1 AND b.blocked_id = p.author_id)
           OR (b.blocker_id = p.author_id AND b.blocked_id = $1)
      )
      AND NOT EXISTS (
        SELECT 1 FROM mutes m WHERE m.muter_id = $1 AND m.muted_id = p.author_id
      )`
  if (cursor) {
    params.push(cursor.createdAt, cursor.id)
    sql += ` AND (p.created_at, p.id) < ($2::timestamptz, $3)`
  }
  params.push(limit + 1)
  sql += ` ORDER BY p.created_at DESC, p.id DESC LIMIT $${params.length}`
  const { rows } = await pool.query(sql, params)
  const hasMore = rows.length > limit
  const page = hasMore ? rows.slice(0, limit) : rows
  const data = await hydratePosts(viewerId, page)
  const last = page[page.length - 1]
  return {
    data,
    meta: { nextCursor: hasMore && last ? encodeCursor(last.created_at, last.id) : null }
  }
}

export async function createPost (userId, { body, imageUrls = [] }) {
  if (!body?.trim() && imageUrls.length === 0) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Post body or image is required')
  }
  const id = randomUUID()
  await pool.query(
    'INSERT INTO posts (id, author_id, body) VALUES ($1, $2, $3)',
    [id, userId, body?.trim() || '']
  )
  for (const [index, url] of imageUrls.entries()) {
    await pool.query(
      'INSERT INTO post_images (id, post_id, url, position) VALUES ($1, $2, $3, $4)',
      [randomUUID(), id, url, index]
    )
  }
  await saveMentions(userId, body || '', id, null)
  const { rows } = await pool.query('SELECT * FROM posts WHERE id = $1', [id])
  const [post] = await hydratePosts(userId, rows)
  return post
}

export async function getPost (viewerId, postId) {
  const post = await getVisiblePost(viewerId, postId)
  const [hydrated] = await hydratePosts(viewerId, [post])
  return hydrated
}

export async function updatePost (userId, postId, body) {
  const post = await getVisiblePost(userId, postId)
  if (post.author_id !== userId) {
    throw new HttpError(403, 'FORBIDDEN', 'You can only edit your own posts')
  }
  await pool.query('UPDATE posts SET body = $1 WHERE id = $2', [body, postId])
  return getPost(userId, postId)
}

export async function deletePost (userId, postId) {
  const post = await getVisiblePost(userId, postId)
  if (post.author_id !== userId) {
    throw new HttpError(403, 'FORBIDDEN', 'You can only delete your own posts')
  }
  await pool.query('UPDATE posts SET deleted_at = now() WHERE id = $1', [postId])
}

export async function likePost (userId, postId) {
  const post = await getVisiblePost(userId, postId)
  await pool.query(
    `INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [postId, userId]
  )
  await createNotification({
    userId: post.author_id,
    type: 'like',
    actorId: userId,
    entityType: 'post',
    entityId: postId,
    groupKey: `like:${postId}`
  })
  return getPost(userId, postId)
}

export async function unlikePost (userId, postId) {
  await getVisiblePost(userId, postId)
  await pool.query(
    'DELETE FROM post_likes WHERE post_id = $1 AND user_id = $2',
    [postId, userId]
  )
  return getPost(userId, postId)
}

export async function listLikers (viewerId, postId, query) {
  await getVisiblePost(viewerId, postId)
  const limit = parseLimit(query.limit)
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.username, u.profilepic, pl.created_at
     FROM post_likes pl
     JOIN users u ON u.id = pl.user_id
     WHERE pl.post_id = $1
     ORDER BY pl.created_at DESC
     LIMIT $2`,
    [postId, limit]
  )
  return rows.map(row => ({
    _id: row.id,
    name: row.name,
    username: row.username,
    profilepic: row.profilepic
  }))
}

export async function savePost (userId, postId) {
  await getVisiblePost(userId, postId)
  await pool.query(
    `INSERT INTO saved_posts (user_id, post_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [userId, postId]
  )
}

export async function unsavePost (userId, postId) {
  await pool.query(
    'DELETE FROM saved_posts WHERE user_id = $1 AND post_id = $2',
    [userId, postId]
  )
}

export async function listSaved (userId, query) {
  const limit = parseLimit(query.limit)
  const { rows } = await pool.query(
    `SELECT p.* FROM saved_posts s
     JOIN posts p ON p.id = s.post_id
     WHERE s.user_id = $1 AND p.deleted_at IS NULL
     ORDER BY s.created_at DESC
     LIMIT $2`,
    [userId, limit]
  )
  return hydratePosts(userId, rows)
}

async function saveMentions (actorId, body, postId, commentId) {
  const handles = [...body.matchAll(/@([a-z0-9_]{3,24})/g)].map(match => match[1])
  for (const username of new Set(handles)) {
    const user = await User.findUserByUsername(username)
    if (!user) continue
    await pool.query(
      `INSERT INTO mentions (id, actor_id, mentioned_user_id, post_id, comment_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [randomUUID(), actorId, user._id, postId, commentId]
    )
    await createNotification({
      userId: user._id,
      type: 'mention',
      actorId,
      entityType: commentId ? 'comment' : 'post',
      entityId: commentId || postId
    })
  }
}

export async function listComments (viewerId, postId, query) {
  await getVisiblePost(viewerId, postId)
  const limit = parseLimit(query.limit, 30)
  const { rows } = await pool.query(
    `SELECT c.*, u.name, u.username, u.profilepic,
            (SELECT COUNT(*)::int FROM comment_likes cl WHERE cl.comment_id = c.id) AS like_count,
            EXISTS(SELECT 1 FROM comment_likes cl WHERE cl.comment_id = c.id AND cl.user_id = $2) AS liked
     FROM comments c
     JOIN users u ON u.id = c.author_id
     WHERE c.post_id = $1 AND c.deleted_at IS NULL
     ORDER BY c.created_at ASC
     LIMIT $3`,
    [postId, viewerId, limit]
  )

  const mapped = rows.map(row => ({
    id: row.id,
    postId: row.post_id,
    parentId: row.parent_id,
    body: row.body,
    createdAt: row.created_at,
    likeCount: row.like_count,
    liked: row.liked,
    author: {
      _id: row.author_id,
      name: row.name,
      username: row.username,
      profilepic: row.profilepic
    },
    replies: []
  }))

  const tops = mapped.filter(item => !item.parentId)
  for (const reply of mapped.filter(item => item.parentId)) {
    const parent = tops.find(item => item.id === reply.parentId)
    if (parent) parent.replies.push(reply)
  }
  return tops
}

export async function createComment (userId, postId, { body, parentId }) {
  const post = await getVisiblePost(userId, postId)
  if (parentId) {
    const { rows } = await pool.query(
      'SELECT * FROM comments WHERE id = $1 AND post_id = $2 AND deleted_at IS NULL',
      [parentId, postId]
    )
    const parent = rows[0]
    if (!parent) throw new HttpError(404, 'NOT_FOUND', 'Comment not found')
    if (parent.parent_id) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Replies can only be one level deep')
    }
  }

  const id = randomUUID()
  await pool.query(
    `INSERT INTO comments (id, post_id, author_id, parent_id, body)
     VALUES ($1, $2, $3, $4, $5)`,
    [id, postId, userId, parentId || null, body]
  )
  await saveMentions(userId, body, postId, id)

  if (parentId) {
    const { rows } = await pool.query('SELECT author_id FROM comments WHERE id = $1', [parentId])
    await createNotification({
      userId: rows[0].author_id,
      type: 'reply',
      actorId: userId,
      entityType: 'comment',
      entityId: id
    })
  } else {
    await createNotification({
      userId: post.author_id,
      type: 'comment',
      actorId: userId,
      entityType: 'post',
      entityId: postId
    })
  }

  const comments = await listComments(userId, postId, { limit: 50 })
  return comments
}

export async function updateComment (userId, commentId, body) {
  const { rows } = await pool.query(
    'SELECT * FROM comments WHERE id = $1 AND deleted_at IS NULL',
    [commentId]
  )
  const comment = rows[0]
  if (!comment) throw new HttpError(404, 'NOT_FOUND', 'Comment not found')
  if (comment.author_id !== userId) {
    throw new HttpError(403, 'FORBIDDEN', 'You can only edit your own comments')
  }
  await pool.query('UPDATE comments SET body = $1 WHERE id = $2', [body, commentId])
}

export async function deleteComment (userId, commentId) {
  const { rows } = await pool.query(
    'SELECT * FROM comments WHERE id = $1 AND deleted_at IS NULL',
    [commentId]
  )
  const comment = rows[0]
  if (!comment) throw new HttpError(404, 'NOT_FOUND', 'Comment not found')
  if (comment.author_id !== userId) {
    throw new HttpError(403, 'FORBIDDEN', 'You can only delete your own comments')
  }
  await pool.query('UPDATE comments SET deleted_at = now() WHERE id = $1', [commentId])
}

export async function likeComment (userId, commentId) {
  const { rows } = await pool.query(
    'SELECT * FROM comments WHERE id = $1 AND deleted_at IS NULL',
    [commentId]
  )
  if (!rows[0]) throw new HttpError(404, 'NOT_FOUND', 'Comment not found')
  await assertNotBlocked(userId, rows[0].author_id)
  await pool.query(
    `INSERT INTO comment_likes (comment_id, user_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [commentId, userId]
  )
}

export async function unlikeComment (userId, commentId) {
  await pool.query(
    'DELETE FROM comment_likes WHERE comment_id = $1 AND user_id = $2',
    [commentId, userId]
  )
}

export async function search (viewerId, { q, type = 'all' }) {
  const query = `%${String(q || '').trim()}%`
  const people = type === 'posts' ? [] : (await pool.query(
    `SELECT id, name, username, profilepic, headline
     FROM users
     WHERE deleted_at IS NULL
       AND id <> $1
       AND (name ILIKE $2 OR username ILIKE $2 OR headline ILIKE $2)
       AND NOT EXISTS (
         SELECT 1 FROM blocks b
         WHERE (b.blocker_id = $1 AND b.blocked_id = users.id)
            OR (b.blocker_id = users.id AND b.blocked_id = $1)
       )
     ORDER BY name
     LIMIT 20`,
    [viewerId, query]
  )).rows.map(row => ({
    _id: row.id,
    name: row.name,
    username: row.username,
    profilepic: row.profilepic,
    headline: row.headline
  }))

  const posts = type === 'people' ? [] : await hydratePosts(
    viewerId,
    (await pool.query(
      `SELECT p.* FROM posts p
       WHERE p.deleted_at IS NULL AND p.body ILIKE $2
         AND NOT EXISTS (
           SELECT 1 FROM blocks b
           WHERE (b.blocker_id = $1 AND b.blocked_id = p.author_id)
              OR (b.blocker_id = p.author_id AND b.blocked_id = $1)
         )
       ORDER BY p.created_at DESC
       LIMIT 20`,
      [viewerId, query]
    )).rows
  )

  return { people, posts }
}

export { hydratePosts }
