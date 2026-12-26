import { forwardRef } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Bell, Home, MessageCircle, Plus, Users } from 'lucide-react-native'
import * as Haptics from 'expo-haptics'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { palette } from '../lib/theme'

const ICONS = {
  Home,
  Network: Users,
  Create: Plus,
  Messages: MessageCircle,
  Notifications: Bell
}

export const TabItem = forwardRef(function TabItem (
  { isFocused, label, ...props },
  ref
) {
  const Icon = ICONS[label] || Home
  const isCreate = label === 'Create'

  return (
    <Pressable
      ref={ref}
      {...props}
      accessibilityRole='tab'
      accessibilityState={{ selected: Boolean(isFocused) }}
      accessibilityLabel={label}
      onPress={(event) => {
        Haptics.selectionAsync()
        props.onPress?.(event)
      }}
      style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}
    >
      {isCreate ? (
        <View className={`h-9 w-9 items-center justify-center rounded-full ${isFocused ? 'bg-ink' : 'bg-fill'}`}>
          <Icon size={20} color={isFocused ? palette.white : palette.ink} strokeWidth={2.4} />
        </View>
      ) : (
        <Icon size={22} color={isFocused ? palette.ink : palette.muted} strokeWidth={isFocused ? 2.4 : 2} />
      )}
      <Text
        numberOfLines={1}
        className={`mt-1 text-[10px] ${isFocused ? 'font-semibold text-ink' : 'font-medium text-muted'}`}
        style={{ maxWidth: '100%', textAlign: 'center', letterSpacing: -0.2 }}
      >
        {label}
      </Text>
    </Pressable>
  )
})

export default function BottomTabBar ({ style, children, ...props }) {
  const insets = useSafeAreaInsets()

  return (
    <View
      {...props}
      className='absolute bottom-0 left-0 right-0 flex-row border-t border-line bg-surface px-1 pt-1.5'
      style={[style, {
        paddingBottom: Math.max(insets.bottom, 10),
        paddingLeft: Math.max(insets.left, 4),
        paddingRight: Math.max(insets.right, 4)
      }]}
    >
      {children}
    </View>
  )
}
