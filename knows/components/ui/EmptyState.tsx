import { type ReactNode } from 'react'
import { Text, View } from 'react-native'
import Button from './Button'

type Props = {
  title: string
  body: string
  actionLabel?: string
  onAction?: () => void
  icon?: ReactNode
}

export default function EmptyState ({ title, body, actionLabel, onAction, icon }: Props) {
  return (
    <View className='items-center px-8 py-16'>
      {icon ? (
        <View className='mb-5 h-16 w-16 items-center justify-center rounded-full bg-fill'>
          {icon}
        </View>
      ) : (
        <View className='mb-5 h-16 w-16 items-center justify-center rounded-full bg-accentSoft'>
          <Text className='text-2xl text-accent'>○</Text>
        </View>
      )}
      <Text className='mb-2 text-center text-xl font-bold text-ink'>{title}</Text>
      <Text className='mb-6 text-center text-base leading-6 text-muted'>{body}</Text>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} /> : null}
    </View>
  )
}
