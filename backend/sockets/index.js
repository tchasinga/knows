import { Server } from 'socket.io'
import jwt from 'jsonwebtoken'
import User from '../models/user.models.js'
import pool from '../db/pool.js'
import { loadEnv } from '../lib/env.js'
import { setIo } from '../lib/realtime.js'
import * as chat from '../services/chat.service.js'

const env = loadEnv()

export function attachSockets (server) {
  const io = new Server(server, {
    cors: { origin: '*' },
    pingInterval: 25000,
    pingTimeout: 20000
  })

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token
      if (!token) return next(new Error('UNAUTHENTICATED'))
      const decoded = jwt.verify(token, env.jwtSecret)
      const user = await User.findUserById(decoded.id)
      if (!user || user.deletedAt) return next(new Error('UNAUTHENTICATED'))
      socket.user = user
      next()
    } catch {
      next(new Error('UNAUTHENTICATED'))
    }
  })

  io.on('connection', socket => {
    const userId = socket.user._id
    socket.join(`user:${userId}`)
    pool.query('UPDATE users SET last_seen_at = now() WHERE id = $1', [userId]).catch(() => {})
    socket.broadcast.emit('presence:update', {
      userId,
      online: true,
      lastSeenAt: new Date().toISOString()
    })

    socket.on('conversation:join', async (payload, ack) => {
      try {
        await chat.assertConversationAccess(userId, payload.conversationId)
        socket.join(`conversation:${payload.conversationId}`)
        ack?.({ ok: true })
      } catch (error) {
        ack?.({ ok: false, error: error.message })
        socket.emit('error', { code: error.code || 'FORBIDDEN', message: error.message })
      }
    })

    socket.on('conversation:leave', payload => {
      socket.leave(`conversation:${payload.conversationId}`)
    })

    socket.on('message:send', async (payload, ack) => {
      try {
        const message = await chat.sendMessage(userId, payload.conversationId, payload)
        ack?.({ message })
      } catch (error) {
        ack?.({ error: error.message })
        socket.emit('error', { code: error.code || 'INTERNAL', message: error.message })
      }
    })

    socket.on('message:delivered', async payload => {
      try {
        await chat.markDelivered(userId, payload.conversationId, payload.messageId)
      } catch (error) {
        socket.emit('error', { code: error.code || 'FORBIDDEN', message: error.message })
      }
    })

    socket.on('message:read', async payload => {
      try {
        await chat.markRead(userId, payload.conversationId)
      } catch (error) {
        socket.emit('error', { code: error.code || 'FORBIDDEN', message: error.message })
      }
    })

    socket.on('typing:start', async payload => {
      try {
        await chat.assertConversationAccess(userId, payload.conversationId)
        socket.to(`conversation:${payload.conversationId}`).emit('typing:update', {
          conversationId: payload.conversationId,
          userId,
          isTyping: true
        })
      } catch (error) {
        socket.emit('error', { code: error.code || 'FORBIDDEN', message: error.message })
      }
    })

    socket.on('typing:stop', async payload => {
      try {
        await chat.assertConversationAccess(userId, payload.conversationId)
        socket.to(`conversation:${payload.conversationId}`).emit('typing:update', {
          conversationId: payload.conversationId,
          userId,
          isTyping: false
        })
      } catch (error) {
        socket.emit('error', { code: error.code || 'FORBIDDEN', message: error.message })
      }
    })

    socket.on('presence:ping', async () => {
      await pool.query('UPDATE users SET last_seen_at = now() WHERE id = $1', [userId])
    })

    socket.on('sync:catchup', async (payload, ack) => {
      try {
        const messages = await chat.catchup(
          userId,
          payload.conversationId,
          payload.afterMessageId
        )
        ack?.({ messages })
      } catch (error) {
        ack?.({ error: error.message })
      }
    })

    socket.on('disconnect', async () => {
      await pool.query('UPDATE users SET last_seen_at = now() WHERE id = $1', [userId])
      socket.broadcast.emit('presence:update', {
        userId,
        online: false,
        lastSeenAt: new Date().toISOString()
      })
    })
  })

  setIo(io)
  return io
}
