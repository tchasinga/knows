import { type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ChevronLeft } from 'lucide-react-native'
import { palette } from '../../lib/theme'

type Props = {
  title: string
  onBack?: () => void
  right?: ReactNode
}

export default function ScreenHeader ({ title, onBack, right }: Props) {
  const router = useRouter()

  return (
    <View className='min-h-[56px] flex-row items-center px-2'>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel='Go back'
        onPress={onBack || (() => router.back())}
        className='h-11 w-11 items-center justify-center rounded-full'
      >
        <ChevronLeft size={26} color={palette.ink} />
      </Pressable>
      <Text className='flex-1 text-lg font-semibold text-ink' numberOfLines={1}>{title}</Text>
      <View className='min-w-[44px] items-end pr-2'>{right}</View>
    </View>
  )
}
