import { type ReactNode } from 'react'
import { BottomSheet } from '@expo/ui'
import { ScrollView, Text, View } from 'react-native'
import { palette } from '../../lib/theme'

type Props = {
  visible: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

export default function Sheet ({ visible, title, onClose, children }: Props) {
  return (
    <BottomSheet
      isPresented={visible}
      onDismiss={onClose}
      containerColor={palette.surface}
      snapPoints={['half', 'full']}
    >
      <View className='px-5 pb-8 pt-2'>
        <Text className='mb-4 text-xl font-bold text-ink'>{title}</Text>
        <ScrollView>{children}</ScrollView>
      </View>
    </BottomSheet>
  )
}
