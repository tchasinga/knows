import { useState } from 'react'
import { Image, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import Header from '../../components/ui/Header'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import useAuthStore from '../../store/authStore'
import { apiSend, uploadImage } from '../../lib/api/social'
import { pickCompressedImage } from '../../lib/media'
import { useToast } from '../../components/ui/Toast'

export default function Create () {
  const token = useAuthStore(state => state.token)
  const router = useRouter()
  const show = useToast(state => state.show)
  const [body, setBody] = useState('')
  const [imageUri, setImageUri] = useState(null)
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    setLoading(true)
    try {
      const imageUrls = []
      if (imageUri) {
        const uploaded = await uploadImage(token, imageUri, 'posts')
        imageUrls.push(uploaded.url)
      }
      await apiSend('/api/v1/posts', token, 'POST', { body, imageUrls })
      setBody('')
      setImageUri(null)
      router.replace('/')
    } catch (error) {
      show(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView className='flex-1 bg-paper' behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header title='Create' />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <Input label='Post' value={body} onChangeText={setBody} placeholder='Share an update' multiline autoCapitalize='sentences' />
        {imageUri ? <Image source={{ uri: imageUri }} style={{ width: '100%', height: 220, marginBottom: 16 }} /> : null}
        <Button label={imageUri ? 'Change image' : 'Add image'} variant='secondary' onPress={async () => {
          try {
            const uri = await pickCompressedImage()
            if (uri) setImageUri(uri)
          } catch (error) {
            show(error.message)
          }
        }} />
        <View className='h-3' />
        <Button label='Publish' onPress={submit} loading={loading} />
        <Text className='mt-4 text-sm text-muted'>Images are compressed on device, then uploaded by the API.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
