import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import { Search } from 'lucide-react-native'
import Button from '../components/ui/Button'
import Chip from '../components/ui/Chip'
import ListItem from '../components/ui/ListItem'
import PostCard from '../components/PostCard'
import ScreenHeader from '../components/ui/ScreenHeader'
import SearchField from '../components/ui/SearchField'
import EmptyState from '../components/ui/EmptyState'
import useAuthStore from '../store/authStore'
import { apiGet, apiSend } from '../lib/api/social'
import { useToast } from '../components/ui/Toast'
import { palette } from '../lib/theme'
import { ContentColumn, useAppLayout } from '../lib/layout'

const FILTERS = ['all', 'people', 'posts'] as const
type SearchType = typeof FILTERS[number]

function filterLabel (type: SearchType) {
  switch (type) {
    case 'all':
      return 'All'
    case 'people':
      return 'People'
    case 'posts':
      return 'Posts'
    default: {
      const exhaustive: never = type
      return exhaustive
    }
  }
}

export default function SearchScreen () {
  const token = useAuthStore(state => state.token)
  const router = useRouter()
  const show = useToast(state => state.show)
  const [q, setQ] = useState('')
  const [type, setType] = useState<SearchType>('all')
  const [people, setPeople] = useState<any[]>([])
  const [posts, setPosts] = useState<any[]>([])
  const [searched, setSearched] = useState(false)
  const [loading, setLoading] = useState(false)

  const run = async () => {
    setLoading(true)
    try {
      const payload = await apiGet<{ people: any[], posts: any[] }>(`/api/v1/search?q=${encodeURIComponent(q)}&type=${type}`, token)
      setPeople(payload.data.people)
      setPosts(payload.data.posts)
      setSearched(true)
    } catch (error) {
      show(error instanceof Error ? error.message : 'Search failed')
    } finally {
      setLoading(false)
    }
  }

  const empty = searched && people.length === 0 && posts.length === 0
  const imagePosts = posts.filter(post => post.images?.[0])
  const textPosts = posts.filter(post => !post.images?.[0])
  const { gridColumns } = useAppLayout()
  const tileWidth = `${100 / gridColumns}%` as const

  const onLike = async (post: any) => {
    const previous = posts
    setPosts(current => current.map(item => item.id === post.id ? { ...item, liked: !item.liked, likeCount: item.liked ? item.likeCount - 1 : item.likeCount + 1 } : item))
    try {
      const updated = await apiSend(`/api/v1/posts/${post.id}/likes`, token, post.liked ? 'DELETE' : 'POST')
      setPosts(current => current.map(item => item.id === post.id ? updated : item))
    } catch (error) {
      setPosts(previous)
      show(error instanceof Error ? error.message : 'Could not update like')
    }
  }

  const onSave = async (post: any) => {
    try {
      await apiSend(`/api/v1/posts/${post.id}/save`, token, post.saved ? 'DELETE' : 'POST')
      setPosts(current => current.map(item => item.id === post.id ? { ...item, saved: !item.saved } : item))
    } catch (error) {
      show(error instanceof Error ? error.message : 'Could not save post')
    }
  }

  return (
    <View className='flex-1 bg-canvas'>
      <ContentColumn maxWidth={840}>
      <ScreenHeader title='Search' />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        keyboardShouldPersistTaps='handled'
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
      >
        <View className='px-4 pb-3'>
          <SearchField value={q} onChangeText={setQ} onSubmit={run} placeholder='Search people and posts' />
        </View>
        <View className='mb-3 flex-row px-4'>
          {FILTERS.map(item => (
            <Chip key={item} label={filterLabel(item)} selected={type === item} onPress={() => setType(item)} />
          ))}
        </View>
        <View className='mb-4 px-4'>
          <Button label='Search' onPress={run} loading={loading} />
        </View>
        {people.length > 0 ? (
          <Text className='mb-2 px-5 text-sm font-semibold uppercase tracking-wide text-muted'>People</Text>
        ) : null}
        {people.map(person => (
          <ListItem key={person._id} title={person.name} subtitle={person.headline || person.username} image={person.profilepic} onPress={() => router.push(`/profile/${person._id}`)} />
        ))}
        {posts.length > 0 ? (
          <Text className='mb-2 mt-3 px-5 text-sm font-semibold uppercase tracking-wide text-muted'>Posts</Text>
        ) : null}
        {textPosts.map(post => (
          <PostCard key={post.id} post={post} onLike={onLike} onSave={onSave} />
        ))}
        {imagePosts.length > 0 ? (
          <View className='flex-row flex-wrap px-2'>
            {imagePosts.map(post => (
              <Pressable
                key={post.id}
                accessibilityRole='button'
                accessibilityLabel={post.body || 'Open image post'}
                onPress={() => router.push(`/posts/${post.id}`)}
                className='mb-3 overflow-hidden rounded-[18px] bg-surface'
                style={{ width: tileWidth, paddingHorizontal: 6 }}
              >
                <Image
                  source={{ uri: post.images[0].url }}
                  style={{ width: '100%', height: 156 }}
                  contentFit='cover'
                />
                {post.body ? (
                  <Text className='px-3 py-2 text-sm leading-5 text-ink' numberOfLines={2}>{post.body}</Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        ) : null}
        {!searched ? (
          <EmptyState
            title='Find people and posts'
            body='Search by name, username, or a phrase from a post.'
            icon={<Search size={26} color={palette.accent} />}
          />
        ) : null}
        {empty ? (
          <EmptyState title='No results' body='Try a different name or a shorter phrase.' />
        ) : null}
      </ScrollView>
      </ContentColumn>
    </View>
  )
}
