import { type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import Avatar from './Avatar'

type Props = {
  title: string
  subtitle?: string
  image?: string | null
  onPress?: () => void
  right?: ReactNode
  unread?: boolean
  flush?: boolean
}

export default function ListItem ({ title, subtitle, image, onPress, right, unread, flush }: Props) {
  return (
    <View className={`${flush ? '' : 'mx-4'} mb-2 min-h-[72px] flex-row items-center rounded-[20px] bg-surface px-3 py-3`}>
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        onPress={onPress}
        className='min-h-[48px] flex-1 flex-row items-center'
      >
        <Avatar uri={image} name={title} size={48} />
        <View className='ml-3 flex-1 pr-2'>
          <View className='flex-row items-center'>
            <Text className='flex-1 text-base font-semibold text-ink' numberOfLines={1}>{title}</Text>
            {unread ? <View className='ml-2 h-2.5 w-2.5 rounded-full bg-accent' /> : null}
          </View>
          {subtitle ? <Text className='mt-0.5 text-sm leading-5 text-muted' numberOfLines={2}>{subtitle}</Text> : null}
        </View>
      </Pressable>
      {right}
    </View>
  )
}
