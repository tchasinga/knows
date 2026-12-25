import { create } from 'zustand'
import { Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

type ToastState = {
  message: string | null
  show: (message: string) => void
  hide: () => void
}

export const useToast = create<ToastState>(set => ({
  message: null,
  show: message => {
    set({ message })
    setTimeout(() => set({ message: null }), 2800)
  },
  hide: () => set({ message: null })
}))

export default function ToastHost () {
  const message = useToast(state => state.message)
  const insets = useSafeAreaInsets()
  if (!message) return null
  return (
    <View
      className='absolute left-4 right-4 bg-ink px-4 py-3'
      style={{ bottom: insets.bottom + 72 }}
    >
      <Text className='text-sm font-medium text-paper'>{message}</Text>
    </View>
  )
}
