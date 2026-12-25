import { io, type Socket } from 'socket.io-client'
import { API_URL } from './config'

let socket: Socket | null = null

export function connectSocket (token: string) {
  if (socket?.connected) return socket
  socket = io(API_URL, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 30000
  })
  return socket
}

export function getSocket () {
  return socket
}

export function disconnectSocket () {
  socket?.disconnect()
  socket = null
}
