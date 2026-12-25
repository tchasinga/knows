import { type ReactNode } from 'react'
import { BottomSheet } from '@expo/ui'
import { ScrollView, Text, View } from 'react-native'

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
      containerColor='#FFFFFF'
      snapPoints={['half', 'full']}
    >
      <View className='px-4 pb-6'>
        <Text className='mb-4 text-xl font-bold text-ink'>{title}</Text>
        <ScrollView>{children}</ScrollView>
      </View>
    </BottomSheet>
  )
}
