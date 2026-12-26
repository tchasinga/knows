import { useCallback, useState } from 'react'
import { FlatList, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { MessageCircle } from 'lucide-react-native'
import Header from '../../components/ui/Header'
import ListItem from '../../components/ui/ListItem'
import EmptyState from '../../components/ui/EmptyState'
import { ListSkeleton } from '../../components/ui/Skeleton'
import useAuthStore from '../../store/authStore'
import { apiGet } from '../../lib/api/social'
import { useToast } from '../../components/ui/Toast'
import { palette } from '../../lib/theme'
import { ContentColumn } from '../../lib/layout'

export default function Messages () {
  const token = useAuthStore(state => state.token)
  const router = useRouter()
  const show = useToast(state => state.show)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useFocusEffect(useCallback(() => {
    if (!token) return
    setLoading(true)
    apiGet('/api/v1/conversations', token)
      .then(payload => setItems(payload.data))
      .catch(error => show(error.message))
      .finally(() => setLoading(false))
  }, [token, show]))

  return (
    <View className='flex-1 bg-canvas'>
      <ContentColumn maxWidth={760}>
      <Header title='Messages' />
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
              title='No conversations'
              body='Connect with someone, then start a chat from their profile.'
              icon={<MessageCircle size={26} color={palette.accent} />}
            />
          )}
          renderItem={({ item }) => (
            <ListItem
              title={item.user.name}
              subtitle={item.lastMessage?.body || 'No messages yet'}
              image={item.user.profilepic}
              onPress={() => router.push(`/messages/${item.id}`)}
            />
          )}
        />
      )}
      </ContentColumn>
    </View>
  )
}
