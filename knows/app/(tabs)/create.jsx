import { useState } from 'react'
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ImagePlus } from 'lucide-react-native'
import Header from '../../components/ui/Header'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import useAuthStore from '../../store/authStore'
import { apiSend, uploadImage } from '../../lib/api/social'
import { pickCompressedImage } from '../../lib/media'
import { useToast } from '../../components/ui/Toast'
import { palette } from '../../lib/theme'
import { ContentColumn } from '../../lib/layout'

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

  const pickImage = async () => {
    try {
      const uri = await pickCompressedImage()
      if (uri) setImageUri(uri)
    } catch (error) {
      show(error.message)
    }
  }

  return (
    <KeyboardAvoidingView className='flex-1 bg-canvas' behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ContentColumn maxWidth={680}>
      <Header title='Create' showSearch={false} />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 148 }}
        keyboardShouldPersistTaps='handled'
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
      >
        <View className='rounded-[22px] bg-surface p-4'>
          <Input label='Post' value={body} onChangeText={setBody} placeholder='Share an update' multiline autoCapitalize='sentences' />
          {imageUri ? (
            <View className='mb-4 overflow-hidden rounded-2xl'>
              <Image source={{ uri: imageUri }} style={{ width: '100%', height: 220 }} resizeMode='cover' />
            </View>
          ) : (
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Add image'
              onPress={pickImage}
              className='mb-4 min-h-[120px] items-center justify-center rounded-2xl bg-fill'
            >
              <ImagePlus size={28} color={palette.muted} />
              <Text className='mt-2 text-sm font-medium text-muted'>Add a photo</Text>
            </Pressable>
          )}
          {imageUri ? (
            <View className='mb-3'>
              <Button label='Change image' variant='secondary' onPress={pickImage} />
            </View>
          ) : null}
          <Button label='Publish' onPress={submit} loading={loading} />
        </View>
        <Text className='mt-4 px-1 text-sm leading-5 text-muted'>Photos are optional and compressed before upload.</Text>
      </ScrollView>
      </ContentColumn>
    </KeyboardAvoidingView>
  )
}
