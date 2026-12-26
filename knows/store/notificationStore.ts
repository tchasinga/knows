import { create } from 'zustand'
import * as Notifications from 'expo-notifications'
import { apiGet } from '../lib/api/social'
import { getSocket } from '../lib/socket'

type NotificationItem = {
  readAt?: string | null
}

type NotificationStore = {
  unreadCount: number
  refresh: (token: string) => Promise<void>
  start: (token: string) => Promise<void>
  stop: () => void
  reset: () => void
}

async function setAppBadge (count: number) {
  try {
    await Notifications.setBadgeCountAsync(count)
  } catch {
    // Web and some simulators do not support app icon badges.
  }
}

async function countFromNotificationList (token: string) {
  let unreadCount = 0
  let cursor: string | null = null

  do {
    const query = new URLSearchParams({ limit: '50' })
    if (cursor) query.set('cursor', cursor)
    const payload = await apiGet<NotificationItem[]>(`/api/v1/notifications?${query.toString()}`, token)
    if (!cursor && typeof payload.meta?.unreadCount === 'number') {
      return payload.meta.unreadCount
    }
    unreadCount += payload.data.filter(item => !item.readAt).length
    cursor = payload.meta?.nextCursor || null
  } while (cursor)

  return unreadCount
}

async function fetchUnreadCount (token: string) {
  try {
    const payload = await apiGet<{ count: number }>('/api/v1/notifications/unread-count', token)
    if (typeof payload.data?.count === 'number') return payload.data.count
  } catch {
    // Older API deploys do not have the dedicated count route yet.
  }

  return countFromNotificationList(token)
}

const useNotificationStore = create<NotificationStore>((set, get) => ({
  unreadCount: 0,

  refresh: async (token) => {
    const unreadCount = await fetchUnreadCount(token)
    set({ unreadCount })
    await setAppBadge(unreadCount)
  },

  start: async (token) => {
    await get().refresh(token)
    const socket = getSocket()
    if (!socket) return

    const sync = () => {
      get().refresh(token).catch(() => {})
    }

    socket.off('notification:new', sync)
    socket.off('notification:read', sync)
    socket.on('notification:new', sync)
    socket.on('notification:read', sync)
  },

  stop: () => {
    const socket = getSocket()
    socket?.off('notification:new')
    socket?.off('notification:read')
  },

  reset: () => {
    get().stop()
    set({ unreadCount: 0 })
    setAppBadge(0)
  }
}))

export default useNotificationStore
