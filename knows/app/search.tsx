import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import Input from '../components/ui/Input'
import Button from '../components/ui/Button'
import Chip from '../components/ui/Chip'
import ListItem from '../components/ui/ListItem'
import Sheet from '../components/ui/Sheet'
import PostCard from '../components/PostCard'
import useAuthStore from '../store/authStore'
import { apiGet } from '../lib/api/social'
import { useToast } from '../components/ui/Toast'

export default function SearchScreen () {
  const token = useAuthStore(state => state.token)
  const router = useRouter()
  const show = useToast(state => state.show)
  const [q, setQ] = useState('')
  const [type, setType] = useState('all')
  const [sheet, setSheet] = useState(false)
  const [people, setPeople] = useState<any[]>([])
  const [posts, setPosts] = useState<any[]>([])

  const run = async () => {
    try {
      const payload = await apiGet<{ people: any[], posts: any[] }>(`/api/v1/search?q=${encodeURIComponent(q)}&type=${type}`, token)
      setPeople(payload.data.people)
      setPosts(payload.data.posts)
    } catch (error) {
      show(error instanceof Error ? error.message : 'Search failed')
    }
  }

  return (
    <ScrollView className='flex-1 bg-paper' contentContainerStyle={{ padding: 16 }}>
      <Text className='mb-4 text-3xl font-bold text-ink'>Search</Text>
      <Input label='Query' value={q} onChangeText={setQ} autoCapitalize='none' />
      <Button label='Filters' variant='secondary' onPress={() => setSheet(true)} />
      <View className='h-3' />
      <Button label='Search' onPress={run} />
      {people.map(person => (
        <ListItem key={person._id} title={person.name} subtitle={person.headline || person.username} image={person.profilepic} onPress={() => router.push(`/profile/${person._id}`)} />
      ))}
      {posts.map(post => (
        <PostCard key={post.id} post={post} onLike={() => {}} onSave={() => {}} />
      ))}
      <Sheet visible={sheet} title='Filters' onClose={() => setSheet(false)}>
        <View className='flex-row flex-wrap'>
          {['all', 'people', 'posts'].map(item => (
            <Chip key={item} label={item} selected={type === item} onPress={() => setType(item)} />
          ))}
        </View>
        <Button label='Apply' onPress={() => setSheet(false)} />
      </Sheet>
    </ScrollView>
  )
}
