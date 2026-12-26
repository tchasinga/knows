import { useCallback, useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { Users } from 'lucide-react-native'
import Header from '../../components/ui/Header'
import ListItem from '../../components/ui/ListItem'
import EmptyState from '../../components/ui/EmptyState'
import Button from '../../components/ui/Button'
import { ListSkeleton } from '../../components/ui/Skeleton'
import useAuthStore from '../../store/authStore'
import { apiGet, apiSend } from '../../lib/api/social'
import { useToast } from '../../components/ui/Toast'
import { palette } from '../../lib/theme'
import { ContentColumn } from '../../lib/layout'

const TABS = [
  { id: 'suggestions', label: 'Suggestions' },
  { id: 'incoming', label: 'Incoming' },
  { id: 'outgoing', label: 'Outgoing' },
  { id: 'connected', label: 'Connected' }
]

function pathFor (tab) {
  switch (tab) {
    case 'suggestions':
      return '/api/v1/suggestions'
    case 'incoming':
      return '/api/v1/connections/requests/incoming'
    case 'outgoing':
      return '/api/v1/connections/requests/outgoing'
    case 'connected':
      return '/api/v1/connections'
    default:
      return '/api/v1/suggestions'
  }
}

export default function Network () {
  const token = useAuthStore(state => state.token)
  const router = useRouter()
  const show = useToast(state => state.show)
  const [tab, setTab] = useState('suggestions')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!token) return
    const payload = await apiGet(pathFor(tab), token)
    setItems(payload.data)
  }, [tab, token])

  useFocusEffect(useCallback(() => {
    setItems([])
    setLoading(true)
    load().catch(error => show(error.message)).finally(() => setLoading(false))
  }, [load, show]))

  return (
    <View className='flex-1 bg-canvas'>
      <ContentColumn maxWidth={760}>
      <Header title='Network' />
      <View className='mx-4 mb-3 mt-1 flex-row rounded-full bg-fill p-1'>
        {TABS.map(item => {
          const selected = tab === item.id
          return (
            <Pressable
              key={item.id}
              onPress={() => {
                setItems([])
                setTab(item.id)
              }}
              accessibilityRole='tab'
              accessibilityState={{ selected }}
              className={`min-h-[44px] flex-1 items-center justify-center rounded-full px-1 ${selected ? 'bg-ink' : ''}`}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                className={`text-[12px] font-semibold ${selected ? 'text-white' : 'text-ink'}`}
              >
                {item.label}
              </Text>
            </Pressable>
          )
        })}
      </View>
      {loading ? (
        <ListSkeleton />
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => item.id || item._id}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 112, paddingTop: 4 }}
          ListEmptyComponent={(
            <EmptyState
              title='Nothing here yet'
              body='Search for people or wait for suggestions after onboarding.'
              icon={<Users size={26} color={palette.accent} />}
            />
          )}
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
                    <Button size='sm' fullWidth={false} label='Connect' onPress={async () => {
                      try {
                        await apiSend('/api/v1/connections/requests', token, 'POST', { recipientId: person._id })
                        show('Request sent')
                      } catch (error) { show(error.message) }
                    }} />
                  ) : tab === 'incoming' ? (
                    <Button size='sm' fullWidth={false} label='Accept' onPress={async () => {
                      try {
                        await apiSend(`/api/v1/connections/requests/${item.id}/accept`, token, 'POST')
                        load()
                      } catch (error) { show(error.message) }
                    }} />
                  ) : tab === 'outgoing' ? (
                    <Button size='sm' fullWidth={false} label='Withdraw' variant='secondary' onPress={async () => {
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
      )}
      </ContentColumn>
    </View>
  )
}
