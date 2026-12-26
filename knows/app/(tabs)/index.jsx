import { useCallback, useState } from 'react'
import { FlatList, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { Users } from 'lucide-react-native'
import Header from '../../components/ui/Header'
import PostCard from '../../components/PostCard'
import EmptyState from '../../components/ui/EmptyState'
import SearchField from '../../components/ui/SearchField'
import { FeedSkeleton } from '../../components/ui/Skeleton'
import useAuthStore from '../../store/authStore'
import { apiGet, apiSend } from '../../lib/api/social'
import { useToast } from '../../components/ui/Toast'
import { palette } from '../../lib/theme'
import { ContentColumn } from '../../lib/layout'

export default function Home () {
  const token = useAuthStore(state => state.token)
  const router = useRouter()
  const show = useToast(state => state.show)
  const [posts, setPosts] = useState([])
  const [cursor, setCursor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async (nextCursor = null, replace = false) => {
    if (!token) return
    const query = nextCursor ? `?cursor=${encodeURIComponent(nextCursor)}` : ''
    const payload = await apiGet(`/api/v1/feed${query}`, token)
    setPosts(current => replace ? payload.data : [...current, ...payload.data.filter(item => !current.some(post => post.id === item.id))])
    setCursor(payload.meta?.nextCursor || null)
  }, [token])

  useFocusEffect(useCallback(() => {
    setLoading(true)
    load(null, true).catch(error => show(error.message)).finally(() => setLoading(false))
  }, [load, show]))

  const onLike = async (post) => {
    const previous = posts
    setPosts(current => current.map(item => item.id === post.id ? { ...item, liked: !item.liked, likeCount: item.liked ? item.likeCount - 1 : item.likeCount + 1 } : item))
    try {
      const updated = await apiSend(`/api/v1/posts/${post.id}/likes`, token, post.liked ? 'DELETE' : 'POST')
      setPosts(current => current.map(item => item.id === post.id ? updated : item))
    } catch (error) {
      setPosts(previous)
      show(error.message)
    }
  }

  const onSave = async (post) => {
    try {
      await apiSend(`/api/v1/posts/${post.id}/save`, token, post.saved ? 'DELETE' : 'POST')
      setPosts(current => current.map(item => item.id === post.id ? { ...item, saved: !item.saved } : item))
    } catch (error) {
      show(error.message)
    }
  }

  return (
    <View className='flex-1 bg-canvas'>
      <ContentColumn maxWidth={680}>
      <Header title='Home' showSearch={false} />
      <View className='px-4 pb-3 pt-1'>
        <SearchField editable={false} onPress={() => router.push('/search')} />
      </View>
      {loading ? (
        <FeedSkeleton />
      ) : (
        <FlatList
          data={posts}
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => <PostCard post={item} onLike={onLike} onSave={onSave} />}
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true)
            try { await load(null, true) } catch (error) { show(error.message) }
            setRefreshing(false)
          }}
          onEndReached={() => { if (cursor) load(cursor).catch(error => show(error.message)) }}
          contentContainerStyle={{ paddingBottom: 112, paddingTop: 4 }}
          ListEmptyComponent={(
            <EmptyState
              title='No posts yet'
              body='Connect with people and share the first post.'
              actionLabel='Find people'
              onAction={() => router.push('/network')}
              icon={<Users size={26} color={palette.accent} />}
            />
          )}
        />
      )}
      </ContentColumn>
    </View>
  )
}
