import { useCallback, useEffect, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native'
import { useFocusEffect, useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Send } from 'lucide-react-native'
import Input from '../../components/ui/Input'
import ScreenHeader from '../../components/ui/ScreenHeader'
import useAuthStore from '../../store/authStore'
import { apiGet, apiSend } from '../../lib/api/social'
import { getSocket } from '../../lib/socket'
import { useToast } from '../../components/ui/Toast'
import { palette } from '../../lib/theme'

export default function ConversationScreen () {
  const { id } = useLocalSearchParams()
  const token = useAuthStore(state => state.token)
  const user = useAuthStore(state => state.user)
  const show = useToast(state => state.show)
  const insets = useSafeAreaInsets()
  const [messages, setMessages] = useState<any[]>([])
  const [body, setBody] = useState('')
  const [typing, setTyping] = useState(false)

  const load = useCallback(async () => {
    if (!token || !id) return
    const payload = await apiGet(`/api/v1/conversations/${id}/messages`, token)
    setMessages(payload.data)
    await apiSend(`/api/v1/conversations/${id}/read`, token, 'POST')
  }, [id, token])

  useFocusEffect(useCallback(() => {
    load().catch(error => show(error.message))
  }, [load, show]))

  useEffect(() => {
    const socket = getSocket()
    if (!socket || !id) return
    socket.emit('conversation:join', { conversationId: id })
    const onMessage = (message: any) => {
      if (message.conversationId === id) {
        setMessages(current => current.some(item => item.id === message.id) ? current : [...current, message])
      }
    }
    const onTyping = (payload: any) => {
      if (payload.conversationId === id && payload.userId !== user?._id) setTyping(payload.isTyping)
    }
    socket.on('message:new', onMessage)
    socket.on('typing:update', onTyping)
    return () => {
      socket.emit('conversation:leave', { conversationId: id })
      socket.off('message:new', onMessage)
      socket.off('typing:update', onTyping)
    }
  }, [id, user?._id])

  const send = async () => {
    const clientId = `${Date.now()}-${Math.random().toString(16).slice(2)}`
    const socket = getSocket()
    try {
      if (socket?.connected) {
        socket.emit('message:send', { conversationId: id, clientId, body })
      } else {
        const message = await apiSend(`/api/v1/conversations/${id}/messages`, token, 'POST', { clientId, body })
        setMessages(current => [...current, message])
      }
      setBody('')
    } catch (error) {
      show(error instanceof Error ? error.message : 'Send failed')
    }
  }

  return (
    <KeyboardAvoidingView
      className='flex-1 bg-canvas'
      behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
    >
      <ScreenHeader title='Chat' />
      <FlatList
        data={messages}
        keyExtractor={item => item.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 12, flexGrow: 1 }}
        renderItem={({ item }) => {
          const mine = item.senderId === user?._id
          return (
            <View className={`mb-3 max-w-[80%] rounded-[20px] px-4 py-3 ${mine ? 'self-end bg-ink' : 'self-start bg-surface'}`}>
              <Text className={`text-base leading-6 ${mine ? 'text-white' : 'text-ink'}`}>{item.body}</Text>
            </View>
          )
        }}
      />
      {typing ? <Text className='px-5 pb-2 text-sm text-muted'>Typing…</Text> : null}
      <View
        className='border-t border-line bg-surface px-3 pt-3'
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      >
        <View className='flex-row items-center'>
          <View className='mr-2 flex-1'>
            <Input
              label='Message'
              hideLabel
              flush
              placeholder='Write a message'
              value={body}
              onChangeText={value => {
                setBody(value)
                getSocket()?.emit(value ? 'typing:start' : 'typing:stop', { conversationId: id })
              }}
              autoCapitalize='sentences'
              returnKeyType='send'
              onSubmitEditing={send}
            />
          </View>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Send'
            onPress={send}
            className='h-12 w-12 items-center justify-center rounded-full bg-ink'
          >
            <Send size={18} color={palette.white} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}
