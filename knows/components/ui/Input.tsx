import { useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import { Eye, EyeOff } from 'lucide-react-native'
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
  const [passwordVisible, setPasswordVisible] = useState(false)
  const canTogglePassword = Boolean(secureTextEntry) && !multiline

  return (
    <View className={flush ? '' : 'mb-4'}>
      {hideLabel ? null : (
        <Text className='mb-2 text-sm font-semibold text-ink'>{label}</Text>
      )}
      <View className='relative justify-center'>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={palette.disabled}
          secureTextEntry={canTogglePassword ? !passwordVisible : secureTextEntry}
          autoCapitalize={autoCapitalize}
          keyboardType={keyboardType}
          multiline={multiline}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          textAlignVertical={multiline ? 'top' : 'center'}
          className={`rounded-2xl bg-fill text-base text-ink ${
            focused ? 'border border-accent' : 'border border-transparent'
          } ${multiline ? 'min-h-[120px] px-4 py-3' : 'h-12'} ${
            canTogglePassword ? 'pl-4 pr-12' : 'px-4'
          }`}
        />
        {canTogglePassword ? (
          <Pressable
            accessibilityRole='button'
            accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
            hitSlop={8}
            onPress={() => setPasswordVisible(visible => !visible)}
            className='absolute right-3 h-12 items-center justify-center'
          >
            {passwordVisible ? (
              <EyeOff size={20} color={palette.muted} />
            ) : (
              <Eye size={20} color={palette.muted} />
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  )
}
