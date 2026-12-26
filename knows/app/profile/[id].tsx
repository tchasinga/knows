import { useCallback, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import Avatar from '../../components/ui/Avatar'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import ScreenHeader from '../../components/ui/ScreenHeader'
import { FeedSkeleton } from '../../components/ui/Skeleton'
import useAuthStore from '../../store/authStore'
import { apiGet, apiSend, uploadImage } from '../../lib/api/social'
import { pickCompressedImage } from '../../lib/media'
import { useToast } from '../../components/ui/Toast'
import { ContentColumn } from '../../lib/layout'

export default function ProfileScreen () {
  const { id } = useLocalSearchParams()
  const token = useAuthStore(state => state.token)
  const me = useAuthStore(state => state.user)
  const logout = useAuthStore(state => state.logout)
  const refreshMe = useAuthStore(state => state.refreshMe)
  const router = useRouter()
  const show = useToast(state => state.show)
  const [profile, setProfile] = useState<any>(null)
  const [editing, setEditing] = useState(false)
  const [headline, setHeadline] = useState('')
  const [bio, setBio] = useState('')
  const [skills, setSkills] = useState('')
  const [experienceTitle, setExperienceTitle] = useState('')
  const [experienceCompany, setExperienceCompany] = useState('')

  const load = useCallback(async () => {
    if (!token || !id) return
    const payload = await apiGet(`/api/v1/users/${id}`, token)
    setProfile(payload.data)
    setHeadline(payload.data.headline || '')
    setBio(payload.data.bio || '')
    setSkills((payload.data.skills || []).map((item: { name: string }) => item.name).join(', '))
    setExperienceTitle(payload.data.experiences?.[0]?.title || '')
    setExperienceCompany(payload.data.experiences?.[0]?.company || '')
  }, [id, token])

  useFocusEffect(useCallback(() => {
    load().catch(error => show(error.message))
  }, [load, show]))

  if (!profile) {
    return (
      <View className='flex-1 bg-canvas'>
        <ContentColumn maxWidth={680}>
        <ScreenHeader title='Profile' />
        <FeedSkeleton />
        </ContentColumn>
      </View>
    )
  }

  const isSelf = profile._id === me?._id
  const skillList: string[] = (profile.skills || []).map((item: { name: string }) => item.name)

  return (
    <View className='flex-1 bg-canvas'>
      <ContentColumn maxWidth={680}>
      <ScreenHeader title={isSelf ? 'Your profile' : 'Profile'} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
        <View className='mb-4 items-center rounded-[22px] bg-surface px-5 py-6'>
          <Avatar uri={profile.profilepic} name={profile.name} size={88} />
          <Text className='mt-4 text-2xl font-bold text-ink'>{profile.name}</Text>
          <Text className='mt-1 text-muted'>{profile.username ? `@${profile.username}` : 'No username yet'}</Text>
          <Text className='mt-2 text-sm font-medium text-ink'>{profile.connectionCount} connections</Text>
          {profile.headline ? <Text className='mt-3 text-center text-base font-semibold text-ink'>{profile.headline}</Text> : null}
          {profile.bio ? <Text className='mt-2 text-center text-base leading-6 text-muted'>{profile.bio}</Text> : null}
          {skillList.length > 0 ? (
            <View className='mt-4 flex-row flex-wrap justify-center'>
              {skillList.map(skill => (
                <View key={skill} className='mb-2 mr-2 rounded-full bg-fill px-3 py-2'>
                  <Text className='text-sm text-ink'>{skill}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {isSelf ? (
          <View>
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
              </View>
            ) : (
              <Button label='Edit profile' onPress={() => setEditing(true)} />
            )}
            <View className='h-3' />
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
            <View className='h-3' />
            <Button label='Settings' variant='secondary' onPress={() => router.push('/settings')} />
            <View className='h-3' />
            <Button label='Log out' variant='secondary' onPress={logout} />
          </View>
        ) : (
          <View>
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
            <View className='h-3' />
            <Button label='Mute' variant='secondary' onPress={async () => {
              try { await apiSend(`/api/v1/users/${profile._id}/mute`, token, 'POST'); show('Muted') } catch (error) { show(error instanceof Error ? error.message : 'Mute failed') }
            }} />
            <View className='h-3' />
            <Button label='Block' variant='danger' onPress={async () => {
              try { await apiSend(`/api/v1/users/${profile._id}/block`, token, 'POST'); router.back() } catch (error) { show(error instanceof Error ? error.message : 'Block failed') }
            }} />
          </View>
        )}
      </ScrollView>
      </ContentColumn>
    </View>
  )
}
