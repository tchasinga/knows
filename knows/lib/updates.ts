import { Platform } from 'react-native'
import * as Updates from 'expo-updates'

export function canUseOta () {
  return Platform.OS !== 'web' && Updates.isEnabled && !__DEV__
}

export async function downloadAvailableUpdate () {
  if (!canUseOta()) return false

  const check = await Updates.checkForUpdateAsync()
  if (!check.isAvailable && !check.isRollBackToEmbedded) return false

  const fetched = await Updates.fetchUpdateAsync()
  return fetched.isNew || fetched.isRollBackToEmbedded
}

export async function applyDownloadedUpdate () {
  if (!canUseOta()) return
  await Updates.reloadAsync()
}
