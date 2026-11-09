# ReelForge Studio

**From a single idea to a finished, consistent film.**

ReelForge Studio is an AI film studio in the browser. Describe an idea and ReelForge takes it through the whole production — writers’ room, casting, storyboards, continuity, voice and the final cut — while keeping every face, costume and prop consistent from the first frame to the last.

Live at **[reelforge.voiceforgeai.site](https://reelforge.voiceforgeai.site)**.

![ReelForge Studio](docs/landing.png)

## Features

- **Writers’ room** — brainstorm loglines and beats as idea cards, then get a properly formatted screenplay written to your chosen film style (blockbuster, K-drama, Nollywood, war epic, martial-arts action and more).
- **Consistent cast** — characters, locations and props get locked reference sheets that travel with every shot, so nobody changes face or wardrobe between scenes.
- **Storyboards that connect** — every shot gets a start and an end frame, chained to the previous shot for smooth continuity.
- **Automatic continuity** — each frame is reviewed against the production bible and fixed before you ever see it.
- **Voice booth** — every character gets a distinct voice; each line is played back and checked for clarity, and re-voiced if it isn’t.
- **Edit suite** — camera moves, parallax, transitions, music, subtitles and loudness, exported as MP4.
- **Any screen** — 9:16 Shorts, TikTok and Reels, 16:9 episodes, 1:1 and 4:5 feeds. The platform sets the aspect ratio and maximum length.
- **Reel, your producer** — a chat agent that plans the work, runs each department and can research references on its own Linux desktop. Watch it work or take over at any time.
- **Accounts & admin** — sign up, email verification, password reset, per-user projects and usage limits, plus an admin console for keys, storage and policy.

## Tech stack

| Layer | Technology |
|---|---|
| Web app | Next.js 15 (App Router), React 19, TypeScript |
| UI | Tailwind CSS, Motion, Lucide icons |
| Auth | JWT sessions (`jose`), bcrypt, encrypted secrets (AES-GCM) |
| Media pipeline | FFmpeg, a GSAP-based shot animator sidecar |
| Voice | Self-hosted voice and speech-recognition service (Python, CPU) |
| Agent desktop | Dockerised Linux desktop with Chromium, streamed over WebSocket |
| Storage | JSON document store on disk + Cloudflare R2 for media |
| Email | Resend or any SMTP server |
| Deploy | Docker Compose behind Caddy |

## Getting started

```bash
cp .env.example .env
npm install
npx playwright install chromium   # or set CHROMIUM_PATH
npm run dev                       # http://localhost:3000
```

`ffmpeg` must be on your `PATH`. The first admin signs in at `/admin` with `ADMIN_EMAIL` and `ADMIN_PASSWORD`; creators sign up at `/signup`. Without an AI key the studio runs in demo mode, so you can click through the whole flow before configuring anything.

Run everything (app, voice service, desktop) with Docker:

```bash
docker compose up --build
```

A compose file for a small VPS lives at `deploy/docker-compose.vps.yml`.

### Environment

| Variable | Purpose |
|---|---|
| `APP_SECRET` | Encrypts stored secrets and signs session cookies. Required in production. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin login (`ADMIN_PASSWORD_HASH` accepts a bcrypt hash instead). |
| `META_API_KEY`, `META_BASE_URL` | Primary AI provider key and endpoint. Can also be set in `/admin`. |
| `META_ONLY` | Model policy — `on` (default) keeps every call on the primary provider. |
| `BASETEN_API_KEY` | Optional Director provider key. |
| `MMS_TTS_URL` | Voice service URL. Defaults to `http://tts:8000` in Compose. |
| `DATA_DIR` | Database, jobs and media cache. Default `./data`. |
| `R2_ENABLED`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_ENDPOINT` | Cloudflare R2 media storage. Files are streamed through `/api/files` and cached on disk; `R2_PUBLIC_URL` is optional. |
| `LANDING_CDN_BASE` | Optional CDN base for the landing-page films. |
| `QUOTA_HOURLY`, `QUOTA_DAILY` | Per-user AI call caps (defaults 40/hour, 160/day; `0` disables). The admin is not capped. |
| `SIGNUPS` | `open` or `closed`. |
| `RESEND_API_KEY` or `SMTP_URL`, `EMAIL_FROM`, `APP_URL` | Account email. Without email configured, sign-ups are auto-verified. |
| `YOUTUBE_API_KEY` | Optional, for research and YouTube tools. |
| `CHROMIUM_PATH`, `DESK_URL`, `DESK_CDP_URL` | Reel’s desktop and browser. |

Keys saved in `/admin` are encrypted with `APP_SECRET`. `.env` and `data/` are gitignored — never commit real keys.

## Project layout

```
src/app               pages and API route handlers
src/lib               production pipeline, AI routing, storage, auth, quotas
src/components        studio workspace, landing page, admin console
services/mms-tts      self-hosted voice + speech-recognition service
services/hyperframes  shot animator (falls back to FFmpeg when it is down)
desk                  Linux desktop the agent drives
deploy/               VPS compose file
```

Media URLs look like `/api/files/...`. When R2 is enabled and a file is not on disk, the server fetches it with a signed request, caches it and serves it with `Cache-Control` and an ETag, so browsers never hold an expiring storage URL.

## Development

```bash
npm run lint
npm test        # Node test files under src/lib
npm run build
```

## License

© ReelForge Studio. All rights reserved. Some bundled engine components are distributed under their own licences, including non-commercial terms for parts of the voice engine — check `services/` before any commercial use.
