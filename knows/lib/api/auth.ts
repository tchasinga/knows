import {
  authSuccessSchema,
  signinRequestSchema,
  signupRequestSchema,
  type AuthSuccess,
  type SigninRequest,
  type SignupRequest
} from '@knows/shared'
import { apiRequest } from './client'

export async function signup (input: SignupRequest): Promise<AuthSuccess> {
  const body = signupRequestSchema.parse({
    ...input,
    gender: input.gender?.toLowerCase()
  })
  return apiRequest<AuthSuccess>('/api/v1/user/signup', {
    method: 'POST',
    body,
    schema: authSuccessSchema
  })
}

export async function signin (input: SigninRequest): Promise<AuthSuccess> {
  const body = signinRequestSchema.parse(input)
  return apiRequest<AuthSuccess>('/api/v1/user/signin', {
    method: 'POST',
    body,
    schema: authSuccessSchema
  })
}
