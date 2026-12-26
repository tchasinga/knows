import { useCallback, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native'
import { useFocusEffect, useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import PostCard from '../../components/PostCard'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import ScreenHeader from '../../components/ui/ScreenHeader'
import { FeedSkeleton } from '../../components/ui/Skeleton'
import useAuthStore from '../../store/authStore'
import { apiGet, apiSend } from '../../lib/api/social'
import { useToast } from '../../components/ui/Toast'
import { ContentColumn } from '../../lib/layout'

export default function PostScreen () {
  const { id } = useLocalSearchParams()
  const token = useAuthStore(state => state.token)
  const show = useToast(state => state.show)
  const insets = useSafeAreaInsets()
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
    <KeyboardAvoidingView
      className='flex-1 bg-canvas'
      behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
    >
      <ContentColumn maxWidth={680}>
      <ScreenHeader title='Post' />
      {!post ? (
        <FeedSkeleton />
      ) : (
        <FlatList
          data={comments}
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 16 }}
          ListHeaderComponent={(
            <View>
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
              <Text className='mb-2 px-5 text-sm font-semibold uppercase tracking-wide text-muted'>Comments</Text>
            </View>
          )}
          ListEmptyComponent={(
            <Text className='px-5 pb-4 text-base text-muted'>No comments yet. Start the conversation.</Text>
          )}
          renderItem={({ item }) => (
            <View className='mx-4 mb-2 rounded-[20px] bg-surface px-4 py-3'>
              <Text className='font-semibold text-ink'>{item.author.name}</Text>
              <Text className='mt-1 leading-6 text-ink'>{item.body}</Text>
              <Pressable
                accessibilityRole='button'
                className='mt-2 min-h-[44px] justify-center'
                onPress={async () => {
                  await apiSend(`/api/v1/comments/${item.id}/likes`, token, item.liked ? 'DELETE' : 'POST')
                  load()
                }}
              >
                <Text className='text-sm font-semibold text-accent'>
                  {item.liked ? 'Unlike' : 'Like'} · {item.likeCount}
                </Text>
              </Pressable>
              {item.replies?.map((reply: any) => (
                <View key={reply.id} className='mt-3 rounded-2xl bg-canvas px-3 py-3'>
                  <Text className='font-semibold text-ink'>{reply.author.name}</Text>
                  <Text className='mt-1 text-ink'>{reply.body}</Text>
                </View>
              ))}
            </View>
          )}
        />
      )}
      <View
        className='border-t border-line bg-surface pt-3'
        style={{
          paddingBottom: Math.max(insets.bottom, 12),
          paddingLeft: 16,
          paddingRight: 16
        }}
      >
        <Input label='Comment' hideLabel flush value={body} onChangeText={setBody} placeholder='Write a comment' autoCapitalize='sentences' />
        <View className='h-3' />
        <Button label='Reply' onPress={async () => {
          try {
            const next = await apiSend(`/api/v1/posts/${id}/comments`, token, 'POST', { body })
            setComments(next)
            setBody('')
            load()
          } catch (error) { show(error instanceof Error ? error.message : 'Comment failed') }
        }} />
      </View>
      </ContentColumn>
    </KeyboardAvoidingView>
  )
}
