import { forwardRef } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Bell, Home, MessageCircle, Plus, Users } from 'lucide-react-native'
import * as Haptics from 'expo-haptics'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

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
      className='min-h-[48px] flex-1 items-center justify-center'
    >
      <Icon size={24} color='#000000' strokeWidth={isFocused ? 2.5 : 2} />
      <Text className={`mt-1 text-[11px] ${isFocused ? 'font-bold text-ink' : 'font-medium text-muted'}`}>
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
      className='absolute left-0 right-0 flex-row border-t border-line bg-paper px-1 pt-1'
      style={[style, { bottom: 0, paddingBottom: Math.max(insets.bottom, 8) }]}
    >
      {children}
    </View>
  )
}
