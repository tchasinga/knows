import { useCallback, useState } from 'react'
import { FlatList, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import Header from '../../components/ui/Header'
import ListItem from '../../components/ui/ListItem'
import EmptyState from '../../components/ui/EmptyState'
import useAuthStore from '../../store/authStore'
import { apiGet } from '../../lib/api/social'
import { useToast } from '../../components/ui/Toast'

export default function Messages () {
  const token = useAuthStore(state => state.token)
  const router = useRouter()
  const show = useToast(state => state.show)
  const [items, setItems] = useState([])

  useFocusEffect(useCallback(() => {
    if (!token) return
    apiGet('/api/v1/conversations', token)
      .then(payload => setItems(payload.data))
      .catch(error => show(error.message))
  }, [token, show]))

  return (
    <View className='flex-1 bg-paper'>
      <Header title='Messages' />
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingBottom: 96 }}
        ListEmptyComponent={<EmptyState title='No conversations' body='Connect with someone, then start a chat from their profile.' />}
        renderItem={({ item }) => (
          <ListItem
            title={item.user.name}
            subtitle={item.lastMessage?.body || 'No messages yet'}
            image={item.user.profilepic}
            onPress={() => router.push(`/messages/${item.id}`)}
          />
        )}
      />
    </View>
  )
}
