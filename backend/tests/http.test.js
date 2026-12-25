import test from 'node:test'
import assert from 'node:assert/strict'
import { sendError, sendSuccess, zodDetails } from '../lib/http.js'
import { signupRequestSchema } from '../../shared/index.js'

function createMockRes () {
  return {
    statusCode: 200,
    body: null,
    status (code) {
      this.statusCode = code
      return this
    },
    json (payload) {
      this.body = payload
      return this
    }
  }
}

test('sendSuccess wraps payload with success true', () => {
  const res = createMockRes()
  sendSuccess(res, 200, { data: { status: 'ok' } })
  assert.equal(res.statusCode, 200)
  assert.deepEqual(res.body, { success: true, data: { status: 'ok' } })
})

test('sendError returns the consistent error envelope', () => {
  const res = createMockRes()
  sendError(res, 400, 'VALIDATION_ERROR', 'Email is invalid', [
    { path: 'email', message: 'Invalid email' }
  ])
  assert.equal(res.statusCode, 400)
  assert.equal(res.body.success, false)
  assert.equal(res.body.error.code, 'VALIDATION_ERROR')
  assert.equal(res.body.message, 'Email is invalid')
})

test('signup schema rejects short passwords', () => {
  const result = signupRequestSchema.safeParse({
    name: 'Ada',
    email: 'ada@example.com',
    password: 'short',
    gender: 'female'
  })
  assert.equal(result.success, false)
  assert.equal(zodDetails(result.error)[0].path, 'password')
})
