import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native'
import { useState } from 'react'
import { useRouter } from 'expo-router'
import useAuthStore from '../../store/authStore.js'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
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
    if (!result.emailSent) {
      show(result.emailError || 'Account created, but the verification email was not sent')
    }
    router.replace('/(onboarding)')
  }

  return (
    <KeyboardAvoidingView className='flex-1 bg-paper' behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 48 }} keyboardShouldPersistTaps='handled'>
        <Text className='mb-2 text-4xl font-bold text-ink'>Create account</Text>
        <Text className='mb-8 text-base text-muted'>Name, email, and password. Gender is no longer required.</Text>
        <Input label='Name' value={name} onChangeText={setName} placeholder='Your name' autoCapitalize='words' />
        <Input label='Email' value={email} onChangeText={setEmail} placeholder='you@email.com' keyboardType='email-address' />
        <Input label='Password' value={password} onChangeText={setPassword} placeholder='At least 8 characters' secureTextEntry />
        <Button label='Create account' onPress={handleSignup} loading={isLoading} />
        <Text className='mt-6 font-semibold text-ink' onPress={() => router.push('/')}>Already have an account? Sign in</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
