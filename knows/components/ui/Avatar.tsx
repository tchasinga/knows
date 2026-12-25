import { Text, View } from 'react-native'
import { Image } from 'expo-image'

type Props = {
  uri?: string | null
  name?: string | null
  size?: number
}

export default function Avatar ({ uri, name, size = 44 }: Props) {
  const initial = (name || '?').trim().charAt(0).toUpperCase()
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        contentFit='cover'
        accessibilityLabel={name || 'Avatar'}
      />
    )
  }

  return (
    <View
      className='items-center justify-center bg-accentSoft'
      style={{ width: size, height: size, borderRadius: size / 2 }}
    >
      <Text className='font-semibold text-accent' style={{ fontSize: Math.max(14, size * 0.38) }}>{initial}</Text>
    </View>
  )
}
