import * as z from 'zod'

export const errorCodeSchema = z.enum([
  'VALIDATION_ERROR',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'RATE_LIMITED',
  'PAYLOAD_TOO_LARGE',
  'INTERNAL'
])

export const errorDetailSchema = z.object({
  path: z.string(),
  message: z.string()
})

export const apiErrorSchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    details: z.array(errorDetailSchema).optional()
  })
})

export const apiMetaSchema = z
  .object({
    nextCursor: z.string().nullable().optional(),
    currentPage: z.number().int().optional(),
    totalPages: z.number().int().optional(),
    total: z.number().int().optional(),
    limit: z.number().int().optional()
  })
  .passthrough()

export function successSchema(dataSchema) {
  return z.object({
    success: z.literal(true),
    data: dataSchema,
    meta: apiMetaSchema.optional(),
    message: z.string().optional()
  })
}

export const userSchema = z.object({
  _id: z.string(),
  name: z.string(),
  email: z.string().email(),
  profilepic: z.string(),
  gender: z.string().nullable().optional(),
  createdAt: z.union([z.string(), z.date()]).optional(),
  updatedAt: z.union([z.string(), z.date()]).optional()
})

export const signupRequestSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: z.string().trim().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  gender: z
    .string()
    .trim()
    .transform(value => value.toLowerCase())
    .pipe(z.enum(['male', 'female', 'other'], { message: 'Gender must be male, female, or other' }))
    .optional(),
  profilepic: z.string().optional()
})

export const signinRequestSchema = z.object({
  email: z.string().trim().email('Invalid email format'),
  password: z.string().min(1, 'Password is required')
})

export const authSuccessSchema = z.object({
  success: z.literal(true),
  token: z.string(),
  user: userSchema,
  message: z.string().optional()
})

export const bookUserSchema = z.object({
  _id: z.string(),
  name: z.string().optional(),
  profilepic: z.string().optional()
})

export const bookSchema = z.object({
  _id: z.string(),
  title: z.string(),
  caption: z.string(),
  image: z.string(),
  rating: z.number(),
  user: z.union([z.string(), bookUserSchema]),
  createdAt: z.union([z.string(), z.date()]).optional(),
  updatedAt: z.union([z.string(), z.date()]).optional()
})

export const createBookRequestSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  caption: z.string().trim().min(1, 'Caption is required'),
  image: z.string().min(1, 'Image is required'),
  rating: z.coerce.number().min(0).max(5)
})

export const bookListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(3)
})

export const booksListSuccessSchema = z.object({
  success: z.literal(true),
  message: z.string().optional(),
  books: z.array(bookSchema),
  currentPage: z.number().int(),
  limit: z.number().int(),
  totalBooks: z.number().int(),
  totalPages: z.number().int()
})

export const userBooksSuccessSchema = z.object({
  success: z.literal(true),
  books: z.array(bookSchema)
})

export const healthSuccessSchema = z.object({
  success: z.literal(true),
  data: z.object({
    status: z.literal('ok')
  })
})

export const accountSignupSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: z.string().trim().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters long')
})

export const refreshRequestSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required')
})

export const tokenRequestSchema = z.object({
  token: z.string().min(1, 'Token is required')
})

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  password: z.string().min(8, 'Password must be at least 8 characters long')
})

export const emailOnlySchema = z.object({
  email: z.string().trim().email('Invalid email format')
})
