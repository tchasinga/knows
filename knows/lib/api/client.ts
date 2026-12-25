import { API_URL } from '../config'
import { ApiError, getErrorMessage } from './errors'

type RequestOptions = {
  method?: string
  body?: unknown
  token?: string | null
  schema?: { parse: (data: unknown) => unknown }
}

export async function apiRequest<T> (
  path: string,
  { method = 'GET', body, token, schema }: RequestOptions = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  })

  let payload: unknown = null
  const text = await response.text()
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      throw new ApiError('Invalid JSON response', response.status)
    }
  }

  if (!response.ok) {
    throw new ApiError(
      getErrorMessage(payload, 'Request failed'),
      response.status,
      payload && typeof payload === 'object' && 'error' in payload
        ? String((payload as { error?: { code?: string } }).error?.code || 'INTERNAL')
        : 'INTERNAL'
    )
  }

  if (schema) {
    return schema.parse(payload) as T
  }

  return payload as T
}
