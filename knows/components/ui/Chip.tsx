import { Pressable, Text } from 'react-native'

type Props = {
  label: string
  selected?: boolean
  onPress?: () => void
}

export default function Chip ({ label, selected, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(selected) }}
      onPress={onPress}
      className={`mr-2 mb-2 min-h-[44px] items-center justify-center rounded-full px-4 ${
        selected ? 'bg-ink' : 'bg-fill'
      }`}
    >
      <Text className={`text-sm font-medium ${selected ? 'text-white' : 'text-ink'}`}>{label}</Text>
    </Pressable>
  )
}
