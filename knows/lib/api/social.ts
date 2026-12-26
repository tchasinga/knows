import { apiRequest, unwrapData } from './client'

type Envelope<T> = { success: true, data: T, meta?: { nextCursor?: string | null, unreadCount?: number } }

export async function apiGet<T = any> (path: string, token: string) {
  const payload = await apiRequest<Envelope<T>>(path, { token })
  return payload
}

export async function apiSend<T = any> (path: string, token: string | null, method: string, body?: unknown) {
  const payload = await apiRequest<Envelope<T>>(path, { method, token, body })
  return unwrapData(payload)
}

export async function uploadImage (token: string, uri: string, purpose: 'avatars' | 'posts' | 'messages') {
  const formData = new FormData()
  formData.append('purpose', purpose)
  formData.append('image', {
    uri,
    name: 'upload.jpg',
    type: 'image/jpeg'
  } as unknown as Blob)
  const payload = await apiRequest<Envelope<{ url: string, width: number, height: number }>>(
    '/api/v1/uploads',
    { method: 'POST', token, formData }
  )
  return payload.data
}
