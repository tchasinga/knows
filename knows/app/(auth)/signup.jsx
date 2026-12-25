import { useState } from 'react'
import {
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert
} from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useRouter } from 'expo-router'
import useAuthStore from '../../store/authStore'

export default function Signup () {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [gender, setGender] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const { isLoading, register } = useAuthStore()

  const router = useRouter()

  const handleSignup = async () => {
    if (!name.trim() || !email.trim() || !password.trim() || !gender.trim()) {
      Alert.alert('Please fill all fields', 'All fields are required to create an account.')
      return
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.')
      return
    }

    if (password.length < 8) {
      Alert.alert('Weak Password', 'Password should be at least 8 characters long.')
      return
    }

    try {
      const result = await register(name, email, password, gender)
      if (result.success) {
        Alert.alert(
          'Registration Successful',
          'You have successfully registered.',
          [{ text: 'OK' }]
        )
      } else {
        Alert.alert('Registration Failed', result.message || 'An error occurred during registration.')
      }
    } catch (error) {
      console.error('Registration error:', error)
      Alert.alert('Error', 'Something went wrong. Please try again.')
    }
  }

  return (
    <KeyboardAvoidingView
      className='flex-1'
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
    >
      <View className='flex-1 justify-center bg-background p-5'>
        <View
          className='rounded-2xl border-2 border-line bg-card p-6'
          style={{
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 4
          }}
        >
          <View className='mb-8 items-center'>
            <Text className='mb-2 text-[32px] font-bold text-primary'>Create an Account</Text>
            <Text className='text-center text-base text-textSecondary'>Sign up to get started</Text>
          </View>

          <View className='mb-5'>
            <Text className='mb-2 text-sm font-medium text-textPrimary'>Username</Text>
            <View className='flex-row items-center rounded-xl border border-line bg-input px-3'>
              <Ionicons
                name='person-outline'
                size={24}
                color='black'
                style={{ marginRight: 10 }}
              />
              <TextInput
                className='h-12 flex-1 text-textDark'
                placeholder='Enter your username'
                placeholderTextColor='#767676'
                value={name}
                onChangeText={setName}
                keyboardType='default'
                autoCapitalize='words'
                autoCorrect={false}
              />
            </View>
          </View>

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
                placeholder='example@email.com'
                placeholderTextColor='#767676'
                value={email}
                onChangeText={setEmail}
                keyboardType='email-address'
                autoCapitalize='none'
                autoComplete='email'
                autoCorrect={false}
              />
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
                autoCapitalize='none'
                autoCorrect={false}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons
                  name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                  size={24}
                  color='black'
                />
              </TouchableOpacity>
            </View>
          </View>

          <View className='mb-5'>
            <Text className='mb-2 text-sm font-medium text-textPrimary'>Gender</Text>
            <View className='flex-row items-center rounded-xl border border-line bg-input px-3'>
              <Ionicons
                name='person-outline'
                size={24}
                color='black'
                style={{ marginRight: 10 }}
              />
              <TextInput
                className='h-12 flex-1 text-textDark'
                placeholder='male/female/other'
                placeholderTextColor='#767676'
                value={gender}
                onChangeText={setGender}
                keyboardType='default'
                autoCapitalize='none'
              />
            </View>
          </View>

          <TouchableOpacity
            className={`mt-4 h-[50px] items-center justify-center rounded-xl bg-primary ${
              isLoading ? 'opacity-70' : ''
            }`}
            style={{
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 2
            }}
            onPress={handleSignup}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator size='small' color='#fff' />
            ) : (
              <Text className='text-base font-semibold text-white'>Sign Up</Text>
            )}
          </TouchableOpacity>

          <View className='mt-6 flex-row justify-center'>
            <Text className='mr-1.5 text-textSecondary'>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.back()}>
              <Text className='font-semibold text-primary'>Log In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}
