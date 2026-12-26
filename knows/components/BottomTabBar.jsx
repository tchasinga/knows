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

function formatBadge (count) {
  if (count > 99) return '99+'
  return String(count)
}

export const TabItem = forwardRef(function TabItem (
  { isFocused, label, badge = 0, ...props },
  ref
) {
  const Icon = ICONS[label] || Home
  const isCreate = label === 'Create'
  const showBadge = badge > 0
  const badgeLabel = formatBadge(badge)

  return (
    <Pressable
      ref={ref}
      {...props}
      accessibilityRole='tab'
      accessibilityState={{ selected: Boolean(isFocused) }}
      accessibilityLabel={showBadge ? `${label}, ${badge} unread` : label}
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
        <View style={{ width: 28, height: 24, alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={22} color={isFocused ? palette.ink : palette.muted} strokeWidth={isFocused ? 2.4 : 2} />
          {showBadge ? (
            <View
              className='absolute items-center justify-center rounded-full bg-danger px-1'
              style={{ top: -5, right: -8, minWidth: 16, height: 16 }}
            >
              <Text className='text-[10px] font-bold text-white'>{badgeLabel}</Text>
            </View>
          ) : null}
        </View>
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
