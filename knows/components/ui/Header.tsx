import { type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Search } from 'lucide-react-native'
import Avatar from './Avatar'
import useAuthStore from '../../store/authStore'
import { palette } from '../../lib/theme'

type Props = {
  title: string
  showSearch?: boolean
  right?: ReactNode
}

export default function Header ({ title, showSearch = true, right }: Props) {
  const router = useRouter()
  const user = useAuthStore(state => state.user)

  return (
    <View className='min-h-[60px] flex-row items-center justify-between px-4 pb-1 pt-2'>
      <Text className='mr-2 flex-1 text-[28px] font-bold tracking-tight text-ink' numberOfLines={1}>{title}</Text>
      <View className='flex-row items-center'>
        {right}
        {showSearch ? (
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Search'
            onPress={() => router.push('/search')}
            className='mr-1 h-11 w-11 items-center justify-center rounded-full bg-fill'
          >
            <Search size={20} color={palette.ink} />
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Open profile'
          onPress={() => router.push(`/profile/${user?._id}`)}
          className='h-11 w-11 items-center justify-center'
        >
          <Avatar uri={user?.profilepic} name={user?.name} size={36} />
        </Pressable>
      </View>
    </View>
  )
}
