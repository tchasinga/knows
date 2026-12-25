import { useEffect, useState } from 'react'
import { ScrollView, Switch, Text, View } from 'react-native'
import Button from '../components/ui/Button'
import useAuthStore from '../store/authStore'
import { apiGet, apiSend } from '../lib/api/social'
import { useToast } from '../components/ui/Toast'

export default function Settings () {
  const token = useAuthStore(state => state.token)
  const logout = useAuthStore(state => state.logout)
  const show = useToast(state => state.show)
  const [settings, setSettings] = useState<any[]>([])

  useEffect(() => {
    if (!token) return
    apiGet('/api/v1/notification-settings', token)
      .then(payload => setSettings(payload.data))
      .catch(error => show(error.message))
  }, [token, show])

  return (
    <ScrollView className='flex-1 bg-paper' contentContainerStyle={{ padding: 16 }}>
      <Text className='mb-4 text-3xl font-bold text-ink'>Settings</Text>
      {settings.map(item => (
        <View key={item.type} className='mb-3 flex-row items-center justify-between border-b border-line py-3'>
          <Text className='text-base text-ink'>{item.type.replace('_', ' ')}</Text>
          <Switch
            value={item.push}
            onValueChange={async value => {
              const next = settings.map(row => row.type === item.type ? { ...row, push: value } : row)
              setSettings(next)
              try {
                await apiSend('/api/v1/notification-settings', token, 'PUT', { settings: next })
              } catch (error) { show(error instanceof Error ? error.message : 'Could not save settings') }
            }}
          />
        </View>
      ))}
      <Button label='Delete account' variant='danger' onPress={async () => {
        try {
          await apiSend('/api/v1/me', token, 'DELETE')
          await logout()
        } catch (error) { show(error instanceof Error ? error.message : 'Could not delete account') }
      }} />
    </ScrollView>
  )
}
