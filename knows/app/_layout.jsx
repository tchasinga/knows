import '../global.css'
import '../lib/hideScrollIndicators.js'
import { useEffect } from 'react'
import { Stack, useRouter, useSegments } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import SafeScreen from '../components/SafeScreen'
import { StatusBar } from 'expo-status-bar'
import useAuthStore from '../store/authStore.js'
import useNotificationStore from '../store/notificationStore'
import ToastHost from '../components/ui/Toast'
import UpdateBanner from '../components/UpdateBanner'
import { connectSocket, disconnectSocket } from '../lib/socket'
import { registerPushToken } from '../lib/push'
import { palette } from '../lib/theme'

export default function RootLayout () {
  const router = useRouter()
  const segments = useSegments()
  const { checkAuth, user, token, hydrated } = useAuthStore()

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  useEffect(() => {
    if (!hydrated) return
    const group = segments[0]
    if (!user && !token && group !== '(auth)') {
      router.replace('/(auth)')
    } else if (user && token && !user.onboardingCompletedAt && group !== '(onboarding)') {
      router.replace('/(onboarding)')
    } else if (user && token && user.onboardingCompletedAt && (group === '(auth)' || group === '(onboarding)')) {
      router.replace('/(tabs)')
    }
  }, [user, token, hydrated, router, segments])

  useEffect(() => {
    if (!token) {
      useNotificationStore.getState().reset()
      disconnectSocket()
      return
    }
    connectSocket(token)
    useNotificationStore.getState().start(token).catch(() => {})
    registerPushToken(token).catch(() => {})
    return () => {
      useNotificationStore.getState().stop()
      disconnectSocket()
    }
  }, [token])

  return (
    <SafeAreaProvider>
      <SafeScreen>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: palette.canvas }
          }}
        >
          <Stack.Screen name='(auth)' />
          <Stack.Screen name='(onboarding)' />
          <Stack.Screen name='(tabs)' />
          <Stack.Screen name='profile/[id]' />
          <Stack.Screen name='posts/[id]' />
          <Stack.Screen name='messages/[id]' />
          <Stack.Screen name='settings' />
          <Stack.Screen name='search' />
        </Stack>
        <ToastHost />
        <UpdateBanner />
      </SafeScreen>
      <StatusBar style='dark' />
    </SafeAreaProvider>
  )
}
