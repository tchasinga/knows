import { useCallback, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { ChevronRight, Settings } from 'lucide-react-native'
import Avatar from '../../components/ui/Avatar'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import ScreenHeader from '../../components/ui/ScreenHeader'
import EmptyState from '../../components/ui/EmptyState'
import PostCard from '../../components/PostCard'
import { FeedSkeleton } from '../../components/ui/Skeleton'
import useAuthStore from '../../store/authStore'
import { apiGet, apiSend, uploadImage } from '../../lib/api/social'
import { pickCompressedImage } from '../../lib/media'
import { useToast } from '../../components/ui/Toast'
import { ContentColumn, useAppLayout } from '../../lib/layout'
import { palette } from '../../lib/theme'

function connectionLabel (count: number) {
  return count === 1 ? '1 connection' : `${count} connections`
}

function ActionRow ({
  label,
  onPress,
  danger,
  last
}: {
  label: string
  onPress: () => void
  danger?: boolean
  last?: boolean
}) {
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={label}
      onPress={onPress}
      className={`min-h-[56px] flex-row items-center px-4 ${last ? '' : 'border-b border-line'}`}
    >
      <Text className={`flex-1 text-base font-semibold ${danger ? 'text-danger' : 'text-ink'}`}>{label}</Text>
      <ChevronRight size={18} color={danger ? palette.danger : palette.muted} />
    </Pressable>
  )
}

export default function ProfileScreen () {
  const { id } = useLocalSearchParams()
  const token = useAuthStore(state => state.token)
  const me = useAuthStore(state => state.user)
  const logout = useAuthStore(state => state.logout)
  const refreshMe = useAuthStore(state => state.refreshMe)
  const router = useRouter()
  const show = useToast(state => state.show)
  const { isRegular } = useAppLayout()
  const [profile, setProfile] = useState<any>(null)
  const [posts, setPosts] = useState<any[]>([])
  const [editing, setEditing] = useState(false)
  const [headline, setHeadline] = useState('')
  const [bio, setBio] = useState('')
  const [skills, setSkills] = useState('')
  const [experienceTitle, setExperienceTitle] = useState('')
  const [experienceCompany, setExperienceCompany] = useState('')

  const load = useCallback(async () => {
    if (!token || !id) return
    const [profilePayload, postsPayload] = await Promise.all([
      apiGet(`/api/v1/users/${id}`, token),
      apiGet(`/api/v1/users/${id}/posts`, token)
    ])
    setProfile(profilePayload.data)
    setPosts(postsPayload.data || [])
    setHeadline(profilePayload.data.headline || '')
    setBio(profilePayload.data.bio || '')
    setSkills((profilePayload.data.skills || []).map((item: { name: string }) => item.name).join(', '))
    setExperienceTitle(profilePayload.data.experiences?.[0]?.title || '')
    setExperienceCompany(profilePayload.data.experiences?.[0]?.company || '')
  }, [id, token])

  useFocusEffect(useCallback(() => {
    load().catch(error => show(error.message))
  }, [load, show]))

  if (!profile) {
    return (
      <View className='flex-1 bg-canvas'>
        <ContentColumn maxWidth={760}>
          <ScreenHeader title='Profile' />
          <FeedSkeleton />
        </ContentColumn>
      </View>
    )
  }

  const isSelf = profile._id === me?._id
  const skillList: string[] = (profile.skills || []).map((item: { name: string }) => item.name)
  const interestList: string[] = (profile.interests || []).map((item: { name: string }) => item.name)
  const experience = profile.experiences?.[0]
  const chips = [...interestList, ...skillList.filter(skill => !interestList.includes(skill))]

  const onLike = async (post: any) => {
    const previous = posts
    setPosts(current => current.map(item => item.id === post.id ? { ...item, liked: !item.liked, likeCount: item.liked ? item.likeCount - 1 : item.likeCount + 1 } : item))
    try {
      const updated = await apiSend(`/api/v1/posts/${post.id}/likes`, token, post.liked ? 'DELETE' : 'POST')
      setPosts(current => current.map(item => item.id === post.id ? updated : item))
    } catch (error) {
      setPosts(previous)
      show(error instanceof Error ? error.message : 'Could not update like')
    }
  }

  const onSave = async (post: any) => {
    try {
      await apiSend(`/api/v1/posts/${post.id}/save`, token, post.saved ? 'DELETE' : 'POST')
      setPosts(current => current.map(item => item.id === post.id ? { ...item, saved: !item.saved } : item))
    } catch (error) {
      show(error instanceof Error ? error.message : 'Could not save post')
    }
  }

  return (
    <View className='flex-1 bg-canvas'>
      <ContentColumn maxWidth={760}>
        <ScreenHeader
          title={isSelf ? 'Your profile' : 'Profile'}
          right={isSelf ? (
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Settings'
              onPress={() => router.push('/settings')}
              className='h-11 w-11 items-center justify-center rounded-full bg-fill'
            >
              <Settings size={18} color={palette.ink} />
            </Pressable>
          ) : null}
        />
        <ScrollView
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: isRegular ? 24 : 16, paddingBottom: 48 }}
        >
          <View className='mb-4 overflow-hidden rounded-[28px] bg-surface'>
            <View className='h-24 bg-accentSoft' />
            <View className='items-center px-5 pb-6' style={{ marginTop: -44 }}>
              <View className='rounded-full border-4 border-surface bg-surface'>
                <Avatar uri={profile.profilepic} name={profile.name} size={88} />
              </View>
              <Text className='mt-3 text-[28px] font-bold tracking-tight text-ink'>{profile.name}</Text>
              <Text className='mt-1 text-base text-muted'>{profile.username ? `@${profile.username}` : 'No username yet'}</Text>
              {profile.headline ? (
                <Text className='mt-3 text-center text-base font-semibold text-ink'>{profile.headline}</Text>
              ) : null}
              {profile.bio ? (
                <Text className='mt-2 text-center text-[15px] leading-6 text-muted'>{profile.bio}</Text>
              ) : (
                <Text className='mt-2 text-center text-[15px] leading-6 text-disabled'>
                  {isSelf ? 'Add a short bio so people know what you do.' : 'No bio yet.'}
                </Text>
              )}
              {experience?.title ? (
                <Text className='mt-3 text-center text-sm text-muted'>
                  {experience.title}{experience.company ? ` · ${experience.company}` : ''}
                </Text>
              ) : null}

              <View className='mt-5 w-full flex-row rounded-[20px] bg-canvas px-2 py-3'>
                <View className='flex-1 items-center'>
                  <Text className='text-lg font-bold text-ink'>{profile.connectionCount || 0}</Text>
                  <Text className='mt-0.5 text-xs font-medium text-muted'>{connectionLabel(profile.connectionCount || 0).replace(/^\d+\s/, '')}</Text>
                </View>
                <View className='w-px bg-line' />
                <View className='flex-1 items-center'>
                  <Text className='text-lg font-bold text-ink'>{posts.length}</Text>
                  <Text className='mt-0.5 text-xs font-medium text-muted'>{posts.length === 1 ? 'post' : 'posts'}</Text>
                </View>
              </View>

              {chips.length > 0 ? (
                <View className='mt-4 flex-row flex-wrap justify-center'>
                  {chips.map(chip => (
                    <View key={chip} className='mb-2 mr-2 rounded-full bg-fill px-3 py-2'>
                      <Text className='text-sm font-medium text-ink'>{chip}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </View>

          {isSelf ? (
            <View className='mb-6'>
              {editing ? (
                <View className='mb-3 rounded-[22px] bg-surface p-4'>
                  <Input label='Headline' value={headline} onChangeText={setHeadline} autoCapitalize='sentences' />
                  <Input label='Bio' value={bio} onChangeText={setBio} multiline autoCapitalize='sentences' />
                  <Input label='Skills' value={skills} onChangeText={setSkills} placeholder='Design, Research' autoCapitalize='words' />
                  <Input label='Experience title' value={experienceTitle} onChangeText={setExperienceTitle} autoCapitalize='words' />
                  <Input label='Company' value={experienceCompany} onChangeText={setExperienceCompany} autoCapitalize='words' />
                  <Button label='Save' onPress={async () => {
                    try {
                      await apiSend('/api/v1/me', token, 'PATCH', {
                        headline,
                        bio,
                        skills: skills.split(',').map(item => item.trim()).filter(Boolean),
                        experiences: experienceTitle && experienceCompany
                          ? [{ title: experienceTitle, company: experienceCompany }]
                          : []
                      })
                      await refreshMe()
                      setEditing(false)
                      load()
                    } catch (error) { show(error instanceof Error ? error.message : 'Save failed') }
                  }} />
                  <View className='h-3' />
                  <Button label='Cancel' variant='secondary' onPress={() => setEditing(false)} />
                </View>
              ) : (
                <View className={`mb-3 ${isRegular ? 'flex-row' : ''}`}>
                  <View className={isRegular ? 'mr-3 flex-1' : 'mb-3'}>
                    <Button label='Edit profile' onPress={() => setEditing(true)} />
                  </View>
                  <View className={isRegular ? 'flex-1' : ''}>
                    <Button label='Change photo' variant='secondary' onPress={async () => {
                      try {
                        const uri = await pickCompressedImage()
                        if (!uri) return
                        const uploaded = await uploadImage(token, uri, 'avatars')
                        await apiSend('/api/v1/me', token, 'PATCH', { profilepic: uploaded.url })
                        await refreshMe()
                        load()
                      } catch (error) { show(error instanceof Error ? error.message : 'Photo update failed') }
                    }} />
                  </View>
                </View>
              )}
              <View className='overflow-hidden rounded-[22px] bg-surface'>
                <ActionRow label='Settings' onPress={() => router.push('/settings')} />
                <ActionRow label='Log out' danger last onPress={logout} />
              </View>
            </View>
          ) : (
            <View className='mb-6'>
              <Button label={profile.isConnected ? 'Message' : 'Connect'} onPress={async () => {
                try {
                  if (profile.isConnected) {
                    const conversation = await apiSend('/api/v1/conversations', token, 'POST', { userId: profile._id })
                    router.push(`/messages/${(conversation as { id: string }).id}`)
                  } else {
                    await apiSend('/api/v1/connections/requests', token, 'POST', { recipientId: profile._id })
                    show('Request sent')
                  }
                } catch (error) { show(error instanceof Error ? error.message : 'Action failed') }
              }} />
              <View className='mt-3 overflow-hidden rounded-[22px] bg-surface'>
                <ActionRow label='Mute' onPress={async () => {
                  try { await apiSend(`/api/v1/users/${profile._id}/mute`, token, 'POST'); show('Muted') } catch (error) { show(error instanceof Error ? error.message : 'Mute failed') }
                }} />
                <ActionRow label='Block' danger last onPress={async () => {
                  try { await apiSend(`/api/v1/users/${profile._id}/block`, token, 'POST'); router.back() } catch (error) { show(error instanceof Error ? error.message : 'Block failed') }
                }} />
              </View>
            </View>
          )}

          <Text className='mb-3 px-1 text-sm font-semibold uppercase tracking-wide text-muted'>Posts</Text>
          {posts.length === 0 ? (
            <EmptyState
              title='No posts yet'
              body={isSelf ? 'Share something with your network.' : 'This person has not posted yet.'}
            />
          ) : (
            posts.map(post => (
              <PostCard key={post.id} post={post} onLike={onLike} onSave={onSave} flush />
            ))
          )}
        </ScrollView>
      </ContentColumn>
    </View>
  )
}
