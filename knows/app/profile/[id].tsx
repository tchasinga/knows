import { useCallback, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import Avatar from '../../components/ui/Avatar'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import useAuthStore from '../../store/authStore'
import { apiGet, apiSend, uploadImage } from '../../lib/api/social'
import { pickCompressedImage } from '../../lib/media'
import { useToast } from '../../components/ui/Toast'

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
    return <View className='flex-1 bg-paper' />
  }

  const isSelf = profile._id === me?._id

  return (
    <ScrollView className='flex-1 bg-paper' contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
      <View className='mb-4 flex-row items-center'>
        <Avatar uri={profile.profilepic} name={profile.name} size={72} />
        <View className='ml-4 flex-1'>
          <Text className='text-2xl font-bold text-ink'>{profile.name}</Text>
          <Text className='text-muted'>{profile.username ? `@${profile.username}` : 'No username yet'}</Text>
          <Text className='mt-1 text-sm text-ink'>{profile.connectionCount} connections</Text>
        </View>
      </View>
      <Text className='mb-2 text-base font-semibold text-ink'>{profile.headline}</Text>
      <Text className='mb-4 text-base leading-6 text-ink'>{profile.bio}</Text>

      {isSelf ? (
        <View>
          {editing ? (
            <View>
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
  )
}
