import { useCallback, useEffect, useRef, useState } from 'react'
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
import { ContentColumn } from '../../lib/layout'

function paramId (value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function sameConversation (payload: { conversationId?: string } | null | undefined, conversationId?: string) {
  return Boolean(conversationId) && String(payload?.conversationId) === String(conversationId)
}

function upsertMessage (current: any[], message: any) {
  if (!message) return current
  const index = current.findIndex(item =>
    (message.id && item.id === message.id) ||
    (message.clientId && item.clientId && item.clientId === message.clientId)
  )
  if (index === -1) return [...current, message]
  const next = current.slice()
  next[index] = { ...current[index], ...message }
  return next
}

export default function ConversationScreen () {
  const { id } = useLocalSearchParams<{ id: string | string[] }>()
  const conversationId = paramId(id)
  const token = useAuthStore(state => state.token)
  const user = useAuthStore(state => state.user)
  const show = useToast(state => state.show)
  const insets = useSafeAreaInsets()
  const listRef = useRef<FlatList>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [body, setBody] = useState('')
  const [typing, setTyping] = useState(false)

  const load = useCallback(async () => {
    if (!token || !conversationId) return
    const payload = await apiGet(`/api/v1/conversations/${conversationId}/messages`, token)
    setMessages(payload.data)
    await apiSend(`/api/v1/conversations/${conversationId}/read`, token, 'POST')
  }, [conversationId, token])

  useFocusEffect(useCallback(() => {
    load().catch(error => show(error.message))
  }, [load, show]))

  useEffect(() => {
    if (!conversationId) return

    let timer: ReturnType<typeof setInterval> | null = null
    let bound = getSocket()

    const onMessage = (message: any) => {
      if (sameConversation(message, conversationId)) {
        setMessages(current => upsertMessage(current, message))
      }
    }
    const onAck = (payload: any) => {
      const message = payload?.message || payload
      if (sameConversation(message, conversationId)) {
        setMessages(current => upsertMessage(current, message))
      }
    }
    const onTyping = (payload: any) => {
      if (sameConversation(payload, conversationId) && payload.userId !== user?._id) {
        setTyping(payload.isTyping)
      }
    }
    const join = () => {
      bound?.emit('conversation:join', { conversationId })
    }

    const bind = () => {
      const socket = getSocket()
      if (!socket) return false
      bound = socket
      join()
      socket.on('connect', join)
      socket.on('message:new', onMessage)
      socket.on('message:ack', onAck)
      socket.on('typing:update', onTyping)
      return true
    }

    if (!bind()) {
      timer = setInterval(() => {
        if (bind() && timer) {
          clearInterval(timer)
          timer = null
        }
      }, 200)
    }

    return () => {
      if (timer) clearInterval(timer)
      if (!bound) return
      bound.emit('conversation:leave', { conversationId })
      bound.off('connect', join)
      bound.off('message:new', onMessage)
      bound.off('message:ack', onAck)
      bound.off('typing:update', onTyping)
    }
  }, [conversationId, user?._id])

  useEffect(() => {
    if (!messages.length) return
    listRef.current?.scrollToEnd({ animated: true })
  }, [messages.length])

  const send = async () => {
    const text = body.trim()
    if (!conversationId || !token || !text) return
    const clientId = `${Date.now()}-${Math.random().toString(16).slice(2)}`
    const socket = getSocket()
    setMessages(current => upsertMessage(current, {
      id: clientId,
      clientId,
      conversationId,
      senderId: user?._id,
      body: text,
      createdAt: new Date().toISOString()
    }))
    setBody('')
    socket?.emit('typing:stop', { conversationId })
    try {
      if (socket?.connected) {
        socket.emit('message:send', { conversationId, clientId, body: text }, (ack: { message?: any, error?: string }) => {
          if (ack?.error) {
            setMessages(current => current.filter(item => item.clientId !== clientId))
            setBody(text)
            show(ack.error)
            return
          }
          if (ack?.message) setMessages(current => upsertMessage(current, ack.message))
        })
      } else {
        const message = await apiSend(`/api/v1/conversations/${conversationId}/messages`, token, 'POST', { clientId, body: text })
        setMessages(current => upsertMessage(current, message))
      }
    } catch (error) {
      setMessages(current => current.filter(item => item.clientId !== clientId))
      setBody(text)
      show(error instanceof Error ? error.message : 'Send failed')
    }
  }

  return (
    <KeyboardAvoidingView
      className='flex-1 bg-canvas'
      behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
    >
      <ContentColumn maxWidth={720}>
      <ScreenHeader title='Chat' />
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={item => item.clientId || item.id}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 12, flexGrow: 1 }}
        ListEmptyComponent={(
          <View className='flex-1 items-center justify-center px-8'>
            <Text className='text-center text-base leading-6 text-muted'>No messages yet. Say hello.</Text>
          </View>
        )}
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
        className='border-t border-line bg-surface pt-3'
        style={{
          paddingBottom: Math.max(insets.bottom, 12),
          paddingLeft: 12,
          paddingRight: 12
        }}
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
                getSocket()?.emit(value ? 'typing:start' : 'typing:stop', { conversationId })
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
      </ContentColumn>
    </KeyboardAvoidingView>
  )
}
