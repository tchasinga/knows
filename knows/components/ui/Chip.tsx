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
      accessibilityState={{ selected: Boolean(selected) }}
      onPress={onPress}
      className={`mr-2 mb-2 min-h-[44px] items-center justify-center border px-3 ${
        selected ? 'border-ink bg-ink' : 'border-line bg-paper'
      }`}
    >
      <Text className={`text-sm font-medium ${selected ? 'text-paper' : 'text-ink'}`}>{label}</Text>
    </Pressable>
  )
}
