import { useEffect, useState } from 'react'
import { ScrollView, Switch, Text, View } from 'react-native'
import Button from '../components/ui/Button'
import ScreenHeader from '../components/ui/ScreenHeader'
import useAuthStore from '../store/authStore'
import { apiGet, apiSend } from '../lib/api/social'
import { useToast } from '../components/ui/Toast'
import { palette } from '../lib/theme'
import { ContentColumn } from '../lib/layout'

function settingLabel (type: string) {
  return type.replaceAll('_', ' ')
}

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
    <View className='flex-1 bg-canvas'>
      <ContentColumn maxWidth={680}>
      <ScreenHeader title='Settings' />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
      >
        <Text className='mb-3 px-1 text-sm font-semibold uppercase tracking-wide text-muted'>Push notifications</Text>
        <View className='mb-6 overflow-hidden rounded-[22px] bg-surface'>
          {settings.map((item, index) => (
            <View
              key={item.type}
              className={`min-h-[56px] flex-row items-center justify-between px-4 py-3 ${index < settings.length - 1 ? 'border-b border-line' : ''}`}
            >
              <Text className='flex-1 pr-3 text-base capitalize text-ink'>{settingLabel(item.type)}</Text>
              <Switch
                value={item.push}
                trackColor={{ false: palette.fill, true: palette.accent }}
                thumbColor={palette.white}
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
        </View>
        <Button label='Delete account' variant='danger' onPress={async () => {
          try {
            await apiSend('/api/v1/me', token, 'DELETE')
            await logout()
          } catch (error) { show(error instanceof Error ? error.message : 'Could not delete account') }
        }} />
      </ScrollView>
      </ContentColumn>
    </View>
  )
}
