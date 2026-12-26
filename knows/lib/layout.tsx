import { createContext, useContext, type ReactNode } from 'react'
import { View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

type LayoutValue = {
  contentWidth: number
  isRegular: boolean
  gridColumns: number
}

const LayoutContext = createContext<LayoutValue>({
  contentWidth: 390,
  isRegular: false,
  gridColumns: 2
})

export function LayoutProvider ({
  contentWidth,
  children
}: {
  contentWidth: number
  children: ReactNode
}) {
  const isRegular = contentWidth >= 700
  const gridColumns = contentWidth >= 980 ? 4 : contentWidth >= 700 ? 3 : 2

  return (
    <LayoutContext.Provider value={{ contentWidth, isRegular, gridColumns }}>
      {children}
    </LayoutContext.Provider>
  )
}

export function useAppLayout () {
  return useContext(LayoutContext)
}

export function useWindowLayout () {
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  return {
    width,
    height,
    insets,
    contentWidth: Math.max(0, width - insets.left - insets.right)
  }
}

export function ContentColumn ({
  children,
  maxWidth = 720
}: {
  children: ReactNode
  maxWidth?: number
}) {
  const { isRegular } = useAppLayout()

  return (
    <View
      className='flex-1'
      style={{
        width: '100%',
        alignSelf: 'center',
        maxWidth: isRegular ? maxWidth : undefined
      }}
    >
      {children}
    </View>
  )
}
