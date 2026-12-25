# Knows

Professional social network with an Expo app in `/knows` and an Express API in `/backend`.

## Local run

1. Copy `backend/.env.example` to `backend/.env` and fill database, JWT, SMTP, and Cloudinary values.
2. Copy `knows/.env.example` to `knows/.env` and set `EXPO_PUBLIC_API_URL`.
3. From `/backend`: `npm install`, `npm run migrate`, `npm run seed`, `npm start`.
4. From `/knows`: `npm install`, then start Expo. This workspace currently expects the already running packager at `exp://192.168.0.103:8082`.

The device must reach the API over the LAN. `localhost` only works on the same machine.

## Checks

- App: `npm run typecheck`, `npm run lint`, `npm test`
- API: `npm run lint`, `npm test`

## Render

Deploy `/backend` as a web service bound to `0.0.0.0:$PORT`. The filesystem is ephemeral, so Postgres and Cloudinary hold persistent data. Set the same environment variables used locally. After deploy, point `EXPO_PUBLIC_API_URL` at the Render URL and rebuild the app.
