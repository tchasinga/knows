import express from 'express'
import multer from 'multer'
import protect from '../middleware/protectrouter.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { authLimiter } from '../middleware/rateLimit.js'
import { sendData } from '../lib/http.js'
import { uploadImage } from '../lib/uploads.js'
import * as auth from '../services/auth.service.js'
import * as profile from '../services/profile.service.js'
import * as posts from '../services/posts.service.js'
import * as network from '../services/network.service.js'
import * as chat from '../services/chat.service.js'
import * as inbox from '../services/inbox.service.js'
import { encodeCursor } from '../lib/cursor.js'
import { validateBody } from '../middleware/validate.js'
import {
  accountSignupSchema,
  emailOnlySchema,
  refreshRequestSchema,
  resetPasswordSchema,
  signinRequestSchema,
  tokenRequestSchema
} from '../../shared/index.js'

const router = express.Router()
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }
})

router.post('/auth/signup', authLimiter, validateBody(accountSignupSchema), asyncHandler(async (req, res) => {
  const data = await auth.signup(req.body)
  return sendData(res, 201, data)
}))

router.post('/auth/login', authLimiter, validateBody(signinRequestSchema), asyncHandler(async (req, res) => {
  const data = await auth.login(req.body)
  return sendData(res, 200, data)
}))

router.post('/auth/refresh', authLimiter, validateBody(refreshRequestSchema), asyncHandler(async (req, res) => {
  const data = await auth.refresh(req.body.refreshToken)
  return sendData(res, 200, data)
}))

router.post('/auth/logout', protect, asyncHandler(async (req, res) => {
  await auth.logout(req.body.refreshToken)
  return sendData(res, 200, { ok: true })
}))

router.post('/auth/verify-email', validateBody(tokenRequestSchema), asyncHandler(async (req, res) => {
  const data = await auth.verifyEmail(req.body.token)
  return sendData(res, 200, data)
}))

router.post('/auth/resend-verification', protect, asyncHandler(async (req, res) => {
  await auth.resendVerification(req.user)
  return sendData(res, 200, { ok: true })
}))

router.post('/auth/forgot-password', authLimiter, validateBody(emailOnlySchema), asyncHandler(async (req, res) => {
  await auth.forgotPassword(req.body.email)
  return sendData(res, 200, { ok: true })
}))

router.post('/auth/reset-password', authLimiter, validateBody(resetPasswordSchema), asyncHandler(async (req, res) => {
  await auth.resetPassword(req.body.token, req.body.password)
  return sendData(res, 200, { ok: true })
}))

router.get('/auth/me', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await auth.me(req.user._id))
}))

router.patch('/me/onboarding', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await profile.completeOnboarding(req.user._id, req.body))
}))

router.get('/interests', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await profile.listInterests())
}))

router.put('/me/interests', protect, asyncHandler(async (req, res) => {
  await profile.setInterests(req.user._id, req.body.interestIds || [])
  return sendData(res, 200, await profile.getProfile(req.user._id, req.user._id))
}))

router.get('/users/:id', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await profile.getProfile(req.user._id, req.params.id))
}))

router.patch('/me', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await profile.updateMe(req.user._id, req.body))
}))

router.post('/me/avatar', protect, upload.single('image'), asyncHandler(async (req, res) => {
  const uploaded = await uploadImage(req.file, 'avatars')
  return sendData(res, 200, await profile.updateMe(req.user._id, { profilepic: uploaded.url }))
}))

router.delete('/me', protect, asyncHandler(async (req, res) => {
  await profile.deleteAccount(req.user._id)
  return sendData(res, 200, { ok: true })
}))

router.get('/users/:id/posts', protect, asyncHandler(async (req, res) => {
  const rows = await profile.listUserPosts(req.user._id, req.params.id, req.query)
  const data = await posts.hydratePosts(req.user._id, rows)
  const last = rows[rows.length - 1]
  return sendData(res, 200, data, {
    nextCursor: last ? encodeCursor(last.created_at, last.id) : null
  })
}))

router.get('/suggestions', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await profile.suggestions(req.user._id))
}))

router.get('/feed', protect, asyncHandler(async (req, res) => {
  const result = await posts.getFeed(req.user._id, req.query)
  return sendData(res, 200, result.data, result.meta)
}))

router.post('/posts', protect, asyncHandler(async (req, res) => {
  return sendData(res, 201, await posts.createPost(req.user._id, req.body))
}))

router.get('/posts/:id', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await posts.getPost(req.user._id, req.params.id))
}))

router.patch('/posts/:id', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await posts.updatePost(req.user._id, req.params.id, req.body.body))
}))

router.delete('/posts/:id', protect, asyncHandler(async (req, res) => {
  await posts.deletePost(req.user._id, req.params.id)
  return sendData(res, 200, { ok: true })
}))

router.post('/posts/:id/likes', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await posts.likePost(req.user._id, req.params.id))
}))

router.delete('/posts/:id/likes', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await posts.unlikePost(req.user._id, req.params.id))
}))

router.get('/posts/:id/likes', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await posts.listLikers(req.user._id, req.params.id, req.query))
}))

router.get('/posts/:id/comments', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await posts.listComments(req.user._id, req.params.id, req.query))
}))

router.post('/posts/:id/comments', protect, asyncHandler(async (req, res) => {
  return sendData(res, 201, await posts.createComment(req.user._id, req.params.id, req.body))
}))

router.patch('/comments/:id', protect, asyncHandler(async (req, res) => {
  await posts.updateComment(req.user._id, req.params.id, req.body.body)
  return sendData(res, 200, { ok: true })
}))

router.delete('/comments/:id', protect, asyncHandler(async (req, res) => {
  await posts.deleteComment(req.user._id, req.params.id)
  return sendData(res, 200, { ok: true })
}))

router.post('/comments/:id/likes', protect, asyncHandler(async (req, res) => {
  await posts.likeComment(req.user._id, req.params.id)
  return sendData(res, 200, { ok: true })
}))

router.delete('/comments/:id/likes', protect, asyncHandler(async (req, res) => {
  await posts.unlikeComment(req.user._id, req.params.id)
  return sendData(res, 200, { ok: true })
}))

router.post('/posts/:id/save', protect, asyncHandler(async (req, res) => {
  await posts.savePost(req.user._id, req.params.id)
  return sendData(res, 200, { ok: true })
}))

router.delete('/posts/:id/save', protect, asyncHandler(async (req, res) => {
  await posts.unsavePost(req.user._id, req.params.id)
  return sendData(res, 200, { ok: true })
}))

router.get('/me/saved', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await posts.listSaved(req.user._id, req.query))
}))

router.get('/search', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await posts.search(req.user._id, req.query))
}))

router.post('/connections/requests', protect, asyncHandler(async (req, res) => {
  return sendData(res, 201, await network.sendRequest(req.user, req.body))
}))

router.get('/connections/requests/incoming', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await network.listRequests(req.user._id, 'incoming'))
}))

router.get('/connections/requests/outgoing', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await network.listRequests(req.user._id, 'outgoing'))
}))

router.post('/connections/requests/:id/accept', protect, asyncHandler(async (req, res) => {
  await network.acceptRequest(req.user._id, req.params.id)
  return sendData(res, 200, { ok: true })
}))

router.post('/connections/requests/:id/decline', protect, asyncHandler(async (req, res) => {
  await network.declineRequest(req.user._id, req.params.id)
  return sendData(res, 200, { ok: true })
}))

router.post('/connections/requests/:id/withdraw', protect, asyncHandler(async (req, res) => {
  await network.withdrawRequest(req.user._id, req.params.id)
  return sendData(res, 200, { ok: true })
}))

router.get('/connections', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await network.listConnections(req.user._id))
}))

router.delete('/connections/:userId', protect, asyncHandler(async (req, res) => {
  await network.removeConnection(req.user._id, req.params.userId)
  return sendData(res, 200, { ok: true })
}))

router.get('/users/:id/mutuals', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await network.listMutuals(req.user._id, req.params.id))
}))

router.post('/users/:id/block', protect, asyncHandler(async (req, res) => {
  await network.blockUser(req.user._id, req.params.id)
  return sendData(res, 200, { ok: true })
}))

router.delete('/users/:id/block', protect, asyncHandler(async (req, res) => {
  await network.unblockUser(req.user._id, req.params.id)
  return sendData(res, 200, { ok: true })
}))

router.post('/users/:id/mute', protect, asyncHandler(async (req, res) => {
  await network.muteUser(req.user._id, req.params.id)
  return sendData(res, 200, { ok: true })
}))

router.delete('/users/:id/mute', protect, asyncHandler(async (req, res) => {
  await network.unmuteUser(req.user._id, req.params.id)
  return sendData(res, 200, { ok: true })
}))

router.post('/reports', protect, asyncHandler(async (req, res) => {
  return sendData(res, 201, await network.createReport(req.user._id, req.body))
}))

router.get('/conversations', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await chat.listConversations(req.user._id))
}))

router.post('/conversations', protect, asyncHandler(async (req, res) => {
  const conversation = await chat.openConversation(req.user._id, req.body.userId)
  return sendData(res, 201, conversation)
}))

router.get('/conversations/:id/messages', protect, asyncHandler(async (req, res) => {
  const result = await chat.listMessages(req.user._id, req.params.id, req.query)
  return sendData(res, 200, result.data, result.meta)
}))

router.post('/conversations/:id/messages', protect, asyncHandler(async (req, res) => {
  return sendData(res, 201, await chat.sendMessage(req.user._id, req.params.id, req.body))
}))

router.post('/conversations/:id/read', protect, asyncHandler(async (req, res) => {
  await chat.markRead(req.user._id, req.params.id)
  return sendData(res, 200, { ok: true })
}))

router.get('/notifications', protect, asyncHandler(async (req, res) => {
  const result = await inbox.listNotifications(req.user._id, req.query)
  return sendData(res, 200, result.data, result.meta)
}))

router.post('/notifications/read', protect, asyncHandler(async (req, res) => {
  await inbox.markNotificationsRead(req.user._id, req.body)
  return sendData(res, 200, { ok: true })
}))

router.get('/notification-settings', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await inbox.getSettings(req.user._id))
}))

router.put('/notification-settings', protect, asyncHandler(async (req, res) => {
  return sendData(res, 200, await inbox.putSettings(req.user._id, req.body.settings || []))
}))

router.post('/push-tokens', protect, asyncHandler(async (req, res) => {
  await inbox.registerPushToken(req.user._id, req.body)
  return sendData(res, 200, { ok: true })
}))

router.delete('/push-tokens', protect, asyncHandler(async (req, res) => {
  await inbox.deletePushToken(req.user._id, req.body.token)
  return sendData(res, 200, { ok: true })
}))

router.post('/uploads', protect, upload.single('image'), asyncHandler(async (req, res) => {
  const purpose = ['avatars', 'posts', 'messages'].includes(req.body.purpose)
    ? req.body.purpose
    : 'posts'
  return sendData(res, 201, await uploadImage(req.file, purpose))
}))

export default router
