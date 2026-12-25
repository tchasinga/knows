import { Text, View } from 'react-native'
import { useState } from 'react'
import { useRouter } from 'expo-router'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import AuthShell from '../../components/AuthShell'
import ScreenHeader from '../../components/ui/ScreenHeader'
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
    <View className='flex-1 bg-canvas'>
      <ScreenHeader title='' />
      <AuthShell compact title='Reset password' subtitle='We will email a reset token if the account exists.'>
        <Input label='Email' value={email} onChangeText={setEmail} keyboardType='email-address' placeholder='you@email.com' />
        <Button label='Send reset email' onPress={submit} loading={loading} />
        <Text className='mt-6 font-semibold text-ink' onPress={() => router.push('/reset')}>I already have a token</Text>
      </AuthShell>
    </View>
  )
}
