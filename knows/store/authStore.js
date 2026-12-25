import { create } from 'zustand'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { apiSend } from '../lib/api/social'
import { apiRequest } from '../lib/api/client'
import { deleteSecureItem, getSecureItem, setSecureItem } from '../lib/storage'
import { ApiError } from '../lib/api/errors'

const useAuthStore = create(set => ({
  user: null,
  token: null,
  refreshToken: null,
  isLoading: false,
  hydrated: false,

  persistSession: async ({ user, accessToken, refreshToken }) => {
    set({ user, token: accessToken, refreshToken })
    await AsyncStorage.setItem('user', JSON.stringify(user))
    await setSecureItem('accessToken', accessToken)
    await setSecureItem('refreshToken', refreshToken)
  },

  register: async ({ name, email, password }) => {
    set({ isLoading: true })
    try {
      const data = await apiSend('/api/v1/auth/signup', null, 'POST', { name, email, password })
      await useAuthStore.getState().persistSession(data)
      set({ isLoading: false })
      return { success: true, emailSent: data.emailSent, emailError: data.emailError }
    } catch (error) {
      set({ isLoading: false })
      return {
        success: false,
        message: error instanceof ApiError ? error.message : 'Error during registration'
      }
    }
  },

  login: async (email, password) => {
    set({ isLoading: true })
    try {
      const data = await apiSend('/api/v1/auth/login', null, 'POST', { email, password })
      await useAuthStore.getState().persistSession(data)
      set({ isLoading: false })
      return { success: true }
    } catch (error) {
      set({ isLoading: false })
      return {
        success: false,
        message: error instanceof ApiError ? error.message : 'Login failed'
      }
    }
  },

  checkAuth: async () => {
    try {
      const userJson = await AsyncStorage.getItem('user')
      const token = await getSecureItem('accessToken')
      const refreshToken = await getSecureItem('refreshToken')
      if (!token || !refreshToken) {
        set({ user: null, token: null, refreshToken: null, hydrated: true })
        return
      }

      const me = await apiRequest('/api/v1/auth/me', { token })
      const user = me.data
      await AsyncStorage.setItem('user', JSON.stringify(user))
      set({
        user: user || (userJson ? JSON.parse(userJson) : null),
        token: await getSecureItem('accessToken'),
        refreshToken: await getSecureItem('refreshToken'),
        hydrated: true
      })
    } catch (error) {
      const unauthorized = error instanceof ApiError && error.status === 401
      if (unauthorized) {
        await AsyncStorage.removeItem('user')
        await deleteSecureItem('accessToken')
        await deleteSecureItem('refreshToken')
        set({ user: null, token: null, refreshToken: null, hydrated: true })
        return
      }

      console.error('Error checking authentication:', error)
      set({ hydrated: true })
    }
  },

  refreshMe: async () => {
    const token = useAuthStore.getState().token
    if (!token) return
    const me = await apiRequest('/api/v1/auth/me', { token })
    set({ user: me.data })
    await AsyncStorage.setItem('user', JSON.stringify(me.data))
  },

  logout: async () => {
    const { token, refreshToken } = useAuthStore.getState()
    try {
      if (token) {
        await apiSend('/api/v1/auth/logout', token, 'POST', { refreshToken })
      }
    } catch {
      // Session is cleared locally even if revoke fails.
    }
    set({ user: null, token: null, refreshToken: null })
    await AsyncStorage.removeItem('user')
    await deleteSecureItem('accessToken')
    await deleteSecureItem('refreshToken')
  }
}))

export default useAuthStore
