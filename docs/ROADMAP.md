# ReelForge Studio — roadmap

## Done

- Per-user accounts: sign up, email verification, password reset, profile, terms and project ownership, with a separate `/admin` login.
- Detached background jobs persisted in `DATA_DIR/jobs.json`, resumed after a restart.
- Model policy switch (on by default) that keeps every AI call on the primary provider.
- Cloudflare R2 for media, streamed back through the app with a disk cache.
- Per-user AI usage limits (Admin → Usage limits).
- Platform formats enforce aspect ratio and maximum duration for the storyboard and the cut.
- Landing page with real film clips, a fixed/collapsible project sidebar and a draggable, resizable agent chat.

## Next

- Move the JSON document store (`DATA_DIR/db.json`) to SQLite so concurrent writers don’t share one file.
- Let the agent drive Files and Terminal as tools.
- Full image-to-video motion with native audio on a dedicated GPU worker (admin-only, off by default today). Until then, the cut is camera-move motion over the storyboard stills.

## Known limits

- One shared Linux desktop, leased to one account at a time.
- The voice service runs in one CPU-sized container. Parts of the voice engine are licensed for non-commercial use only.
- The shot animator is slow on a single vCPU; the render falls back to FFmpeg camera moves.
- JSON-file database and in-memory agent transcripts: a restart keeps projects and jobs, not an in-progress chat.

## History

- v1: script → assets → storyboard → continuity → voice → edit.
- v2: provider chain, brainstorm, research desktop, assistant.
- v3: take control, YouTube tools in chat.
- v4: floating desktop, mobile viewer.
- v5: ReelForge brand, accounts, R2 media, self-hosted voice service.
- v6: landing films, UI polish, ReelForge as an independent product.
