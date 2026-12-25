export function sendSuccess (res, status, payload = {}) {
  return res.status(status).json({
    success: true,
    ...payload
  })
}

export function sendError (res, status, code, message, details) {
  const error = { code, message }
  if (details) {
    error.details = details
  }

  return res.status(status).json({
    success: false,
    error,
    message
  })
}

export function zodDetails (zodError) {
  return zodError.issues.map(issue => ({
    path: issue.path.join('.') || 'body',
    message: issue.message
  }))
}
