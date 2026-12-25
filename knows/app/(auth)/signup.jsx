import { Text, View } from 'react-native'
import { useState } from 'react'
import { useRouter } from 'expo-router'
import useAuthStore from '../../store/authStore.js'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import AuthShell from '../../components/AuthShell'
import { useToast } from '../../components/ui/Toast'

export default function Signup () {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { isLoading, register } = useAuthStore()
  const router = useRouter()
  const show = useToast(state => state.show)

  const handleSignup = async () => {
    const result = await register({ name: name.trim(), email: email.trim(), password })
    if (!result.success) {
      show(result.message)
      return
    }
    router.replace('/(onboarding)')
  }

  return (
    <AuthShell title='Create account' subtitle='Name, email, and a password of at least 8 characters.'>
      <Input label='Name' value={name} onChangeText={setName} placeholder='Your name' autoCapitalize='words' />
      <Input label='Email' value={email} onChangeText={setEmail} placeholder='you@email.com' keyboardType='email-address' />
      <Input label='Password' value={password} onChangeText={setPassword} placeholder='At least 8 characters' secureTextEntry />
      <Button label='Create account' onPress={handleSignup} loading={isLoading} />
      <View className='mt-6 flex-row'>
        <Text className='text-muted'>Already have an account? </Text>
        <Text className='font-semibold text-ink' onPress={() => router.push('/')}>Sign in</Text>
      </View>
    </AuthShell>
  )
}
