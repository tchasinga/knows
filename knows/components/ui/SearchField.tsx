import { Pressable, Text, TextInput, View } from 'react-native'
import { Search } from 'lucide-react-native'
import { palette } from '../../lib/theme'

type Props = {
  value?: string
  placeholder?: string
  onChangeText?: (value: string) => void
  onPress?: () => void
  onSubmit?: () => void
  editable?: boolean
}

export default function SearchField ({
  value,
  placeholder = 'Search people and posts',
  onChangeText,
  onPress,
  onSubmit,
  editable = true
}: Props) {
  const content = (
    <View className='min-h-[48px] flex-row items-center rounded-full bg-fill px-4'>
      <Search size={18} color={palette.muted} />
      {editable ? (
        <TextInput
          accessibilityLabel='Search'
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={palette.disabled}
          autoCapitalize='none'
          returnKeyType='search'
          onSubmitEditing={onSubmit}
          className='ml-2 h-12 flex-1 text-base text-ink'
        />
      ) : (
        <Text className='ml-2 flex-1 text-base text-muted'>{placeholder}</Text>
      )}
    </View>
  )

  if (onPress) {
    return (
      <Pressable accessibilityRole='button' accessibilityLabel={placeholder} onPress={onPress}>
        {content}
      </Pressable>
    )
  }

  return content
}
