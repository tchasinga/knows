import { API_URL } from '../config'
import { ApiError, getErrorMessage } from './errors'
import { getSecureItem, setSecureItem } from '../storage'

type RequestOptions = {
  method?: string
  body?: unknown
  token?: string | null
  schema?: { parse: (data: unknown) => unknown }
  formData?: FormData
  skipRefresh?: boolean
}

async function refreshAccessToken () {
  const refreshToken = await getSecureItem('refreshToken')
  if (!refreshToken) return null

  const response = await fetch(`${API_URL}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken })
  })
  const payload = await response.json()
  if (!response.ok) return null

  await setSecureItem('accessToken', payload.data.accessToken)
  await setSecureItem('refreshToken', payload.data.refreshToken)
  return payload.data.accessToken as string
}

export async function apiRequest<T> (
  path: string,
  { method = 'GET', body, token, schema, formData, skipRefresh }: RequestOptions = {}
): Promise<T> {
  const headers: Record<string, string> = {}
  if (!formData) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: formData || (body === undefined ? undefined : JSON.stringify(body))
  })

  if (response.status === 401 && token && !skipRefresh) {
    const nextToken = await refreshAccessToken()
    if (nextToken) {
      return apiRequest<T>(path, { method, body, token: nextToken, schema, formData, skipRefresh: true })
    }
  }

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

export function unwrapData<T> (payload: { data: T }) {
  return payload.data
}
