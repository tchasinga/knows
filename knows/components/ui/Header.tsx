import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import Avatar from './Avatar'
import useAuthStore from '../../store/authStore'

export default function Header ({ title }: { title: string }) {
  const router = useRouter()
  const user = useAuthStore(state => state.user)

  return (
    <View className='min-h-[56px] flex-row items-center justify-between border-b border-line px-4'>
      <Text className='text-2xl font-bold text-ink'>{title}</Text>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel='Open profile'
        onPress={() => router.push(`/profile/${user?._id}`)}
        className='h-11 w-11 items-center justify-center'
      >
        <Avatar uri={user?.profilepic} name={user?.name} size={36} />
      </Pressable>
    </View>
  )
}
