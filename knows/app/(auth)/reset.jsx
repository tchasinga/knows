import { View } from 'react-native'
import { useState } from 'react'
import { useRouter } from 'expo-router'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import AuthShell from '../../components/AuthShell'
import ScreenHeader from '../../components/ui/ScreenHeader'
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
    <View className='flex-1 bg-canvas'>
      <ScreenHeader title='' />
      <AuthShell compact title='Choose a new password' subtitle='Paste the reset token from your email, then set a new password.'>
        <Input label='Reset token' value={token} onChangeText={setToken} placeholder='Reset token' />
        <Input label='New password' value={password} onChangeText={setPassword} secureTextEntry placeholder='At least 8 characters' />
        <Button label='Update password' onPress={submit} loading={loading} />
      </AuthShell>
    </View>
  )
}
