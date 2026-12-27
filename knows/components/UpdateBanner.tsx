import { useEffect, useState } from 'react'
import { AppState, Pressable, Text, View } from 'react-native'
import * as Updates from 'expo-updates'
import { applyDownloadedUpdate, canUseOta, downloadAvailableUpdate } from '../lib/updates'
import { palette } from '../lib/theme'

export default function UpdateBanner () {
  const { isUpdatePending } = Updates.useUpdates()
  const [busy, setBusy] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (!canUseOta()) return

    const check = () => {
      downloadAvailableUpdate().catch(() => {})
    }

    check()
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') check()
    })
    return () => sub.remove()
  }, [])

  if (!canUseOta() || !isUpdatePending || dismissed) return null

  return (
    <View
      className='absolute left-4 right-4 rounded-[22px] bg-ink px-4 py-3'
      style={{
        top: 8,
        shadowColor: palette.ink,
        shadowOpacity: 0.16,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 }
      }}
    >
      <Text className='text-sm font-semibold text-white'>A new version is ready</Text>
      <Text className='mt-1 text-sm text-white/80'>Restart Knows to apply the latest update.</Text>
      <View className='mt-3 flex-row items-center justify-end gap-3'>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Dismiss update'
          onPress={() => setDismissed(true)}
          className='min-h-[40px] justify-center px-2'
        >
          <Text className='text-sm font-medium text-white/80'>Later</Text>
        </Pressable>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Restart to apply update'
          disabled={busy}
          onPress={async () => {
            setBusy(true)
            try {
              await applyDownloadedUpdate()
            } catch {
              setBusy(false)
            }
          }}
          className='min-h-[40px] items-center justify-center rounded-full bg-white px-4'
        >
          <Text className='text-sm font-semibold text-ink'>{busy ? 'Restarting…' : 'Restart'}</Text>
        </Pressable>
      </View>
    </View>
  )
}
