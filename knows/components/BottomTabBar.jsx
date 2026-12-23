import { forwardRef } from 'react'
import { Pressable, Text, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import COLORS from '../constant/colors'
import styles from '../assets/styles/tabs.styles'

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
      style={({ pressed }) => [
        props.style,
        styles.tabItem,
        isFocused && styles.tabItemActive,
        pressed && styles.pressed
      ]}
    >
      <Ionicons
        name={isFocused ? activeIcon : icon}
        size={22}
        color={isFocused ? COLORS.primary : COLORS.textSecondary}
      />
      <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>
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
      style={({ pressed }) => [
        props.style,
        styles.createSlot,
        pressed && styles.pressed
      ]}
    >
      <View style={[styles.createButton, isFocused && styles.createButtonActive]}>
        <Ionicons name='add' size={30} color={COLORS.white} />
      </View>
      <Text style={[styles.createLabel, isFocused && styles.createLabelActive]}>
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
      style={[
        style,
        styles.bar,
        { bottom: Math.max(insets.bottom, 12) }
      ]}
    >
      {children}
    </View>
  )
}
