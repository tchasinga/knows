import { ActivityIndicator, Pressable, Text } from 'react-native'

type Props = {
  label: string
  onPress: () => void
  disabled?: boolean
  loading?: boolean
  variant?: 'primary' | 'secondary' | 'danger'
  accessibilityLabel?: string
}

export default function Button ({
  label,
  onPress,
  disabled,
  loading,
  variant = 'primary',
  accessibilityLabel
}: Props) {
  const background =
    variant === 'secondary' ? 'bg-paper border border-line' : variant === 'danger' ? 'bg-danger' : 'bg-ink'
  const text = variant === 'secondary' ? 'text-ink' : 'text-paper'

  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={accessibilityLabel || label}
      disabled={disabled || loading}
      onPress={onPress}
      className={`min-h-[48px] items-center justify-center rounded-none px-4 ${background} ${
        disabled || loading ? 'opacity-40' : ''
      }`}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? '#000' : '#fff'} />
      ) : (
        <Text className={`text-base font-semibold ${text}`}>{label}</Text>
      )}
    </Pressable>
  )
}
