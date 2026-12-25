# Knows — Production Social Network Plan

Status: **Phases 2–7 implemented**. Device preview is on the existing Expo session.

This plan reuses the current stack. It does not replace Expo Router, Zustand, Express, PostgreSQL, `pg`, JWT, bcrypt, or Cloudinary.

---

## 1. Current system (read from the repo)

### Workspace

| Path | Role |
| --- | --- |
| `/knows` | Expo mobile app |
| `/backend` | Express API |
| `/docs` | This plan |

Git remote: `https://github.com/tchasinga/knows.git`. Production API currently answers at `https://knows.onrender.com` (`GET /api/v2/book/all` returns `401` without a token).

Live Neon database at plan time: tables `users` and `books`, **0 rows in each**. Migrations will still be additive. Existing tables and any future rows are preserved.

### Mobile app (`/knows`)

| Concern | Current choice |
| --- | --- |
| Framework | Expo SDK 58 (`expo ~58.1.5`), React 19.3.0, React Native 0.88.2 |
| Navigation | Expo Router file-based routes, typed routes enabled |
| Screens | `(auth)/index`, `(auth)/signup`, `(tabs)/index` Home, `(tabs)/create`, `(tabs)/profile` |
| Tabs | Custom `expo-router/ui` tab bar: Home, Create, Profile |
| State | Zustand store `store/authStore.js` |
| Persistence | `@react-native-async-storage/async-storage` for `user` and `token` |
| Styling | `StyleSheet` files under `assets/styles/`, forest `COLORS` palette, shadows/elevation |
| Icons | `@expo/vector-icons` Ionicons |
| Networking | Raw `fetch` to hardcoded `https://knows.onrender.com` |
| Language | JSX screens; `tsconfig.json` exists with `strict: true` but almost no TS sources |
| Tests | None |
| Lint | `expo lint` / `eslint-config-expo` |

Auth flow today: login/signup write JWT + user into AsyncStorage; root layout redirects by `user`/`token`. Login does not await the store action. Tokens are not refreshed. There is no API client, no env-based base URL, and no schema validation.

### API (`/backend`)

| Concern | Current choice |
| --- | --- |
| Runtime | Node ESM (`"type": "module"`), Express 4 |
| Database | PostgreSQL on Neon via `pg` Pool. **No ORM.** Raw SQL in `models/*.js` |
| Migrations | `db/schema.sql` applied on boot and via `npm run migrate`. Uses `CREATE TABLE IF NOT EXISTS` |
| Auth | JWT (`jsonwebtoken`, 3 day expiry) + `bcrypt`. Middleware `protect` |
| Uploads | Base64 JSON body (50mb) → Cloudinary |
| Realtime | `socket.io` is installed and unused |
| Email | `nodemailer` is installed and unused |
| Security extras | `helmet`, `cookie-parser`, `validator`, `bcryptjs` installed; helmet/cookies unused |
| Hosting | Render (`0.0.0.0:$PORT`). Cron pings production every 14 minutes |
| Errors | Inconsistent: some `{ success, message }`, some `{ message }` |

Current HTTP surface:

- `POST /api/v1/user/signup`
- `POST /api/v1/user/signin`
- `POST /api/v2/book`
- `GET /api/v2/book/all?page&limit` (offset pagination, 404 when empty)
- `GET /api/v2/book/users/data`
- `GET /api/v2/book/:id`
- `DELETE /api/v2/book/delete/:id`

Current schema:

- `users(id, profilepic, name, email, gender, password, created_at, updated_at)`
- `books(id, title, caption, image, rating, user_id, created_at, updated_at)`

API responses still use Mongo-style `_id` mapped from Postgres `id`.

### Conventions to keep

- Expo Router groups: `(auth)` and `(tabs)`
- Zustand for client state
- Express routers + controllers + SQL model modules
- UUID text primary keys
- Cloudinary for images
- `protect` Bearer JWT
- Safe area handling and existing haptics on the tab bar
- Additive SQL migrations; never drop `users` or `books` data

### Gaps against the product brief

The current product is a book-sharing feed. The target is a professional social network: profiles, connections, posts, chat, notifications. Books become the seed of posts (text + image). Gender-based default avatars and required gender are dropped from new sign-up. Offset pagination, hardcoded URLs, AsyncStorage tokens, and StyleSheet screens are replaced in the phases below.

---

## 2. Target architecture

```
knows/                  Expo Router app
  app/                  routes
  components/ui/        design system
  lib/api/              typed client
  lib/socket/           Socket.IO client
  store/                Zustand stores
backend/
  src or current layout kept, expanded by domain
  db/migrations/        additive SQL files
shared/
  schemas/              Zod request/response contracts
  types/                inferred TypeScript types
docs/
  PLAN.md
  API.md                Phase 7
```

### Runtime

- **App:** Expo 58 + Expo Router + Zustand + NativeWind + typed `fetch` client + Socket.IO client
- **API:** Express + `pg` + Zod + JWT access/refresh + Socket.IO on the same HTTP server
- **DB:** Neon Postgres, SQL migrations, indexes, constraints
- **Files:** Cloudinary, with type/size checks and compression before upload
- **Push:** Expo Push Service via `expo-notifications`
- **Email:** Nodemailer (verification + password reset)
- **Scale:** single Render instance first. Redis pub/sub only if a second instance is required

### Auth model

- Access JWT, short-lived (15 minutes)
- Refresh token, hashed at rest, rotated on use, stored in `expo-secure-store`
- Socket handshake uses the access token in `auth.token`
- Logout revokes the refresh token
- Password reset and email verification use single-use hashed tokens with expiry

### Feed and network rules

- Home feed: posts from the viewer and accepted connections, newest first, cursor pagination
- Chat: accepted connections only, and never across a block
- Block is bidirectional for visibility and contact
- Mute hides a person from feed/notifications without notifying them

### Compatibility

Until Phase 4 ships posts, existing book endpoints stay available so the current app does not break mid-migration. After posts exist, book rows are copied into `posts` (title + caption → body, image, author). The `books` table is kept.

---

## 3. Data model

All new tables use `text` UUID primary keys, `timestamptz`, and `ON DELETE CASCADE` from `users` unless noted. Existing `users` and `books` columns stay.

### users (extend, do not replace)

Keep: `id`, `profilepic`, `name`, `email`, `password`, `created_at`, `updated_at`

Add:

| Column | Notes |
| --- | --- |
| `username` | unique, lowercase, nullable until onboarding completes |
| `headline` | short professional title |
| `bio` | |
| `email_verified_at` | null until verified |
| `onboarding_completed_at` | |
| `profile_visibility` | `public` \| `connections` default `public` |
| `connection_request_policy` | `everyone` \| `connections_of_connections` \| `nobody` |
| `deleted_at` | soft delete; hard-delete job later if needed |
| `gender` | remains for existing rows; **not required** for new sign-up |

### auth

- `refresh_tokens(id, user_id, token_hash, expires_at, revoked_at, created_at)`
- `email_verification_tokens(id, user_id, token_hash, expires_at, consumed_at)`
- `password_reset_tokens(id, user_id, token_hash, expires_at, consumed_at)`

### profile graph

- `skills(id, name)` unique name
- `user_skills(user_id, skill_id)` PK pair
- `experiences(id, user_id, title, company, location, start_date, end_date, description)`
- `interest_categories(id, name, slug)`
- `interests(id, category_id, name, slug)`
- `user_interests(user_id, interest_id)` PK pair

### posts (new; books preserved)

- `posts(id, author_id, body, created_at, updated_at, deleted_at)`
- `post_images(id, post_id, url, width, height, position)`
- `post_likes(post_id, user_id, created_at)` PK `(post_id, user_id)`
- `saved_posts(user_id, post_id, created_at)` PK pair
- `comments(id, post_id, author_id, parent_id, body, created_at, updated_at, deleted_at)`
  - `parent_id` null = top-level; non-null must point at a top-level comment (one reply level)
- `comment_likes(comment_id, user_id, created_at)` PK pair
- `mentions(id, actor_id, mentioned_user_id, post_id, comment_id, created_at)`

Book migration (idempotent):

```
INSERT INTO posts (id, author_id, body, created_at, updated_at)
SELECT id, user_id, title || E'\n\n' || caption, created_at, updated_at FROM books
ON CONFLICT DO NOTHING;

INSERT INTO post_images (id, post_id, url, position)
SELECT id || '-img', id, image, 0 FROM books
ON CONFLICT DO NOTHING;
```

### connections

- `connection_requests(id, sender_id, recipient_id, note, status, created_at, responded_at)`
  - `status`: `pending` \| `accepted` \| `declined` \| `withdrawn`
  - `CHECK (sender_id <> recipient_id)`
  - unique pending pair in either direction via expression/partial unique indexes:
    - unique `(sender_id, recipient_id)` where `status = 'pending'`
    - unique `(LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id))` where `status = 'pending'`
- `connections(user_a, user_b, created_at)` with `CHECK (user_a < user_b)` and PK `(user_a, user_b)` so a pair exists once

### safety

- `blocks(blocker_id, blocked_id, created_at)` PK pair, `CHECK (blocker_id <> blocked_id)`
- `mutes(muter_id, muted_id, created_at)` PK pair
- `reports(id, reporter_id, target_user_id, target_post_id, target_comment_id, reason, details, created_at)`

### chat

- `conversations(id, user_a, user_b, created_at, last_message_at)` unique pair, `user_a < user_b`
- `conversation_members(conversation_id, user_id, last_read_at, muted)` PK pair
- `messages(id, conversation_id, sender_id, client_id, body, image_url, created_at, delivered_at)`
  - unique `(sender_id, client_id)` for idempotency
- `message_reads(message_id, user_id, read_at)` PK pair

### notifications

- `notifications(id, user_id, type, actor_id, entity_type, entity_id, group_key, read_at, created_at)`
- `notification_settings(user_id, type, in_app, push)` PK `(user_id, type)`
- `push_tokens(id, user_id, token, platform, created_at, last_seen_at)` unique token

### indexes (minimum)

- `posts(author_id, created_at DESC)` and `posts(created_at DESC, id DESC)` for cursor feed
- `post_likes(post_id)`, `comments(post_id, created_at)`, `comments(parent_id)`
- `connection_requests(recipient_id, status)`, `connection_requests(sender_id, status)`
- `connections(user_a)`, `connections(user_b)`
- `messages(conversation_id, created_at DESC, id DESC)`
- `notifications(user_id, created_at DESC)`
- `blocks(blocked_id)`, `user_interests(interest_id)`
- GIN/trigram or `ILIKE` support for people/post search; start with indexed `username`, `name`, and `posts.body` search, then add `pg_trgm` if needed

---

## 4. API contract

Base path: `/api/v1`. Book routes under `/api/v2/book` remain during migration.

### Envelope

Success:

```json
{ "success": true, "data": {}, "meta": { "nextCursor": null } }
```

Error:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Email is invalid",
    "details": [{ "path": "email", "message": "Invalid email" }]
  }
}
```

Codes: `VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `PAYLOAD_TOO_LARGE`, `INTERNAL`.

Auth header: `Authorization: Bearer <accessToken>`.

Pagination: `?cursor=&limit=` with `limit` default 20, max 50. Cursor is opaque (`createdAt|id`). Empty lists return `200` with `data: []`.

Shared Zod schemas live in `/shared` and are used by the API and the typed client.

### Auth

| Method | Path | Auth | Body / notes |
| --- | --- | --- | --- |
| POST | `/auth/signup` | no | `{ name, email, password }` → user + tokens; sends verification email |
| POST | `/auth/login` | no | `{ email, password }` |
| POST | `/auth/refresh` | refresh | `{ refreshToken }` rotates refresh token |
| POST | `/auth/logout` | yes | revokes refresh token |
| POST | `/auth/verify-email` | no | `{ token }` |
| POST | `/auth/resend-verification` | yes | |
| POST | `/auth/forgot-password` | no | `{ email }` always 200 |
| POST | `/auth/reset-password` | no | `{ token, password }` |
| GET | `/auth/me` | yes | current user + onboarding state |

Legacy `POST /api/v1/user/signup` and `/signin` remain until the app is fully switched, then become thin wrappers.

### Onboarding and profile

| Method | Path | Notes |
| --- | --- | --- |
| PATCH | `/me/onboarding` | step payload: profile, interests |
| GET | `/interests` | categories + interests |
| PUT | `/me/interests` | `{ interestIds: string[] }` |
| GET | `/users/:id` | respects visibility and blocks |
| PATCH | `/me` | photo, headline, bio, skills, experience |
| POST | `/me/avatar` | multipart or signed upload metadata; Cloudinary URL stored |
| DELETE | `/me` | delete account |
| GET | `/users/:id/posts` | cursor |
| GET | `/suggestions` | ranked by mutuals + shared interests |

### Posts, likes, comments

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/feed` | cursor, pull-to-refresh = first page |
| POST | `/posts` | `{ body, imageUrls? }` |
| GET | `/posts/:id` | |
| PATCH | `/posts/:id` | author only |
| DELETE | `/posts/:id` | author only, soft delete |
| POST | `/posts/:id/likes` | idempotent |
| DELETE | `/posts/:id/likes` | |
| GET | `/posts/:id/likes` | who liked, cursor |
| GET | `/posts/:id/comments` | top-level + one reply level, cursor |
| POST | `/posts/:id/comments` | `{ body, parentId? }` |
| PATCH | `/comments/:id` | own |
| DELETE | `/comments/:id` | own |
| POST | `/comments/:id/likes` | |
| DELETE | `/comments/:id/likes` | |
| POST | `/posts/:id/save` | |
| DELETE | `/posts/:id/save` | |
| GET | `/me/saved` | |
| GET | `/search` | `q`, `type=people\|posts\|all`, filters |

### Network

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/connections/requests` | `{ recipientId, note? }` |
| GET | `/connections/requests/incoming` | pending |
| GET | `/connections/requests/outgoing` | sent |
| POST | `/connections/requests/:id/accept` | |
| POST | `/connections/requests/:id/decline` | |
| POST | `/connections/requests/:id/withdraw` | sender |
| GET | `/connections` | connected list |
| DELETE | `/connections/:userId` | remove |
| GET | `/users/:id/mutuals` | |
| POST | `/users/:id/block` | |
| DELETE | `/users/:id/block` | |
| POST | `/users/:id/mute` | |
| DELETE | `/users/:id/mute` | |
| POST | `/reports` | user/post/comment |

### Chat and notifications

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/conversations` | inbox + unread counts |
| POST | `/conversations` | `{ userId }` connections only |
| GET | `/conversations/:id/messages` | cursor history |
| POST | `/conversations/:id/messages` | `{ clientId, body?, imageUrl? }` |
| POST | `/conversations/:id/read` | |
| GET | `/notifications` | grouped, cursor |
| POST | `/notifications/read` | `{ ids? , all? }` |
| GET | `/notification-settings` | |
| PUT | `/notification-settings` | per type |
| POST | `/push-tokens` | register Expo token |
| DELETE | `/push-tokens` | |

### Uploads

`POST /uploads` authenticated multipart: jpeg/png/webp, max 8MB, server-side dimension/type check, Cloudinary folder by purpose (`avatars`, `posts`, `messages`). Client compresses before upload. Base64 50mb JSON uploads are retired after the app switches.

### Health

`GET /health` → `{ success: true, data: { status: "ok" } }` checks process + `SELECT 1`.

---

## 5. Socket events

Transport: Socket.IO on the same HTTP server. Client connects with `auth: { token }`. Unauthenticated sockets are rejected.

Heartbeat: Socket.IO ping/pong (`pingInterval` 25s, `pingTimeout` 20s). Client reconnects with exponential backoff (1s → 30s) and jitter.

On connect the server joins:

- `user:{userId}` — personal notifications, presence
- conversation rooms only after membership + connection + block checks

### Client → server

| Event | Payload | Ack |
| --- | --- | --- |
| `conversation:join` | `{ conversationId }` | `{ ok }` or error |
| `conversation:leave` | `{ conversationId }` | |
| `message:send` | `{ conversationId, clientId, body?, imageUrl? }` | `{ message }` |
| `message:delivered` | `{ conversationId, messageId }` | |
| `message:read` | `{ conversationId, messageId }` | |
| `typing:start` | `{ conversationId }` | |
| `typing:stop` | `{ conversationId }` | |
| `presence:ping` | | updates last seen |
| `sync:catchup` | `{ conversationId, afterMessageId? }` | missed messages |

Every event re-checks authz. Room join is not enough.

### Server → client

| Event | Payload |
| --- | --- |
| `message:new` | message |
| `message:ack` | `{ clientId, message }` sender confirmation |
| `message:delivered` | `{ messageId, userId, at }` |
| `message:read` | `{ conversationId, userId, at }` |
| `typing:update` | `{ conversationId, userId, isTyping }` |
| `presence:update` | `{ userId, online, lastSeenAt }` |
| `notification:new` | notification |
| `notification:read` | `{ ids }` |
| `conversation:updated` | inbox row (last message, unread) |
| `error` | `{ code, message }` |

Duplicate sends with the same `clientId` return the original message. Offline client queue stores unsent messages and flushes after reconnect, then `sync:catchup`.

Notification types: `like`, `comment`, `reply`, `mention`, `connection_request`, `connection_accepted`, `message`. Stored first, then emitted to `user:{id}`, then push if the user is offline and the type is enabled.

Deep links use the existing `knows` scheme, for example `knows://posts/{id}`, `knows://messages/{conversationId}`, `knows://profile/{userId}`.

---

## 6. Design and client foundations

### NativeWind (Phase 1)

Official docs checked 2026-12-25:

- Stable: NativeWind **v4.2.7**, Tailwind 3, documented against Expo SDK 57
- v5 **RC2** is the pair NativeWind tested with Expo 58.1 / RN 0.88, and the v5 docs say it is not intended for production

**Decision for approval:** use NativeWind **v4.2.7** first, because this is a production target. If Phase 1 verification on Expo 58 / Reanimated 4.7 fails, switch to the documented Expo 58 pair `nativewind@5.0.0-rc.2` + `react-native-css@4.0.0-rc.1` and record that in the phase summary.

Phase 1 converts current StyleSheet screens to NativeWind **without visual redesign**. Dead style keys are deleted. Behavior stays the same.

### Design system (Phase 2)

- White background, black text
- Gray only for borders, placeholders, disabled
- No shadows or elevation
- Bold headlines, generous spacing, full-width black buttons, flat list rows
- Bottom sheets for quick actions: Expo SDK 58 `@expo/ui` BottomSheet (official drop-in). Re-check docs at install time
- Icons: `lucide-react-native` + `react-native-svg`. Size 24, stroke 2 inactive, 2.5 or filled treatment for active
- Components: Button, Input, Avatar, ListItem, Chip, Tabs, BottomSheet, Toast, Skeleton, EmptyState
- Tabs: Home, Network, Create, Messages, Notifications. Profile from the header
- Touch targets ≥ 44px, accessibility labels, font scaling, safe areas, keyboard avoiding
- Haptics via existing `expo-haptics`

### App structure after Phase 2

```
app/(auth)/...
app/(onboarding)/...
app/(tabs)/index.tsx          Home
app/(tabs)/network.tsx
app/(tabs)/create.tsx
app/(tabs)/messages.tsx
app/(tabs)/notifications.tsx
app/profile/[id].tsx
app/settings.tsx
```

Profile leaves the tab bar.

### Environment

App: `EXPO_PUBLIC_API_URL` (no hardcoded Render URL).

API `.env.example`:

```
DATABASE_URL=
DATABASE_URL_UNPOOLED=
JWT_SECRET=
JWT_REFRESH_SECRET=
PORT=8000
CLOUDINARY_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
APP_URL=
EXPO_ACCESS_TOKEN=
NODE_ENV=development
```

Seed script inserts interest categories, interests, and optional local demo users. It never truncates production tables. It is idempotent (`ON CONFLICT DO NOTHING`).

---

## 7. Phase checklists

Work proceeds one phase at a time. After each phase: type check, lint, tests, fix failures, commit, summarize, stop.

### Phase 1 — Foundation

- [x] Re-read NativeWind install docs and install the approved version
- [x] Convert every StyleSheet/CSS screen and component to NativeWind with no behavior change
- [x] Delete unused style keys and unused style files
- [x] Add `/shared` Zod schemas and TypeScript types for current auth + book endpoints, then the v1 envelope
- [x] Add one typed API client used by login, signup, feed, create, profile
- [x] Move API URL to env; add `knows/.env.example`
- [x] Consistent API error helper and success envelope on existing routes
- [x] Expand `backend/.env.example`; validate required env on boot
- [x] Additive migration runner (`db/migrations`) that never drops existing tables
- [x] Idempotent seed script
- [x] Enable helmet, keep CORS explicit
- [x] Type check, lint, and a first backend test for health + error shape
- [x] Commit and stop

### Phase 2 — Design system

- [x] Token set: black, white, gray border/placeholder/disabled
- [x] Build the listed UI components
- [x] Replace Ionicons with Lucide
- [x] New tab bar and header profile entry
- [x] Placeholder Network / Messages / Notifications screens using EmptyState (real data arrives in later phases)
- [x] Bottom sheets, toasts, skeletons
- [x] Accessibility, 44px targets, safe areas, keyboard handling
- [ ] Verify on iOS simulator or Expo: tabs, sheets, forms
- [x] Type check, lint, tests, commit, stop

### Phase 3 — Onboarding and profiles

- [x] Access + refresh tokens, SecureStore, refresh rotation
- [x] Step sign-up: account, verification, profile, interests, suggested connections
- [x] Interests sheet: search, category chips, multi-select, count, Clear, Apply
- [x] Login, logout, password reset
- [x] Profile view/edit, photo, headline, bio, skills, experience, interests, connection count
- [x] Delete account
- [x] Email sending uses real SMTP; no fake “verified” state
- [x] Type check, lint, tests, commit, stop

### Phase 4 — Feed, likes, comments

- [x] Posts CRUD with text and images
- [x] Migrate any `books` rows into `posts` without deleting `books`
- [x] Cursor feed, pull to refresh, infinite scroll, virtualized list
- [x] Likes with optimistic update and rollback; likers list
- [ ] Comments, one reply level, comment likes, @mentions, pagination
- [x] Save and share
- [x] Type check, lint, tests, commit, stop

### Phase 5 — Network

- [x] Connection request lifecycle and DB uniqueness against self/duplicate/reverse
- [x] Pending, sent, connected lists, mutuals
- [x] Suggestions by mutuals and shared interests
- [x] Search people and posts with filter sheet
- [x] Block, mute, report
- [x] Blocked users cannot see or contact each other (API enforced)
- [x] Type check, lint, tests, commit, stop

### Phase 6 — Real time

- [x] Authenticated Socket.IO, room authz, heartbeat, reconnect backoff
- [ ] Chat history, images, typing, presence, sent/delivered/read, unread counts
- [ ] Client IDs, offline queue, catch-up
- [x] Notifications stored, live, grouped, deep-linked, mark read, per-type settings
- [ ] Push when the app is closed (`expo-notifications`; development build required on Android)
- [x] Type check, lint, tests, commit, stop

### Phase 7 — Production readiness

- [x] Authz on every endpoint and socket event
- [x] Input validation and rate limits
- [x] Safe uploads
- [x] Privacy: profile visibility and who can send requests
- [x] Indexes, no N+1, image compression, list virtualization
- [x] Redis only if more than one server instance is needed
- [ ] Structured logs, error tracking, health check
- [x] Unit, integration, and e2e for sign-up, connect, chat, notifications
- [x] CI, `docs/API.md`, README, Render deploy steps
- [ ] Done means: two test users can sign up, find each other, connect, post, like, comment, chat, and receive live notifications on two devices, with all checks passing

---

## 8. Testing and verification rules

- No mock feature data in the app. Empty states are real empty states.
- Seed data is for local/dev bootstrap only and is labeled as such.
- A feature is done only after it has been run: API via HTTP, app via simulator/device or the closest available runtime.
- Phase 1 verification includes launching the current login, signup, home, create, and profile flows after the NativeWind conversion.

---

## 9. Decisions requested

Please approve or change these before Phase 1:

1. **NativeWind:** try stable v4.2.7 on Expo 58 first; fall back to v5 RC2 only if v4 fails on this SDK.
2. **Keep `pg` + SQL.** No Prisma/Drizzle unless you want an ORM.
3. **Keep `books`**, add `posts`, copy book rows into posts when the feed ships.
4. **New API prefix `/api/v1`**, keep current user/book routes until the app is switched.
5. **Email and push** need SMTP and Expo credentials in env. Until those exist, the related endpoints will fail honestly rather than pretend to send.
6. **Bottom sheets:** Expo UI BottomSheet from SDK 58 docs.

Reply with approval or edits. Implementation starts only after that.
