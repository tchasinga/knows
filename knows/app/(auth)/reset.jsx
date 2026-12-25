import { ScrollView, Text } from 'react-native'
import { useState } from 'react'
import { useRouter } from 'expo-router'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import { apiSend } from '../../lib/api/social'
import { useToast } from '../../components/ui/Toast'

export default function Reset () {
  const [token, setToken] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const show = useToast(state => state.show)
  const router = useRouter()

  const submit = async () => {
    setLoading(true)
    try {
      await apiSend('/api/v1/auth/reset-password', null, 'POST', { token: token.trim(), password })
      show('Password updated')
      router.replace('/')
    } catch (error) {
      show(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScrollView className='flex-1 bg-paper' contentContainerStyle={{ padding: 24, paddingTop: 48 }}>
      <Text className='mb-8 text-3xl font-bold text-ink'>Choose a new password</Text>
      <Input label='Reset token' value={token} onChangeText={setToken} />
      <Input label='New password' value={password} onChangeText={setPassword} secureTextEntry />
      <Button label='Update password' onPress={submit} loading={loading} />
    </ScrollView>
  )
}
