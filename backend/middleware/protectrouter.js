import jwt from 'jsonwebtoken'
import User from '../models/user.models.js'
import { loadEnv } from '../lib/env.js'
import { sendError } from '../lib/http.js'

const env = loadEnv()

const protect = async (req, res, next) => {
  try {
    let token

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1]
    }

    if (!token) {
      return sendError(res, 401, 'UNAUTHENTICATED', 'Not authorized, no token')
    }

    const decoded = jwt.verify(token, env.jwtSecret)
    req.user = await User.findUserById(decoded.id)

    if (!req.user || req.user.deletedAt) {
      return sendError(res, 401, 'UNAUTHENTICATED', 'User not found')
    }

    next()
  } catch (error) {
    console.error('Error in protect middleware:', error)
    return sendError(res, 401, 'UNAUTHENTICATED', 'Not authorized, token failed')
  }
}

export default protect
