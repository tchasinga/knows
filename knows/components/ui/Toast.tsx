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
      className='absolute rounded-2xl bg-ink px-4 py-3'
      style={{
        left: insets.left + 16,
        right: insets.right + 16,
        bottom: insets.bottom + 84
      }}
    >
      <Text className='text-center text-sm font-medium text-white'>{message}</Text>
    </View>
  )
}
