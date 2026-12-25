import { forwardRef } from 'react'
import { Pressable, Text, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import COLORS from '../constant/colors'

export const TabItem = forwardRef(function TabItem (
  { isFocused, icon, activeIcon, label, ...props },
  ref
) {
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
      className={`flex-1 flex-col items-center justify-center rounded-[20px] py-1.5 ${
        isFocused ? 'bg-background' : ''
      }`}
      style={({ pressed }) => [props.style, pressed && { opacity: 0.82 }]}
    >
      <Ionicons
        name={isFocused ? activeIcon : icon}
        size={22}
        color={isFocused ? COLORS.primary : COLORS.textSecondary}
      />
      <Text
        className={`text-[11px] font-semibold ${
          isFocused ? 'text-primary' : 'text-textSecondary'
        }`}
      >
        {label}
      </Text>
    </Pressable>
  )
})

export const CreateTab = forwardRef(function CreateTab ({ isFocused, ...props }, ref) {
  return (
    <Pressable
      ref={ref}
      {...props}
      accessibilityRole='tab'
      accessibilityState={{ selected: Boolean(isFocused) }}
      accessibilityLabel='Create'
      onPress={(event) => {
        Haptics.selectionAsync()
        props.onPress?.(event)
      }}
      className='flex-1 flex-col items-center justify-end -mt-[22px]'
      style={({ pressed }) => [props.style, pressed && { opacity: 0.82 }]}
    >
      <View
        className={`h-[58px] w-[58px] items-center justify-center rounded-full border-4 border-white ${
          isFocused ? 'bg-textPrimary' : 'bg-primary'
        }`}
        style={{
          shadowColor: COLORS.primary,
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.35,
          shadowRadius: 10,
          elevation: 8
        }}
      >
        <Ionicons name='add' size={30} color={COLORS.white} />
      </View>
      <Text
        className={`mt-1 text-[11px] font-bold ${
          isFocused ? 'text-textPrimary' : 'text-textSecondary'
        }`}
      >
        Create
      </Text>
    </Pressable>
  )
})

export default function BottomTabBar ({ style, children, ...props }) {
  const insets = useSafeAreaInsets()

  return (
    <View
      {...props}
      className='absolute left-4 right-4 min-h-[72px] flex-row items-end justify-between rounded-[28px] border border-line bg-white px-2.5 py-2.5'
      style={[
        style,
        {
          bottom: Math.max(insets.bottom, 12),
          shadowColor: COLORS.black,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.12,
          shadowRadius: 16,
          elevation: 10
        }
      ]}
    >
      {children}
    </View>
  )
}
