import { useCallback, useState } from 'react'
import { FlatList, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import Header from '../../components/ui/Header'
import ListItem from '../../components/ui/ListItem'
import EmptyState from '../../components/ui/EmptyState'
import Button from '../../components/ui/Button'
import useAuthStore from '../../store/authStore'
import { apiGet, apiSend } from '../../lib/api/social'
import { useToast } from '../../components/ui/Toast'

function hrefFor (item) {
  if (item.entityType === 'post') return `/posts/${item.entityId}`
  if (item.entityType === 'conversation') return `/messages/${item.entityId}`
  if (item.entityType === 'user') return `/profile/${item.entityId}`
  if (item.actor?._id) return `/profile/${item.actor._id}`
  return '/notifications'
}

export default function Notifications () {
  const token = useAuthStore(state => state.token)
  const router = useRouter()
  const show = useToast(state => state.show)
  const [items, setItems] = useState([])

  const load = useCallback(async () => {
    if (!token) return
    const payload = await apiGet('/api/v1/notifications', token)
    setItems(payload.data)
  }, [token])

  useFocusEffect(useCallback(() => {
    load().catch(error => show(error.message))
  }, [load, show]))

  return (
    <View className='flex-1 bg-paper'>
      <Header title='Notifications' />
      <View className='px-4 py-3'>
        <Button label='Mark all read' variant='secondary' onPress={async () => {
          try {
            await apiSend('/api/v1/notifications/read', token, 'POST', { all: true })
            load()
          } catch (error) { show(error.message) }
        }} />
      </View>
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingBottom: 96 }}
        ListEmptyComponent={<EmptyState title='No notifications' body='Likes, comments, connections, and messages will show up here.' />}
        renderItem={({ item }) => (
          <ListItem
            title={item.actor?.name || 'Knows'}
            subtitle={`${item.type.replace('_', ' ')}${item.readAt ? '' : ' · unread'}`}
            image={item.actor?.profilepic}
            onPress={() => router.push(hrefFor(item))}
          />
        )}
      />
    </View>
  )
}
