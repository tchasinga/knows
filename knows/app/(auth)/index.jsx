import { Text, View } from 'react-native'
import { useState } from 'react'
import { Link, useRouter } from 'expo-router'
import useAuthStore from '../../store/authStore.js'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import AuthShell from '../../components/AuthShell'
import { useToast } from '../../components/ui/Toast'

export default function Login () {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { isLoading, login } = useAuthStore()
  const router = useRouter()
  const show = useToast(state => state.show)

  const handleLogin = async () => {
    const result = await login(email.trim(), password)
    if (!result.success) show(result.message)
  }

  return (
    <AuthShell title='Welcome back' subtitle='Sign in to catch up with your network.'>
      <Input label='Email' value={email} onChangeText={setEmail} placeholder='you@email.com' keyboardType='email-address' />
      <Input label='Password' value={password} onChangeText={setPassword} placeholder='Password' secureTextEntry />
      <Button label='Sign in' onPress={handleLogin} loading={isLoading} />
      <View className='mt-6'>
        <Link href='/forgot'>
          <Text className='text-base font-semibold text-accent'>Forgot password</Text>
        </Link>
      </View>
      <View className='mt-4 flex-row'>
        <Text className='text-muted'>No account? </Text>
        <Text className='font-semibold text-ink' onPress={() => router.push('/signup')}>Create one</Text>
      </View>
    </AuthShell>
  )
}
