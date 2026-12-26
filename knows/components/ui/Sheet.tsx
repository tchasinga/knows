import { type ReactNode } from 'react'
import { BottomSheet, RNHostView } from '@expo/ui'
import { ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { palette } from '../../lib/theme'

type Props = {
  visible: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

export default function Sheet ({ visible, title, onClose, children }: Props) {
  const insets = useSafeAreaInsets()

  return (
    <BottomSheet
      isPresented={visible}
      onDismiss={onClose}
      containerColor={palette.surface}
      contentPadding={0}
      snapPoints={['full']}
    >
      <RNHostView>
        <View
          style={{
            flex: 1,
            paddingTop: 8,
            paddingBottom: Math.max(insets.bottom, 16),
            paddingLeft: Math.max(insets.left, 20),
            paddingRight: Math.max(insets.right, 20)
          }}
        >
          <Text className='mb-4 text-xl font-bold text-ink'>{title}</Text>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: 24 }}
            keyboardShouldPersistTaps='handled'
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </View>
      </RNHostView>
    </BottomSheet>
  )
}
