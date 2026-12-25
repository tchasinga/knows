import * as z from 'zod'

export declare const errorCodeSchema: z.ZodEnum<
  [
    'VALIDATION_ERROR',
    'UNAUTHENTICATED',
    'FORBIDDEN',
    'NOT_FOUND',
    'CONFLICT',
    'RATE_LIMITED',
    'PAYLOAD_TOO_LARGE',
    'INTERNAL'
  ]
>

export type ErrorCode = z.infer<typeof errorCodeSchema>

export declare const errorDetailSchema: z.ZodObject<{
  path: z.ZodString
  message: z.ZodString
}>

export type ErrorDetail = z.infer<typeof errorDetailSchema>

export declare const apiErrorSchema: z.ZodType<{
  success: false
  error: {
    code: ErrorCode
    message: string
    details?: ErrorDetail[]
  }
}>

export type ApiErrorBody = z.infer<typeof apiErrorSchema>

export declare const apiMetaSchema: z.ZodType<{
  nextCursor?: string | null
  currentPage?: number
  totalPages?: number
  total?: number
  limit?: number
}>

export type ApiMeta = z.infer<typeof apiMetaSchema>

export declare function successSchema<T extends z.ZodTypeAny>(
  dataSchema: T
): z.ZodObject<{
  success: z.ZodLiteral<true>
  data: T
  meta: z.ZodOptional<typeof apiMetaSchema>
  message: z.ZodOptional<z.ZodString>
}>

export declare const userSchema: z.ZodType<{
  _id: string
  name: string
  email: string
  profilepic: string
  gender?: string | null
  createdAt?: string | Date
  updatedAt?: string | Date
}>

export type User = z.infer<typeof userSchema>

export declare const signupRequestSchema: z.ZodType<{
  name: string
  email: string
  password: string
  gender?: 'male' | 'female' | 'other'
  profilepic?: string
}>

export type SignupRequest = z.infer<typeof signupRequestSchema>

export declare const signinRequestSchema: z.ZodType<{
  email: string
  password: string
}>

export type SigninRequest = z.infer<typeof signinRequestSchema>

export declare const authSuccessSchema: z.ZodType<{
  success: true
  token: string
  user: User
  message?: string
}>

export type AuthSuccess = z.infer<typeof authSuccessSchema>

export declare const bookUserSchema: z.ZodType<{
  _id: string
  name?: string
  profilepic?: string
}>

export type BookUser = z.infer<typeof bookUserSchema>

export declare const bookSchema: z.ZodType<{
  _id: string
  title: string
  caption: string
  image: string
  rating: number
  user: string | BookUser
  createdAt?: string | Date
  updatedAt?: string | Date
}>

export type Book = z.infer<typeof bookSchema>

export declare const createBookRequestSchema: z.ZodType<{
  title: string
  caption: string
  image: string
  rating: number
}>

export type CreateBookRequest = z.infer<typeof createBookRequestSchema>

export declare const bookListQuerySchema: z.ZodType<{
  page: number
  limit: number
}>

export type BookListQuery = z.infer<typeof bookListQuerySchema>

export declare const booksListSuccessSchema: z.ZodType<{
  success: true
  message?: string
  books: Book[]
  currentPage: number
  limit: number
  totalBooks: number
  totalPages: number
}>

export type BooksListSuccess = z.infer<typeof booksListSuccessSchema>

export declare const userBooksSuccessSchema: z.ZodType<{
  success: true
  books: Book[]
}>

export type UserBooksSuccess = z.infer<typeof userBooksSuccessSchema>

export declare const healthSuccessSchema: z.ZodType<{
  success: true
  data: { status: 'ok' }
}>

export type HealthSuccess = z.infer<typeof healthSuccessSchema>
