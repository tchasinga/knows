import { type ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native'
import { useAppLayout } from '../lib/layout'

type Props = {
  title: string
  subtitle: string
  children: ReactNode
  compact?: boolean
}

export default function AuthShell ({ title, subtitle, children, compact }: Props) {
  const { isRegular } = useAppLayout()

  return (
    <KeyboardAvoidingView className='flex-1 bg-canvas' behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: compact ? 8 : 28,
          paddingBottom: 40,
          width: '100%',
          maxWidth: isRegular ? 440 : undefined,
          alignSelf: 'center'
        }}
        keyboardShouldPersistTaps='handled'
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
      >
        <View className={compact ? 'mb-6' : 'mb-8'}>
          {compact ? null : (
            <View className='mb-5 h-12 w-12 items-center justify-center rounded-2xl bg-ink'>
              <Text className='text-xl font-bold text-white'>K</Text>
            </View>
          )}
          <Text className={`mb-2 font-bold tracking-tight text-ink ${compact ? 'text-[28px]' : 'text-[34px]'}`}>{title}</Text>
          <Text className='text-base leading-6 text-muted'>{subtitle}</Text>
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
