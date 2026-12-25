import { View } from 'react-native'

export default function Skeleton ({ height = 16, width = '100%' }: { height?: number, width?: number | string }) {
  return <View className='mb-3 bg-line' style={{ height, width }} />
}
