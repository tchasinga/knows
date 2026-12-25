import { create } from 'zustand'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Alert } from 'react-native'
import { signin, signup } from '../lib/api/auth'
import { ApiError } from '../lib/api/errors'

const useAuthStore = create(set => ({
  user: null,
  token: null,
  isLoading: false,
  register: async (name, email, password, gender) => {
    set({ isLoading: true })
    try {
      const data = await signup({ name, email, password, gender })
      set({ user: data.user, token: data.token, isLoading: false })
      await AsyncStorage.setItem('user', JSON.stringify(data.user))
      await AsyncStorage.setItem('token', data.token)

      return {
        success: true,
        message: 'Registration successful',
        user: data.user,
        token: data.token
      }
    } catch (error) {
      set({ isLoading: false })
      const message =
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Error during registration'
      return {
        success: false,
        message,
        error
      }
    }
  },

  checkAuth: async () => {
    try {
      const userJson = await AsyncStorage.getItem('user')
      const token = await AsyncStorage.getItem('token')

      const user = userJson ? JSON.parse(userJson) : null
      set({ user, token })
    } catch (error) {
      console.error('Error checking authentication:', error)
    }
  },

  logout: async () => {
    set({ user: null, token: null })
    await AsyncStorage.removeItem('user')
    await AsyncStorage.removeItem('token')
  },

  login: async (email, password) => {
    set({ isLoading: true })
    try {
      const data = await signin({ email, password })
      set({ user: data.user, token: data.token, isLoading: false })
      await AsyncStorage.setItem('user', JSON.stringify(data.user))
      await AsyncStorage.setItem('token', data.token)
      Alert.alert('Login Successful', 'You have successfully logged in.', [
        {
          text: 'OK'
        }
      ])
      return { success: true }
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Login failed'
      Alert.alert('Login Failed', message, [
        {
          text: 'OK'
        }
      ])
      set({ isLoading: false })
      return { success: false, message }
    }
  }
}))

export default useAuthStore
