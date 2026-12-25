import { useState, useCallback } from 'react'
import {
  View,
  Text,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator
} from 'react-native'
import { useRouter } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import COLORS from '../../constant/colors'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { File } from 'expo-file-system'
import useAuthStore from '../../store/authStore.js'
import { createBook } from '../../lib/api/books'
import { ApiError } from '../../lib/api/errors'

export default function Create () {
  const [title, setTitle] = useState('')
  const [caption, setCaption] = useState('')
  const [rating, setRating] = useState(2)
  const [image, setImage] = useState(null)
  const [imageBase64, setImageBase64] = useState(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const { token } = useAuthStore()

  const handleSubmit = async () => {
    if (!title || !caption || !image) {
      Alert.alert('Error', 'Please fill in all fields.')
      return
    }

    try {
      setLoading(true)

      if (!token) {
        Alert.alert('Error', 'You need to be logged in to post a book')
        return
      }

      const uriParts = image.split('.')
      const fileType = uriParts[uriParts.length - 1]
      const imageType = fileType
        ? `image/${fileType.toLowerCase()}`
        : 'image/jpeg'

      const imageDataUrl = `data:${imageType};base64,${imageBase64}`

      await createBook(token, {
        title,
        caption,
        rating: rating.toString(),
        image: imageDataUrl
      })

      Alert.alert('Success', 'Book posted successfully!')
      setTitle('')
      setCaption('')
      setImage(null)
      setImageBase64(null)
      setRating(2)
      router.push('/(tabs)')
    } catch (error) {
      console.error('Error:', error)
      Alert.alert(
        'Error',
        error instanceof ApiError
          ? error.message
          : 'Something went wrong while posting the book.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleImageUpload = async () => {
    try {
      if (Platform.OS !== 'web') {
        const { status } =
          await ImagePicker.requestMediaLibraryPermissionsAsync()
        if (status !== 'granted') {
          Alert.alert(
            'Sorry, we need media library permissions to make this work!'
          )
          return
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.5,
        base64: true
      })

      if (!result.canceled) {
        setImage(result.assets[0].uri)
        setImageBase64(
          result.assets[0].base64 ||
            (await new File(result.assets[0].uri).base64())
        )
      }
    } catch {
      Alert.alert('Error', 'Something went wrong while uploading the image.')
    }
  }

  const renderRatingPicker = useCallback(() => {
    return (
      <View className='flex-row items-center justify-around rounded-xl border border-line bg-input p-2'>
        {[1, 2, 3, 4, 5].map(i => (
          <TouchableOpacity
            key={i}
            onPress={() => setRating(i)}
            className='p-2'
          >
            <Ionicons
              name={i <= rating ? 'star' : 'star-outline'}
              size={24}
              color={i <= rating ? '#f4b400' : COLORS.textSecondary}
            />
          </TouchableOpacity>
        ))}
      </View>
    )
  }, [rating])

  return (
    <KeyboardAvoidingView
      className='flex-1'
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
    >
      <ScrollView
        contentContainerClassName='grow bg-background p-4 pb-32'
        keyboardShouldPersistTaps='handled'
      >
        <View
          className='my-4 rounded-2xl border border-line bg-card p-5'
          style={{
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 3
          }}
        >
          <Text className='mb-2 text-2xl font-bold text-textPrimary'>Create a new books post</Text>
          <Text className='mb-8 text-center text-sm text-textSecondary'>
            Share your thoughts and reviews
          </Text>

          <View className='mb-4'>
            <View className='mb-5'>
              <Text className='mb-2 mt-3 text-sm font-medium text-textPrimary'>Book Title</Text>
              <View className='flex-row items-center rounded-xl border border-line bg-input px-3'>
                <Ionicons
                  name='book-outline'
                  size={24}
                  color='black'
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  className='h-12 flex-1 text-textDark'
                  placeholder='Enter the book title'
                  placeholderTextColor='#767676'
                  value={title}
                  onChangeText={setTitle}
                  keyboardType='default'
                  autoCapitalize='none'
                  returnKeyType='next'
                />
              </View>
            </View>

            <View className='mb-5'>
              <Text className='mb-2 text-sm font-medium text-textPrimary'>Pick rating</Text>
              {renderRatingPicker()}
            </View>

            <View className='mb-5'>
              <Text className='mb-2 mt-3 text-sm font-medium text-textPrimary'>Upload Image</Text>
              <TouchableOpacity
                className='h-[200px] w-full overflow-hidden rounded-xl border border-line bg-input'
                onPress={handleImageUpload}
              >
                {image ? (
                  <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} />
                ) : (
                  <View className='h-full w-full items-center justify-center'>
                    <Ionicons
                      name='image-outline'
                      size={24}
                      color={COLORS.textSecondary}
                    />
                    <Text className='mt-2 text-textSecondary'>Select an image</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            <View className='mb-5'>
              <Text className='mb-2 mt-3 text-sm font-medium text-textPrimary'>Book description</Text>
              <TextInput
                className='h-[100px] rounded-xl border border-line bg-input p-3 text-textDark'
                textAlignVertical='top'
                placeholder='Enter the book description'
                placeholderTextColor='#767676'
                value={caption}
                onChangeText={setCaption}
                keyboardType='default'
                autoCapitalize='none'
                multiline
                returnKeyType='done'
              />
            </View>

            <TouchableOpacity
              className='mt-4 h-[50px] flex-row items-center justify-center rounded-xl bg-primary'
              style={{
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 2
              }}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size='small' color='#fff' />
              ) : (
                <View className='flex-row items-center'>
                  <Ionicons
                    name='cloud-upload-outline'
                    size={24}
                    color='white'
                    style={{ marginRight: 8 }}
                  />
                  <Text className='text-base font-semibold text-white'>Post a book</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
