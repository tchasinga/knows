let io = null

export function setIo (instance) {
  io = instance
}

export function getIo () {
  return io
}

export function emitToUser (userId, event, payload) {
  if (!io) return
  io.to(`user:${userId}`).emit(event, payload)
}

export function emitToConversation (conversationId, event, payload) {
  if (!io) return
  io.to(`conversation:${conversationId}`).emit(event, payload)
}

export function isUserOnline (userId) {
  if (!io) return false
  const room = io.sockets.adapter.rooms.get(`user:${userId}`)
  return Boolean(room && room.size > 0)
}
