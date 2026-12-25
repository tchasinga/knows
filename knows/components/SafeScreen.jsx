import { Platform, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import COLORS from '../constant/colors'

export default function SafeScreen ({ children }) {
  const insets = useSafeAreaInsets()
  const isWeb = Platform.OS === 'web'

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
        style={{
          paddingTop: insets.top,
          width: '100%',
          maxWidth: isWeb ? 430 : undefined,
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
        {children}
      </View>
    </View>
  )
}
