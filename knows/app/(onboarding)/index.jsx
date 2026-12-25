import { useEffect, useMemo, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import Chip from '../../components/ui/Chip'
import Sheet from '../../components/ui/Sheet'
import ListItem from '../../components/ui/ListItem'
import useAuthStore from '../../store/authStore'
import { apiGet, apiSend } from '../../lib/api/social'
import { useToast } from '../../components/ui/Toast'

export default function Onboarding () {
  const token = useAuthStore(state => state.token)
  const refreshMe = useAuthStore(state => state.refreshMe)
  const router = useRouter()
  const show = useToast(state => state.show)
  const [step, setStep] = useState(0)
  const [username, setUsername] = useState('')
  const [headline, setHeadline] = useState('')
  const [bio, setBio] = useState('')
  const [verifyToken, setVerifyToken] = useState('')
  const [categories, setCategories] = useState([])
  const [selected, setSelected] = useState([])
  const [query, setQuery] = useState('')
  const [sheet, setSheet] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!token) return
    apiGet('/api/v1/interests', token).then(payload => setCategories(payload.data)).catch(error => show(error.message))
  }, [token, show])

  const interests = useMemo(() => {
    return categories.flatMap(category =>
      category.interests
        .filter(item => item.name.toLowerCase().includes(query.toLowerCase()))
        .map(item => ({ ...item, category: category.name }))
    )
  }, [categories, query])

  const saveProfile = async () => {
    setLoading(true)
    try {
      await apiSend('/api/v1/me', token, 'PATCH', { username, headline, bio })
      setStep(2)
    } catch (error) {
      show(error.message)
    } finally {
      setLoading(false)
    }
  }

  const saveInterests = async () => {
    setLoading(true)
    try {
      await apiSend('/api/v1/me/interests', token, 'PUT', { interestIds: selected })
      const payload = await apiGet('/api/v1/suggestions', token)
      setSuggestions(payload.data)
      setStep(3)
    } catch (error) {
      show(error.message)
    } finally {
      setLoading(false)
    }
  }

  const finish = async () => {
    setLoading(true)
    try {
      await apiSend('/api/v1/me/onboarding', token, 'PATCH', { username, headline, bio, interestIds: selected })
      await refreshMe()
      router.replace('/(tabs)')
    } catch (error) {
      show(error.message)
    } finally {
      setLoading(false)
    }
  }

  const verify = async () => {
    try {
      await apiSend('/api/v1/auth/verify-email', null, 'POST', { token: verifyToken.trim() })
      await refreshMe()
      show('Email verified')
      setStep(1)
    } catch (error) {
      show(error.message)
    }
  }

  return (
    <ScrollView className='flex-1 bg-paper' contentContainerStyle={{ padding: 24, paddingBottom: 48 }}>
      <Text className='mb-2 text-3xl font-bold text-ink'>Set up your profile</Text>
      <Text className='mb-6 text-muted'>Step {step + 1} of 4</Text>

      {step === 0 && (
        <View>
          <Text className='mb-4 text-base text-ink'>Enter the verification token from your email. You can skip and verify later.</Text>
          <Input label='Verification token' value={verifyToken} onChangeText={setVerifyToken} />
          <Button label='Verify email' onPress={verify} />
          <View className='h-3' />
          <Button label='Skip for now' variant='secondary' onPress={() => setStep(1)} />
        </View>
      )}

      {step === 1 && (
        <View>
          <Input label='Username' value={username} onChangeText={setUsername} placeholder='lowercase_name' />
          <Input label='Headline' value={headline} onChangeText={setHeadline} placeholder='Product designer' autoCapitalize='sentences' />
          <Input label='Bio' value={bio} onChangeText={setBio} placeholder='A short introduction' multiline autoCapitalize='sentences' />
          <Button label='Continue' onPress={saveProfile} loading={loading} />
        </View>
      )}

      {step === 2 && (
        <View>
          <Text className='mb-4 text-base text-ink'>{selected.length} interests selected</Text>
          <Button label='Choose interests' onPress={() => setSheet(true)} />
          <View className='h-3' />
          <Button label='Continue' onPress={saveInterests} loading={loading} />
          <Sheet visible={sheet} title='Interests' onClose={() => setSheet(false)}>
            <Input label='Search' value={query} onChangeText={setQuery} />
            <View className='flex-row flex-wrap'>
              {interests.map(item => (
                <Chip
                  key={item.id}
                  label={item.name}
                  selected={selected.includes(item.id)}
                  onPress={() => setSelected(current => current.includes(item.id) ? current.filter(id => id !== item.id) : [...current, item.id])}
                />
              ))}
            </View>
            <Button label='Clear' variant='secondary' onPress={() => setSelected([])} />
            <View className='h-3' />
            <Button label='Apply' onPress={() => setSheet(false)} />
          </Sheet>
        </View>
      )}

      {step === 3 && (
        <View>
          <Text className='mb-4 text-base text-ink'>People you may know</Text>
          {suggestions.length === 0 ? (
            <Text className='mb-6 text-muted'>No suggestions yet. You can connect with people later from Network.</Text>
          ) : suggestions.map(person => (
            <ListItem
              key={person._id}
              title={person.name}
              subtitle={person.headline || person.username}
              image={person.profilepic}
              onPress={() => router.push(`/profile/${person._id}`)}
            />
          ))}
          <Button label='Finish' onPress={finish} loading={loading} />
        </View>
      )}
    </ScrollView>
  )
}
