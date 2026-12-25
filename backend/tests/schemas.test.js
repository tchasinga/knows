import test from 'node:test'
import assert from 'node:assert/strict'
import {
  signinRequestSchema,
  signupRequestSchema,
  createBookRequestSchema
} from '../lib/schemas.js'

test('signup schema accepts a valid payload and normalizes gender', () => {
  const result = signupRequestSchema.parse({
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    password: 'password1',
    gender: 'Female'
  })
  assert.equal(result.gender, 'female')
})

test('signin schema requires email and password', () => {
  const result = signinRequestSchema.safeParse({ email: 'not-an-email' })
  assert.equal(result.success, false)
})

test('create book schema coerces rating', () => {
  const result = createBookRequestSchema.parse({
    title: 'Dune',
    caption: 'A desert planet',
    image: 'data:image/jpeg;base64,abc',
    rating: '4'
  })
  assert.equal(result.rating, 4)
})
