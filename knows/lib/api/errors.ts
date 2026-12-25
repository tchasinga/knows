import { apiErrorSchema, type ApiErrorBody } from '@knows/shared'

export class ApiError extends Error {
  status: number
  code: string
  details?: ApiErrorBody['error']['details']

  constructor (
    message: string,
    status: number,
    code = 'INTERNAL',
    details?: ApiErrorBody['error']['details']
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function getErrorMessage (body: unknown, fallback = 'Something went wrong') {
  const parsed = apiErrorSchema.safeParse(body)
  if (parsed.success) {
    return parsed.data.error.message
  }

  if (body && typeof body === 'object' && 'message' in body) {
    const message = (body as { message?: unknown }).message
    if (typeof message === 'string' && message.trim()) {
      return message
    }
  }

  return fallback
}
