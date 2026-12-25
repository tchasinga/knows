import { View } from 'react-native'

type Props = {
  height?: number
  width?: number | string
  radius?: number
}

export default function Skeleton ({ height = 16, width = '100%', radius = 12 }: Props) {
  return <View className='mb-3 bg-fill' style={{ height, width, borderRadius: radius }} />
}

export function FeedSkeleton () {
  return (
    <View className='px-4 pt-2'>
      {[0, 1].map(item => (
        <View key={item} className='mb-4 rounded-[22px] bg-surface p-4'>
          <View className='mb-4 flex-row items-center'>
            <Skeleton height={44} width={44} radius={22} />
            <View className='ml-3 flex-1'>
              <Skeleton height={14} width='46%' />
              <Skeleton height={12} width='32%' />
            </View>
          </View>
          <Skeleton height={14} />
          <Skeleton height={14} width='78%' />
          <Skeleton height={180} radius={16} />
        </View>
      ))}
    </View>
  )
}

export function ListSkeleton () {
  return (
    <View className='px-4 pt-3'>
      {[0, 1, 2, 3, 4].map(item => (
        <View key={item} className='mb-3 flex-row items-center rounded-[20px] bg-surface px-3 py-3'>
          <Skeleton height={48} width={48} radius={24} />
          <View className='ml-3 flex-1'>
            <Skeleton height={14} width='52%' />
            <Skeleton height={12} width='36%' />
          </View>
        </View>
      ))}
    </View>
  )
}
