import {
  booksListSuccessSchema,
  createBookRequestSchema,
  userBooksSuccessSchema,
  type Book,
  type BooksListSuccess,
  type CreateBookRequest,
  type UserBooksSuccess
} from '@knows/shared'
import { apiRequest } from './client'

export async function listBooks (
  token: string,
  page = 1,
  limit = 3
): Promise<BooksListSuccess> {
  return apiRequest<BooksListSuccess>(
    `/api/v2/book/all?page=${page}&limit=${limit}`,
    {
      token,
      schema: booksListSuccessSchema
    }
  )
}

export async function listUserBooks (token: string): Promise<UserBooksSuccess> {
  return apiRequest<UserBooksSuccess>('/api/v2/book/users/data', {
    token,
    schema: userBooksSuccessSchema
  })
}

export async function createBook (
  token: string,
  input: CreateBookRequest
): Promise<{ message?: string; book: Book }> {
  const body = createBookRequestSchema.parse(input)
  return apiRequest('/api/v2/book', {
    method: 'POST',
    token,
    body
  })
}

export async function deleteBook (token: string, bookId: string) {
  return apiRequest(`/api/v2/book/delete/${bookId}`, {
    method: 'DELETE',
    token
  })
}
