import { sendError, zodDetails } from '../lib/http.js'

export function validateBody (schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body)
    if (!result.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        result.error.issues[0]?.message || 'Invalid request body',
        zodDetails(result.error)
      )
    }

    req.body = result.data
    next()
  }
}

export function validateQuery (schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query)
    if (!result.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        result.error.issues[0]?.message || 'Invalid query parameters',
        zodDetails(result.error)
      )
    }

    req.query = result.data
    next()
  }
}
