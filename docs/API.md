# Knows API

Base URL for local development: `http://localhost:8001` while the original process is still bound to `8000`. Production remains `https://knows.onrender.com` until this API is deployed.

Auth header: `Authorization: Bearer <accessToken>`

Success: `{ "success": true, "data": {}, "meta": { "nextCursor": null } }`

Error: `{ "success": false, "error": { "code": "", "message": "" } }`

## Auth

- `POST /api/v1/auth/signup` `{ name, email, password }`
- `POST /api/v1/auth/login` `{ email, password }`
- `POST /api/v1/auth/refresh` `{ refreshToken }`
- `POST /api/v1/auth/logout` `{ refreshToken }`
- `POST /api/v1/auth/verify-email` `{ token }`
- `POST /api/v1/auth/resend-verification`
- `POST /api/v1/auth/forgot-password` `{ email }`
- `POST /api/v1/auth/reset-password` `{ token, password }`
- `GET /api/v1/auth/me`

Legacy wrappers remain at `POST /api/v1/user/signup` and `POST /api/v1/user/signin`.

## Profiles

- `PATCH /api/v1/me`
- `PATCH /api/v1/me/onboarding`
- `GET /api/v1/interests`
- `PUT /api/v1/me/interests`
- `GET /api/v1/users/:id`
- `GET /api/v1/users/:id/posts`
- `GET /api/v1/suggestions`
- `DELETE /api/v1/me`

## Posts

- `GET /api/v1/feed`
- `POST /api/v1/posts`
- `GET|PATCH|DELETE /api/v1/posts/:id`
- likes, comments, saves, `GET /api/v1/search`

## Network

- connection requests, connections, mutuals, block, mute, report

## Chat and notifications

- conversations, messages, read receipts
- notifications, settings, push tokens
- Socket.IO handshake: `auth: { token }`

## Uploads

- `POST /api/v1/uploads` multipart field `image`, optional `purpose=avatars|posts|messages`

Uploads fail honestly if Cloudinary is not configured. Email endpoints fail honestly if SMTP send fails. Verification is never marked complete without a consumed token.
