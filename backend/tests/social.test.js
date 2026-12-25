import test from 'node:test'
import assert from 'node:assert/strict'
import dotenv from 'dotenv'
import { encodeCursor, decodeCursor } from '../lib/cursor.js'
import { hashToken } from '../lib/tokens.js'

dotenv.config()

const API = process.env.TEST_API_URL || 'http://127.0.0.1:8001'

test('cursor encoding round-trips', () => {
  const cursor = encodeCursor('2026-12-25T00:00:00.000Z', 'abc')
  assert.deepEqual(decodeCursor(cursor), {
    createdAt: '2026-12-25T00:00:00.000Z',
    id: 'abc'
  })
})

test('token hashes are stable and not reversible', () => {
  assert.equal(hashToken('secret'), hashToken('secret'))
  assert.notEqual(hashToken('secret'), 'secret')
})

async function api (path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  })
  const payload = await response.json()
  return { status: response.status, payload }
}

test('two users can sign up, connect, post, like, comment, and chat', async (t) => {
  const health = await fetch(`${API}/health`)
  if (!health.ok) {
    t.skip('API is not running on TEST_API_URL')
    return
  }

  const stamp = Date.now()
  const password = 'password12'
  const userA = await api('/api/v1/auth/signup', {
    method: 'POST',
    body: { name: 'Ada Test', email: `ada.${stamp}@example.com`, password }
  })
  const userB = await api('/api/v1/auth/signup', {
    method: 'POST',
    body: { name: 'Alan Test', email: `alan.${stamp}@example.com`, password }
  })

  assert.equal(userA.status, 201)
  assert.equal(userB.status, 201)

  const tokenA = userA.payload.data.accessToken
  const tokenB = userB.payload.data.accessToken
  const idA = userA.payload.data.user._id
  const idB = userB.payload.data.user._id

  const onboardA = await api('/api/v1/me/onboarding', {
    method: 'PATCH',
    token: tokenA,
    body: { username: `ada_${stamp}`, headline: 'Engineer', interestIds: ['int-mobile'] }
  })
  const onboardB = await api('/api/v1/me/onboarding', {
    method: 'PATCH',
    token: tokenB,
    body: { username: `alan_${stamp}`, headline: 'Designer', interestIds: ['int-product-design'] }
  })
  assert.equal(onboardA.status, 200)
  assert.equal(onboardB.status, 200)

  const request = await api('/api/v1/connections/requests', {
    method: 'POST',
    token: tokenA,
    body: { recipientId: idB, note: 'Hello' }
  })
  assert.equal(request.status, 201)

  const incoming = await api('/api/v1/connections/requests/incoming', { token: tokenB })
  assert.equal(incoming.payload.data.length, 1)
  assert.equal(incoming.payload.data[0].id, request.payload.data.id)

  const accepted = await api(`/api/v1/connections/requests/${incoming.payload.data[0].id}/accept`, {
    method: 'POST',
    token: tokenB
  })
  assert.equal(accepted.status, 200)

  const post = await api('/api/v1/posts', {
    method: 'POST',
    token: tokenA,
    body: { body: `Hello from Ada ${stamp}` }
  })
  assert.equal(post.status, 201)

  const feed = await api('/api/v1/feed', { token: tokenB })
  assert.equal(feed.status, 200)
  assert.ok(feed.payload.data.some(item => item.id === post.payload.data.id))

  const liked = await api(`/api/v1/posts/${post.payload.data.id}/likes`, {
    method: 'POST',
    token: tokenB
  })
  assert.equal(liked.payload.data.liked, true)

  const comments = await api(`/api/v1/posts/${post.payload.data.id}/comments`, {
    method: 'POST',
    token: tokenB,
    body: { body: 'Nice post' }
  })
  assert.equal(comments.status, 201)

  const conversation = await api('/api/v1/conversations', {
    method: 'POST',
    token: tokenA,
    body: { userId: idB }
  })
  assert.equal(conversation.status, 201)

  const message = await api(`/api/v1/conversations/${conversation.payload.data.id}/messages`, {
    method: 'POST',
    token: tokenA,
    body: { clientId: `client-${stamp}`, body: 'Hey Alan' }
  })
  assert.equal(message.status, 201)

  const duplicate = await api(`/api/v1/conversations/${conversation.payload.data.id}/messages`, {
    method: 'POST',
    token: tokenA,
    body: { clientId: `client-${stamp}`, body: 'Hey Alan' }
  })
  assert.equal(duplicate.payload.data.id, message.payload.data.id)

  const notifications = await api('/api/v1/notifications', { token: tokenB })
  assert.equal(notifications.status, 200)
  assert.ok(notifications.payload.data.length > 0)

  const blockedChat = await api(`/api/v1/users/${idA}/block`, {
    method: 'POST',
    token: tokenB
  })
  assert.equal(blockedChat.status, 200)

  const denied = await api(`/api/v1/conversations/${conversation.payload.data.id}/messages`, {
    method: 'POST',
    token: tokenA,
    body: { clientId: `client-blocked-${stamp}`, body: 'Still there?' }
  })
  assert.equal(denied.status, 403)
})
