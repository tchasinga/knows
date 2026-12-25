import { sendError } from '../lib/http.js'
import { HttpError } from '../lib/httpError.js'

export function notFound (req, res) {
  return sendError(res, 404, 'NOT_FOUND', `Cannot ${req.method} ${req.path}`)
}

export function errorHandler (error, req, res, next) {
  if (res.headersSent) {
    return next(error)
  }

  if (error instanceof HttpError) {
    return sendError(res, error.status, error.code, error.message, error.details)
  }

  if (error?.code === 'EMAIL_NOT_CONFIGURED' || error?.code === 'EMAIL_SEND_FAILED') {
    return sendError(res, 503, 'INTERNAL', error.message)
  }

  if (error?.code === 'LIMIT_FILE_SIZE') {
    return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'File exceeds the 8MB limit')
  }

  console.error('Unhandled error:', error)
  return sendError(res, 500, 'INTERNAL', 'Internal server error')
}
