import { Pressable, Share as NativeShare, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import { Bookmark, Heart, MessageCircle, Share } from 'lucide-react-native'
import Avatar from './ui/Avatar'

export default function PostCard ({ post, onLike, onSave }: { post: any, onLike: (post: any) => void, onSave: (post: any) => void }) {
  const router = useRouter()
  return (
    <View className='border-b border-line px-4 py-4'>
      <Pressable className='mb-3 flex-row items-center' onPress={() => router.push(`/profile/${post.author._id}`)}>
        <Avatar uri={post.author.profilepic} name={post.author.name} />
        <View className='ml-3'>
          <Text className='text-base font-semibold text-ink'>{post.author.name}</Text>
          <Text className='text-sm text-muted'>{post.author.headline || post.author.username}</Text>
        </View>
      </Pressable>
      <Pressable onPress={() => router.push(`/posts/${post.id}`)}>
        <Text className='mb-3 text-base leading-6 text-ink'>{post.body}</Text>
        {post.images?.[0] ? (
          <Image source={{ uri: post.images[0].url }} style={{ width: '100%', height: 220 }} contentFit='cover' />
        ) : null}
      </Pressable>
      <View className='mt-3 flex-row items-center'>
        <Pressable accessibilityLabel='Like post' onPress={() => onLike(post)} className='mr-5 min-h-[44px] flex-row items-center'>
          <Heart size={22} color='#000' fill={post.liked ? '#000' : 'transparent'} />
          <Text className='ml-2 text-sm text-ink'>{post.likeCount}</Text>
        </Pressable>
        <Pressable accessibilityLabel='Open comments' onPress={() => router.push(`/posts/${post.id}`)} className='mr-5 min-h-[44px] flex-row items-center'>
          <MessageCircle size={22} color='#000' />
          <Text className='ml-2 text-sm text-ink'>{post.commentCount}</Text>
        </Pressable>
        <Pressable accessibilityLabel='Save post' onPress={() => onSave(post)} className='mr-5 min-h-[44px] justify-center'>
          <Bookmark size={22} color='#000' fill={post.saved ? '#000' : 'transparent'} />
        </Pressable>
        <Pressable
          accessibilityLabel='Share post'
          onPress={() => NativeShare.share({ message: post.body })}
          className='min-h-[44px] justify-center'
        >
          <Share size={22} color='#000' />
        </Pressable>
      </View>
    </View>
  )
}
