import { Text, View } from 'react-native'
import Button from './Button'

type Props = {
  title: string
  body: string
  actionLabel?: string
  onAction?: () => void
}

export default function EmptyState ({ title, body, actionLabel, onAction }: Props) {
  return (
    <View className='items-center px-6 py-16'>
      <Text className='mb-2 text-center text-xl font-bold text-ink'>{title}</Text>
      <Text className='mb-6 text-center text-base text-muted'>{body}</Text>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} /> : null}
    </View>
  )
}
