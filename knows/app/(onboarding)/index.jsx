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

const STEPS = ['Profile', 'Interests', 'People']

export default function Onboarding () {
  const token = useAuthStore(state => state.token)
  const refreshMe = useAuthStore(state => state.refreshMe)
  const router = useRouter()
  const show = useToast(state => state.show)
  const [step, setStep] = useState(0)
  const [username, setUsername] = useState('')
  const [headline, setHeadline] = useState('')
  const [bio, setBio] = useState('')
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

  const selectedNames = useMemo(() => {
    const lookup = new Map(interests.concat(
      categories.flatMap(category => category.interests)
    ).map(item => [item.id, item.name]))
    return selected.map(id => lookup.get(id)).filter(Boolean)
  }, [categories, interests, selected])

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
      await refreshMe()
      router.replace('/(tabs)')
    } catch (error) {
      show(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScrollView className='flex-1 bg-canvas' contentContainerStyle={{ padding: 24, paddingBottom: 48 }}>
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
          <Text className='mb-4 text-base text-ink'>{selected.length} interests selected</Text>
          {selectedNames.length > 0 ? (
            <View className='mb-4 flex-row flex-wrap'>
              {selectedNames.map(name => (
                <Chip key={name} label={name} selected />
              ))}
            </View>
          ) : null}
          <Button label='Choose interests' variant='secondary' onPress={() => setSheet(true)} />
          <View className='h-3' />
          <Button label='Continue' onPress={saveInterests} loading={loading} />
          <Sheet visible={sheet} title='Interests' onClose={() => setSheet(false)}>
            <Input label='Search' value={query} onChangeText={setQuery} placeholder='Find an interest' />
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

      {step === 2 && (
        <View>
          <Text className='mb-4 text-base text-ink'>People you may know</Text>
          {suggestions.length === 0 ? (
            <View className='mb-6 rounded-[22px] bg-surface px-4 py-5'>
              <Text className='text-base leading-6 text-muted'>No suggestions yet. You can connect with people later from Network.</Text>
            </View>
          ) : suggestions.map(person => (
            <ListItem
              key={person._id}
              title={person.name}
              subtitle={person.headline || person.username}
              image={person.profilepic}
              flush
              onPress={() => router.push(`/profile/${person._id}`)}
            />
          ))}
          <View className='mt-4'>
            <Button label='Finish' onPress={finish} loading={loading} />
          </View>
        </View>
      )}
    </ScrollView>
  )
}
