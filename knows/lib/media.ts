import * as ImagePicker from 'expo-image-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'

export async function pickCompressedImage () {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!permission.granted) {
    throw new Error('Photo library permission is required')
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 1
  })
  if (result.canceled || !result.assets[0]) return null

  const context = ImageManipulator.manipulate(result.assets[0].uri)
  context.resize({ width: 1600 })
  const rendered = await context.renderAsync()
  const saved = await rendered.saveAsync({
    compress: 0.7,
    format: SaveFormat.JPEG
  })
  return saved.uri
}
