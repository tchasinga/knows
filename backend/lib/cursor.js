export function encodeCursor (createdAt, id) {
  const value = `${new Date(createdAt).toISOString()}|${id}`
  return Buffer.from(value, 'utf8').toString('base64url')
}

export function decodeCursor (cursor) {
  if (!cursor) return null
  try {
    const decoded = Buffer.from(String(cursor), 'base64url').toString('utf8')
    const [createdAt, id] = decoded.split('|')
    if (!createdAt || !id) return null
    const date = new Date(createdAt)
    if (Number.isNaN(date.getTime())) return null
    return { createdAt: date.toISOString(), id }
  } catch {
    return null
  }
}

export function parseLimit (value, fallback = 20) {
  const limit = Number(value)
  if (!Number.isInteger(limit) || limit < 1) return fallback
  return Math.min(limit, 50)
}
