import { ScrollView, Text } from 'react-native'
import { useState } from 'react'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import { apiSend } from '../../lib/api/social'
import useAuthStore from '../../store/authStore'
import { useToast } from '../../components/ui/Toast'

export default function Verify () {
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(false)
  const accessToken = useAuthStore(state => state.token)
  const refreshMe = useAuthStore(state => state.refreshMe)
  const show = useToast(state => state.show)

  const submit = async () => {
    setLoading(true)
    try {
      await apiSend('/api/v1/auth/verify-email', null, 'POST', { token: token.trim() })
      await refreshMe()
      show('Email verified')
    } catch (error) {
      show(error.message)
    } finally {
      setLoading(false)
    }
  }

  const resend = async () => {
    try {
      await apiSend('/api/v1/auth/resend-verification', accessToken, 'POST', {})
      show('Verification email sent')
    } catch (error) {
      show(error.message)
    }
  }

  return (
    <ScrollView className='flex-1 bg-paper' contentContainerStyle={{ padding: 24, paddingTop: 48 }}>
      <Text className='mb-8 text-3xl font-bold text-ink'>Verify email</Text>
      <Input label='Verification token' value={token} onChangeText={setToken} />
      <Button label='Verify' onPress={submit} loading={loading} />
      <Button label='Resend email' onPress={resend} variant='secondary' />
    </ScrollView>
  )
}
