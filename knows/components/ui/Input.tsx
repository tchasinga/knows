import { Text, TextInput, View } from 'react-native'

type Props = {
  label: string
  value: string
  onChangeText: (value: string) => void
  placeholder?: string
  secureTextEntry?: boolean
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'
  keyboardType?: 'default' | 'email-address'
  multiline?: boolean
}

export default function Input ({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  autoCapitalize = 'none',
  keyboardType = 'default',
  multiline
}: Props) {
  return (
    <View className='mb-4'>
      <Text className='mb-2 text-sm font-semibold text-ink'>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor='#A3A3A3'
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        multiline={multiline}
        className={`border border-line px-3 text-base text-ink ${multiline ? 'min-h-[96px] py-3' : 'h-12'}`}
      />
    </View>
  )
}
