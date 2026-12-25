import { useCallback, useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import Header from '../../components/ui/Header'
import ListItem from '../../components/ui/ListItem'
import EmptyState from '../../components/ui/EmptyState'
import Button from '../../components/ui/Button'
import useAuthStore from '../../store/authStore'
import { apiGet, apiSend } from '../../lib/api/social'
import { useToast } from '../../components/ui/Toast'

export default function Network () {
  const token = useAuthStore(state => state.token)
  const router = useRouter()
  const show = useToast(state => state.show)
  const [tab, setTab] = useState('suggestions')
  const [items, setItems] = useState([])

  const load = useCallback(async () => {
    if (!token) return
    const path = tab === 'suggestions'
      ? '/api/v1/suggestions'
      : tab === 'incoming'
        ? '/api/v1/connections/requests/incoming'
        : tab === 'outgoing'
          ? '/api/v1/connections/requests/outgoing'
          : '/api/v1/connections'
    const payload = await apiGet(path, token)
    setItems(payload.data)
  }, [tab, token])

  useFocusEffect(useCallback(() => {
    load().catch(error => show(error.message))
  }, [load, show]))

  return (
    <View className='flex-1 bg-paper'>
      <Header title='Network' />
      <View className='flex-row border-b border-line'>
        {['suggestions', 'incoming', 'outgoing', 'connected'].map(item => (
          <Pressable key={item} onPress={() => setTab(item)} className='min-h-[44px] flex-1 items-center justify-center'>
            <Text className={`text-xs font-semibold ${tab === item ? 'text-ink' : 'text-muted'}`}>{item}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={items}
        keyExtractor={item => item.id || item._id}
        contentContainerStyle={{ paddingBottom: 96 }}
        ListEmptyComponent={<EmptyState title='Nothing here yet' body='Search for people or wait for suggestions after onboarding.' />}
        renderItem={({ item }) => {
          const person = item.user || item
          return (
            <ListItem
              title={person.name}
              subtitle={person.headline || person.username || `${item.mutuals || 0} mutuals`}
              image={person.profilepic}
              onPress={() => router.push(`/profile/${person._id}`)}
              right={
                tab === 'suggestions' ? (
                  <Button label='Connect' onPress={async () => {
                    try {
                      await apiSend('/api/v1/connections/requests', token, 'POST', { recipientId: person._id })
                      show('Request sent')
                    } catch (error) { show(error.message) }
                  }} />
                ) : tab === 'incoming' ? (
                  <Button label='Accept' onPress={async () => {
                    try {
                      await apiSend(`/api/v1/connections/requests/${item.id}/accept`, token, 'POST')
                      load()
                    } catch (error) { show(error.message) }
                  }} />
                ) : tab === 'outgoing' ? (
                  <Button label='Withdraw' variant='secondary' onPress={async () => {
                    try {
                      await apiSend(`/api/v1/connections/requests/${item.id}/withdraw`, token, 'POST')
                      load()
                    } catch (error) { show(error.message) }
                  }} />
                ) : null
              }
            />
          )
        }}
      />
    </View>
  )
}
