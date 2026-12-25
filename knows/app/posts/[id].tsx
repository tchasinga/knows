import { useCallback, useState } from 'react'
import { FlatList, Text, View } from 'react-native'
import { useFocusEffect, useLocalSearchParams } from 'expo-router'
import PostCard from '../../components/PostCard'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import useAuthStore from '../../store/authStore'
import { apiGet, apiSend } from '../../lib/api/social'
import { useToast } from '../../components/ui/Toast'

export default function PostScreen () {
  const { id } = useLocalSearchParams()
  const token = useAuthStore(state => state.token)
  const show = useToast(state => state.show)
  const [post, setPost] = useState<any>(null)
  const [comments, setComments] = useState<any[]>([])
  const [body, setBody] = useState('')

  const load = useCallback(async () => {
    if (!token || !id) return
    const [postPayload, commentPayload] = await Promise.all([
      apiGet(`/api/v1/posts/${id}`, token),
      apiGet(`/api/v1/posts/${id}/comments`, token)
    ])
    setPost(postPayload.data)
    setComments(commentPayload.data)
  }, [id, token])

  useFocusEffect(useCallback(() => {
    load().catch(error => show(error.message))
  }, [load, show]))

  return (
    <View className='flex-1 bg-paper'>
      <FlatList
        data={comments}
        keyExtractor={item => item.id}
        ListHeaderComponent={post ? (
          <PostCard
            post={post}
            onLike={async () => {
              const updated = await apiSend(`/api/v1/posts/${post.id}/likes`, token, post.liked ? 'DELETE' : 'POST')
              setPost(updated)
            }}
            onSave={async () => {
              await apiSend(`/api/v1/posts/${post.id}/save`, token, post.saved ? 'DELETE' : 'POST')
              setPost({ ...post, saved: !post.saved })
            }}
          />
        ) : undefined}
        renderItem={({ item }) => (
          <View className='border-b border-line px-4 py-3'>
            <Text className='font-semibold text-ink'>{item.author.name}</Text>
            <Text className='mt-1 text-ink'>{item.body}</Text>
            <Text
              className='mt-2 text-sm font-semibold text-ink'
              onPress={async () => {
                await apiSend(`/api/v1/comments/${item.id}/likes`, token, item.liked ? 'DELETE' : 'POST')
                load()
              }}
            >
              {item.liked ? 'Unlike' : 'Like'} · {item.likeCount}
            </Text>
            {item.replies?.map((reply: any) => (
              <View key={reply.id} className='mt-3 pl-4'>
                <Text className='font-semibold text-ink'>{reply.author.name}</Text>
                <Text className='text-ink'>{reply.body}</Text>
              </View>
            ))}
          </View>
        )}
      />
      <View className='border-t border-line p-4'>
        <Input label='Comment' value={body} onChangeText={setBody} autoCapitalize='sentences' />
        <Button label='Reply' onPress={async () => {
          try {
            const next = await apiSend(`/api/v1/posts/${id}/comments`, token, 'POST', { body })
            setComments(next)
            setBody('')
            } catch (error) { show(error instanceof Error ? error.message : 'Comment failed') }
        }} />
      </View>
    </View>
  )
}
