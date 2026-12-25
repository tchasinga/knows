import { useCallback, useEffect, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, Text, View } from 'react-native'
import { useFocusEffect, useLocalSearchParams } from 'expo-router'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import useAuthStore from '../../store/authStore'
import { apiGet, apiSend } from '../../lib/api/social'
import { getSocket } from '../../lib/socket'
import { useToast } from '../../components/ui/Toast'

export default function ConversationScreen () {
  const { id } = useLocalSearchParams()
  const token = useAuthStore(state => state.token)
  const user = useAuthStore(state => state.user)
  const show = useToast(state => state.show)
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
    <KeyboardAvoidingView className='flex-1 bg-paper' behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FlatList
        data={messages}
        keyExtractor={item => item.id}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <View className={`mb-3 max-w-[80%] px-3 py-2 ${item.senderId === user?._id ? 'self-end bg-ink' : 'self-start border border-line'}`}>
            <Text className={item.senderId === user?._id ? 'text-paper' : 'text-ink'}>{item.body}</Text>
          </View>
        )}
      />
      {typing ? <Text className='px-4 text-sm text-muted'>Typing…</Text> : null}
      <View className='border-t border-line p-4'>
        <Input
          label='Message'
          value={body}
          onChangeText={value => {
            setBody(value)
            getSocket()?.emit(value ? 'typing:start' : 'typing:stop', { conversationId: id })
          }}
          autoCapitalize='sentences'
        />
        <Button label='Send' onPress={send} />
      </View>
    </KeyboardAvoidingView>
  )
}
