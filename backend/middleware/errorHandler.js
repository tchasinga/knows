import { sendError } from '../lib/http.js'

export function notFound (req, res) {
  return sendError(res, 404, 'NOT_FOUND', `Cannot ${req.method} ${req.path}`)
}

export function errorHandler (error, req, res, next) {
  console.error('Unhandled error:', error)
  if (res.headersSent) {
    return next(error)
  }

  return sendError(res, 500, 'INTERNAL', 'Internal server error')
}
