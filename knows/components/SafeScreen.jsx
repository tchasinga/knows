import { useState } from 'react'
import { Platform, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import COLORS from '../constant/colors'
import { LayoutProvider } from '../lib/layout'

export default function SafeScreen ({ children }) {
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const isWeb = Platform.OS === 'web'
  const webMaxWidth = width >= 700 ? 840 : 430
  const [innerWidth, setInnerWidth] = useState(Math.max(0, width - insets.left - insets.right))

  return (
    <View
      className='flex-1'
      style={{
        backgroundColor: isWeb ? COLORS.letterbox : COLORS.canvas,
        alignItems: 'center'
      }}
    >
      <View
        className='flex-1 bg-canvas'
        onLayout={event => {
          const next = event.nativeEvent.layout.width - insets.left - insets.right
          setInnerWidth(Math.max(0, next))
        }}
        style={{
          paddingTop: insets.top,
          paddingLeft: insets.left,
          paddingRight: insets.right,
          width: '100%',
          maxWidth: isWeb ? webMaxWidth : undefined,
          alignSelf: 'center',
          overflow: 'hidden',
          ...(isWeb
            ? {
                shadowColor: '#1C1917',
                shadowOpacity: 0.08,
                shadowRadius: 24,
                shadowOffset: { width: 0, height: 8 }
              }
            : null)
        }}
      >
        <LayoutProvider contentWidth={innerWidth}>
          {children}
        </LayoutProvider>
      </View>
    </View>
  )
}
