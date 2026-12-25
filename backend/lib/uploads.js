import { HttpError } from './httpError.js'
import cloudinary from '../db/cloudinary.js'
import { loadEnv } from './env.js'

const env = loadEnv()
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp'])

function assertCloudinary () {
  if (!env.cloudinaryName || !env.cloudinaryApiKey || !env.cloudinaryApiSecret) {
    throw new HttpError(503, 'INTERNAL', 'Image uploads are not configured')
  }
}

export function assertImageFile (file) {
  if (!file) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Image file is required')
  }
  if (!ALLOWED.has(file.mimetype)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Only jpeg, png, and webp images are allowed')
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new HttpError(413, 'PAYLOAD_TOO_LARGE', 'File exceeds the 8MB limit')
  }
}

export async function uploadImage (file, folder) {
  assertCloudinary()
  assertImageFile(file)

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `knows/${folder}`,
        resource_type: 'image'
      },
      (error, uploaded) => {
        if (error) reject(error)
        else resolve(uploaded)
      }
    )
    stream.end(file.buffer)
  })

  return {
    url: result.secure_url,
    width: result.width,
    height: result.height
  }
}
