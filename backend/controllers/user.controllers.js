import { sendError, sendSuccess } from '../lib/http.js'
import * as auth from '../services/auth.service.js'
import { HttpError } from '../lib/httpError.js'

function handleAuthError (res, error) {
  if (error instanceof HttpError) {
    return sendError(res, error.status, error.code, error.message, error.details)
  }
  console.error('Error during auth:', error)
  return sendError(res, 500, 'INTERNAL', 'Internal server error')
}

export const signup = async (req, res) => {
  try {
    const session = await auth.signup(req.body)
    return sendSuccess(res, 201, {
      token: session.accessToken,
      refreshToken: session.refreshToken,
      user: session.user,
      emailSent: session.emailSent,
      message: session.emailSent
        ? 'User created successfully'
        : `User created, but verification email was not sent: ${session.emailError}`
    })
  } catch (error) {
    return handleAuthError(res, error)
  }
}

export const signin = async (req, res) => {
  try {
    const session = await auth.login(req.body)
    return sendSuccess(res, 200, {
      token: session.accessToken,
      refreshToken: session.refreshToken,
      user: session.user,
      message: 'User signed in successfully'
    })
  } catch (error) {
    return handleAuthError(res, error)
  }
}
