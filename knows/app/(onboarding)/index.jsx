import { useEffect, useMemo, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import Chip from '../../components/ui/Chip'
import ListItem from '../../components/ui/ListItem'
import useAuthStore from '../../store/authStore'
import { apiGet, apiSend } from '../../lib/api/social'
import { useToast } from '../../components/ui/Toast'

const STEPS = ['Profile', 'Interests', 'People']

const emptyProgress = () => ({
  step: 0,
  username: '',
  headline: '',
  bio: '',
  selected: [],
  query: '',
  suggestions: [],
  requested: []
})

let cachedProgress = { userId: null, ...emptyProgress() }

function progressFor (userId) {
  if (!userId || cachedProgress.userId !== userId) return emptyProgress()
  return cachedProgress
}

export default function Onboarding () {
  const token = useAuthStore(state => state.token)
  const userId = useAuthStore(state => state.user?._id)
  const refreshMe = useAuthStore(state => state.refreshMe)
  const router = useRouter()
  const show = useToast(state => state.show)
  const restored = progressFor(userId)
  const [step, setStep] = useState(restored.step)
  const [username, setUsername] = useState(restored.username)
  const [headline, setHeadline] = useState(restored.headline)
  const [bio, setBio] = useState(restored.bio)
  const [categories, setCategories] = useState([])
  const [selected, setSelected] = useState(restored.selected)
  const [query, setQuery] = useState(restored.query)
  const [suggestions, setSuggestions] = useState(restored.suggestions)
  const [requested, setRequested] = useState(restored.requested)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!userId) return
    cachedProgress = { userId, step, username, headline, bio, selected, query, suggestions, requested }
  }, [userId, step, username, headline, bio, selected, query, suggestions, requested])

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
      setStep(1)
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
      setStep(2)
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
      cachedProgress = { userId: null, ...emptyProgress() }
      await refreshMe()
      router.replace('/(tabs)')
    } catch (error) {
      show(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScrollView className='flex-1 bg-canvas' keyboardShouldPersistTaps='handled' showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingBottom: 48, width: '100%', maxWidth: 680, alignSelf: 'center' }}>
      <Text className='mb-2 text-[32px] font-bold tracking-tight text-ink'>Set up your profile</Text>
      <Text className='mb-5 text-base text-muted'>Step {step + 1} of 3 · {STEPS[step]}</Text>
      <View className='mb-8 flex-row'>
        {STEPS.map((label, index) => (
          <View key={label} className={`mr-2 h-1.5 flex-1 rounded-full ${index <= step ? 'bg-ink' : 'bg-fill'}`} />
        ))}
      </View>

      {step === 0 && (
        <View>
          <Input label='Username' value={username} onChangeText={setUsername} placeholder='lowercase_name' />
          <Input label='Headline' value={headline} onChangeText={setHeadline} placeholder='Product designer' autoCapitalize='sentences' />
          <Input label='Bio' value={bio} onChangeText={setBio} placeholder='A short introduction' multiline autoCapitalize='sentences' />
          <Button label='Continue' onPress={saveProfile} loading={loading} />
        </View>
      )}

      {step === 1 && (
        <View>
          <Text className='mb-4 text-base text-ink'>
            {selected.length} {selected.length === 1 ? 'interest' : 'interests'} selected
          </Text>
          <Input label='Search' value={query} onChangeText={setQuery} placeholder='Find an interest' />
          <View className='mb-4 flex-row flex-wrap'>
            {interests.map(item => (
              <Chip
                key={item.id}
                label={item.name}
                selected={selected.includes(item.id)}
                onPress={() => setSelected(current => current.includes(item.id) ? current.filter(id => id !== item.id) : [...current, item.id])}
              />
            ))}
          </View>
          {interests.length === 0 ? (
            <Text className='mb-4 text-base text-muted'>No interests match that search.</Text>
          ) : null}
          {selected.length > 0 ? (
            <View className='mb-3'>
              <Button label='Clear' variant='secondary' onPress={() => setSelected([])} />
            </View>
          ) : null}
          <Button label='Continue' onPress={saveInterests} loading={loading} />
        </View>
      )}

      {step === 2 && (
        <View>
          <Text className='mb-4 text-base text-ink'>People you may know</Text>
          {suggestions.length === 0 ? (
            <View className='mb-6 rounded-[22px] bg-surface px-4 py-5'>
              <Text className='text-base leading-6 text-muted'>No suggestions yet. You can connect with people later from Network.</Text>
            </View>
          ) : suggestions.map(person => {
            const sent = requested.includes(person._id)
            return (
              <ListItem
                key={person._id}
                title={person.name}
                subtitle={person.headline || person.username}
                image={person.profilepic}
                flush
                right={(
                  <Button
                    size='sm'
                    fullWidth={false}
                    label={sent ? 'Requested' : 'Connect'}
                    variant={sent ? 'secondary' : 'primary'}
                    disabled={sent}
                    onPress={async () => {
                      try {
                        await apiSend('/api/v1/connections/requests', token, 'POST', { recipientId: person._id })
                        setRequested(current => current.includes(person._id) ? current : [...current, person._id])
                        show('Request sent')
                      } catch (error) {
                        show(error.message)
                      }
                    }}
                  />
                )}
              />
            )
          })}
          <View className='mt-4'>
            <Button label='Finish' onPress={finish} loading={loading} />
          </View>
        </View>
      )}
    </ScrollView>
  )
}
