import { type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import Avatar from './Avatar'

type Props = {
  title: string
  subtitle?: string
  image?: string | null
  onPress?: () => void
  right?: ReactNode
}

export default function ListItem ({ title, subtitle, image, onPress, right }: Props) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      className='min-h-[64px] flex-row items-center border-b border-line px-4 py-3'
    >
      <Avatar uri={image} name={title} />
      <View className='ml-3 flex-1'>
        <Text className='text-base font-semibold text-ink'>{title}</Text>
        {subtitle ? <Text className='mt-0.5 text-sm text-muted'>{subtitle}</Text> : null}
      </View>
      {right}
    </Pressable>
  )
}
