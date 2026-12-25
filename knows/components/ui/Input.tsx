import { useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { palette } from '../../lib/theme'

type Props = {
  label: string
  value: string
  onChangeText: (value: string) => void
  placeholder?: string
  secureTextEntry?: boolean
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'
  keyboardType?: 'default' | 'email-address'
  multiline?: boolean
  hideLabel?: boolean
  flush?: boolean
  onSubmitEditing?: () => void
  returnKeyType?: 'done' | 'search' | 'send' | 'go' | 'next'
}

export default function Input ({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  autoCapitalize = 'none',
  keyboardType = 'default',
  multiline,
  hideLabel,
  flush,
  onSubmitEditing,
  returnKeyType
}: Props) {
  const [focused, setFocused] = useState(false)

  return (
    <View className={flush ? '' : 'mb-4'}>
      {hideLabel ? null : (
        <Text className='mb-2 text-sm font-semibold text-ink'>{label}</Text>
      )}
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.disabled}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        multiline={multiline}
        onSubmitEditing={onSubmitEditing}
        returnKeyType={returnKeyType}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        textAlignVertical={multiline ? 'top' : 'center'}
        className={`rounded-2xl bg-fill px-4 text-base text-ink ${
          focused ? 'border border-accent' : 'border border-transparent'
        } ${multiline ? 'min-h-[120px] py-3' : 'h-12'}`}
      />
    </View>
  )
}
