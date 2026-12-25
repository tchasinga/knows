import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView
} from 'react-native'
import { useState } from 'react'
import { Image } from 'expo-image'
import Ionicons from '@expo/vector-icons/Ionicons'
import { Link } from 'expo-router'
import useAuthStore from '../../store/authStore.js'

export default function Login () {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const { isLoading, login } = useAuthStore()

  const handleLogin = async () => {
    await login(email, password)
  }

  return (
    <KeyboardAvoidingView
      className='flex-1'
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View className='flex-1 justify-center bg-background p-5'>
        <View className='w-full items-center'>
          <View style={{ width: '75%', aspectRatio: 1 }}>
            <Image
              source={require('../../assets/images/Bookshop-amico.png')}
              style={{ width: '100%', height: '100%' }}
            />
          </View>
        </View>
        <View
          className='mt-2.5 rounded-2xl border-2 border-line bg-card p-6'
          style={{
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            elevation: 4
          }}
        >
          <View className='mb-4'>
            <View className='mb-5'>
              <Text className='mb-2 text-sm font-medium text-textPrimary'>Email</Text>
              <View className='flex-row items-center rounded-xl border border-line bg-input px-3'>
                <Ionicons
                  name='mail-outline'
                  size={24}
                  color='black'
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  className='h-12 flex-1 text-textDark'
                  placeholder='Enter your email'
                  placeholderTextColor='#767676'
                  value={email}
                  onChangeText={setEmail}
                  keyboardType='email-address'
                  autoCapitalize='none'
                />
              </View>
            </View>
          </View>

          <View className='mb-5'>
            <Text className='mb-2 text-sm font-medium text-textPrimary'>Password</Text>
            <View className='flex-row items-center rounded-xl border border-line bg-input px-3'>
              <Ionicons
                name='lock-closed-outline'
                size={24}
                color='black'
                style={{ marginRight: 10 }}
              />
              <TextInput
                className='h-12 flex-1 text-textDark'
                placeholder='Enter your password'
                placeholderTextColor='#767676'
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <Ionicons
                name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                size={24}
                color='black'
                onPress={() => setShowPassword(!showPassword)}
              />
            </View>
          </View>
          <TouchableOpacity
            className='mt-4 h-[50px] items-center justify-center rounded-xl bg-primary'
            style={{
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 2
            }}
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size='small' color='#fff' />
            ) : (
              <Text className='text-base font-semibold text-white'>Login</Text>
            )}
          </TouchableOpacity>

          <View className='mt-6 flex-row justify-center'>
            <Text className='mr-1.5 text-textSecondary'>Don&apos;t have an account? </Text>
            <Link href='/signup' asChild>
              <TouchableOpacity>
                <Text className='font-semibold text-primary'>Sign Up</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}
