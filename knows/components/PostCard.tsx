import { Pressable, Share as NativeShare, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import { Bookmark, Heart, MessageCircle, Share } from 'lucide-react-native'
import Avatar from './ui/Avatar'
import { palette } from '../lib/theme'

export default function PostCard ({ post, onLike, onSave, flush }: { post: any, onLike: (post: any) => void, onSave: (post: any) => void, flush?: boolean }) {
  const router = useRouter()
  return (
    <View className={`${flush ? '' : 'mx-4'} mb-3 overflow-hidden rounded-[22px] bg-surface`}>
      <Pressable className='flex-row items-center px-4 pb-3 pt-4' onPress={() => router.push(`/profile/${post.author._id}`)}>
        <Avatar uri={post.author.profilepic} name={post.author.name} size={44} />
        <View className='ml-3 flex-1'>
          <Text className='text-base font-semibold text-ink'>{post.author.name}</Text>
          <Text className='text-sm text-muted' numberOfLines={1}>{post.author.headline || post.author.username}</Text>
        </View>
      </Pressable>
      <Pressable onPress={() => router.push(`/posts/${post.id}`)}>
        {post.body ? (
          <Text className='px-4 pb-3 text-[16px] leading-6 text-ink'>{post.body}</Text>
        ) : null}
        {post.images?.[0] ? (
          <View className='overflow-hidden'>
            <Image
              source={{ uri: post.images[0].url }}
              style={{ width: '100%', height: 240 }}
              contentFit='cover'
              accessibilityLabel='Post image'
            />
          </View>
        ) : null}
      </Pressable>
      <View className='flex-row items-center px-2 py-1'>
        <Pressable accessibilityRole='button' accessibilityLabel='Like post' onPress={() => onLike(post)} className='min-h-[44px] min-w-[44px] flex-row items-center px-2'>
          <Heart size={20} color={post.liked ? palette.like : palette.ink} fill={post.liked ? palette.like : 'transparent'} />
          <Text className='ml-2 text-sm text-ink'>{post.likeCount}</Text>
        </Pressable>
        <Pressable accessibilityRole='button' accessibilityLabel='Open comments' onPress={() => router.push(`/posts/${post.id}`)} className='min-h-[44px] min-w-[44px] flex-row items-center px-2'>
          <MessageCircle size={20} color={palette.ink} />
          <Text className='ml-2 text-sm text-ink'>{post.commentCount}</Text>
        </Pressable>
        <View className='flex-1' />
        <Pressable accessibilityRole='button' accessibilityLabel='Save post' onPress={() => onSave(post)} className='min-h-[44px] min-w-[44px] items-center justify-center'>
          <Bookmark size={20} color={palette.ink} fill={post.saved ? palette.ink : 'transparent'} />
        </Pressable>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Share post'
          onPress={() => NativeShare.share({ message: post.body })}
          className='min-h-[44px] min-w-[44px] items-center justify-center'
        >
          <Share size={20} color={palette.ink} />
        </Pressable>
      </View>
    </View>
  )
}
