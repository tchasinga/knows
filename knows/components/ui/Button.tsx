import { ActivityIndicator, Pressable, Text } from 'react-native'
import { palette } from '../../lib/theme'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'
type Size = 'md' | 'sm'

type Props = {
  label: string
  onPress: () => void
  disabled?: boolean
  loading?: boolean
  variant?: Variant
  size?: Size
  fullWidth?: boolean
  accessibilityLabel?: string
}

function variantClasses (variant: Variant) {
  switch (variant) {
    case 'primary':
      return { box: 'bg-ink', text: 'text-white', spinner: palette.white }
    case 'secondary':
      return { box: 'bg-fill', text: 'text-ink', spinner: palette.ink }
    case 'danger':
      return { box: 'bg-danger', text: 'text-white', spinner: palette.white }
    case 'ghost':
      return { box: 'bg-transparent', text: 'text-accent', spinner: palette.accent }
    default: {
      const exhaustive: never = variant
      return exhaustive
    }
  }
}

export default function Button ({
  label,
  onPress,
  disabled,
  loading,
  variant = 'primary',
  size = 'md',
  fullWidth = true,
  accessibilityLabel
}: Props) {
  const styles = variantClasses(variant)
  const compact = size === 'sm'

  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={accessibilityLabel || label}
      disabled={disabled || loading}
      onPress={onPress}
      className={`items-center justify-center rounded-full ${compact ? 'min-h-[44px] px-4' : 'min-h-[52px] px-5'} ${
        fullWidth ? 'w-full' : 'self-start'
      } ${styles.box} ${disabled || loading ? 'opacity-40' : ''}`}
    >
      {loading ? (
        <ActivityIndicator color={styles.spinner} />
      ) : (
        <Text className={`${compact ? 'text-sm' : 'text-base'} font-semibold ${styles.text}`}>{label}</Text>
      )}
    </Pressable>
  )
}
