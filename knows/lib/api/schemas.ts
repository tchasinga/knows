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

export type ApiErrorBody = z.infer<typeof apiErrorSchema>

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

export type SignupRequest = z.infer<typeof signupRequestSchema>

export const signinRequestSchema = z.object({
  email: z.string().trim().email('Invalid email format'),
  password: z.string().min(1, 'Password is required')
})

export type SigninRequest = z.infer<typeof signinRequestSchema>

export const authSuccessSchema = z.object({
  success: z.literal(true),
  token: z.string(),
  user: userSchema,
  message: z.string().optional()
})

export type AuthSuccess = z.infer<typeof authSuccessSchema>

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

export type Book = z.infer<typeof bookSchema>

export const createBookRequestSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  caption: z.string().trim().min(1, 'Caption is required'),
  image: z.string().min(1, 'Image is required'),
  rating: z.coerce.number().min(0).max(5)
})

export type CreateBookRequest = z.infer<typeof createBookRequestSchema>

export const booksListSuccessSchema = z.object({
  success: z.literal(true),
  message: z.string().optional(),
  books: z.array(bookSchema),
  currentPage: z.number().int(),
  limit: z.number().int(),
  totalBooks: z.number().int(),
  totalPages: z.number().int()
})

export type BooksListSuccess = z.infer<typeof booksListSuccessSchema>

export const userBooksSuccessSchema = z.object({
  success: z.literal(true),
  books: z.array(bookSchema)
})

export type UserBooksSuccess = z.infer<typeof userBooksSuccessSchema>
