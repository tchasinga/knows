import { ScrollView, Text } from 'react-native'
import { useState } from 'react'
import { useRouter } from 'expo-router'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import { apiSend } from '../../lib/api/social'
import { useToast } from '../../components/ui/Toast'

export default function Forgot () {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const show = useToast(state => state.show)
  const router = useRouter()

  const submit = async () => {
    setLoading(true)
    try {
      await apiSend('/api/v1/auth/forgot-password', null, 'POST', { email: email.trim() })
      show('If that email exists, a reset message was sent')
      router.push('/reset')
    } catch (error) {
      show(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScrollView className='flex-1 bg-paper' contentContainerStyle={{ padding: 24, paddingTop: 48 }}>
      <Text className='mb-2 text-3xl font-bold text-ink'>Reset password</Text>
      <Text className='mb-8 text-base text-muted'>We will email a reset token if the account exists.</Text>
      <Input label='Email' value={email} onChangeText={setEmail} keyboardType='email-address' />
      <Button label='Send reset email' onPress={submit} loading={loading} />
    </ScrollView>
  )
}
