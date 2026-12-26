import { useCallback, useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { Bell } from 'lucide-react-native'
import Header from '../../components/ui/Header'
import ListItem from '../../components/ui/ListItem'
import EmptyState from '../../components/ui/EmptyState'
import { ListSkeleton } from '../../components/ui/Skeleton'
import useAuthStore from '../../store/authStore'
import useNotificationStore from '../../store/notificationStore'
import { apiGet, apiSend } from '../../lib/api/social'
import { useToast } from '../../components/ui/Toast'
import { palette } from '../../lib/theme'
import { ContentColumn } from '../../lib/layout'

function hrefFor (item) {
  if (item.entityType === 'post') return `/posts/${item.entityId}`
  if (item.entityType === 'conversation') return `/messages/${item.entityId}`
  if (item.entityType === 'user') return `/profile/${item.entityId}`
  if (item.actor?._id) return `/profile/${item.actor._id}`
  return '/notifications'
}

function labelFor (type) {
  return type.replaceAll('_', ' ')
}

export default function Notifications () {
  const token = useAuthStore(state => state.token)
  const refreshUnread = useNotificationStore(state => state.refresh)
  const router = useRouter()
  const show = useToast(state => state.show)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!token) return
    const payload = await apiGet('/api/v1/notifications', token)
    setItems(payload.data)
    await refreshUnread(token)
  }, [token, refreshUnread])

  useFocusEffect(useCallback(() => {
    setLoading(true)
    load().catch(error => show(error.message)).finally(() => setLoading(false))
  }, [load, show]))

  return (
    <View className='flex-1 bg-canvas'>
      <ContentColumn maxWidth={760}>
      <Header
        title='Notifications'
        showSearch={false}
        right={(
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Mark all read'
            onPress={async () => {
              try {
                await apiSend('/api/v1/notifications/read', token, 'POST', { all: true })
                await load()
              } catch (error) { show(error.message) }
            }}
            className='mr-1 min-h-[44px] justify-center px-2'
          >
            <Text className='text-sm font-semibold text-accent'>Mark read</Text>
          </Pressable>
        )}
      />
      {loading ? (
        <ListSkeleton />
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 112, paddingTop: 8 }}
          ListEmptyComponent={(
            <EmptyState
              title='No notifications'
              body='Likes, comments, connections, and messages will show up here.'
              icon={<Bell size={26} color={palette.accent} />}
            />
          )}
          renderItem={({ item }) => (
            <ListItem
              title={item.actor?.name || 'Knows'}
              subtitle={labelFor(item.type)}
              image={item.actor?.profilepic}
              unread={!item.readAt}
              onPress={async () => {
                if (!item.readAt && token) {
                  try {
                    await apiSend('/api/v1/notifications/read', token, 'POST', { ids: [item.id] })
                    setItems(current => current.map(row => row.id === item.id ? { ...row, readAt: new Date().toISOString() } : row))
                    await refreshUnread(token)
                  } catch (error) { show(error.message) }
                }
                router.push(hrefFor(item))
              }}
            />
          )}
        />
      )}
      </ContentColumn>
    </View>
  )
}
