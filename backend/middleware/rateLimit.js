import { rateLimit } from 'express-rate-limit'
import { sendError } from '../lib/http.js'

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => sendError(res, 429, 'RATE_LIMITED', 'Too many requests')
})

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => sendError(res, 429, 'RATE_LIMITED', 'Too many requests')
})
