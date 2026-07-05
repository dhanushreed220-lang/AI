# Reelforge

Turn a short story into a narrated, vertical (1080×1920) video reel — fully free, runs entirely on Vercel.

**Pipeline:** story → scenes+narration (Groq LLM) → voice (edge TTS) → scene images (Pollinations) → final mp4 (ffmpeg, server-side).

## Stack (all free, no paid keys required)

| Step | Service | Notes |
|---|---|---|
| Script | [Groq API](https://console.groq.com) | Free tier, no credit card. Used for splitting the story into scenes. |
| Voice | `msedge-tts` (npm) | Pure JS wrapper around Microsoft Edge's TTS voices. No key needed. |
| Images | [Pollinations.ai](https://pollinations.ai) | Free, no key, no signup. |
| Video render | `ffmpeg-static` + `fluent-ffmpeg` | Bundled ffmpeg binary runs inside the Vercel serverless function. |

## Local setup

```bash
npm install
cp .env.example .env.local
# put your free Groq key in .env.local
npm run dev
```

Open http://localhost:3000

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import it in Vercel.
3. Add environment variable `GROQ_API_KEY` in the Vercel project settings.
4. **Enable Fluid Compute** on the project (Settings → Functions) — it's free on the Hobby plan and raises the function timeout from 10s to up to 60s, which the render step needs.
5. Deploy.

## Important limits to know (Vercel Hobby, free)

- **Function timeout:** 10s by default, up to 60s with Fluid Compute enabled (free toggle). This project keeps reels to 4-6 short scenes (~20-30 sec total) specifically so rendering finishes inside that window. If you add longer stories, lower `d` (zoom frames) or scene count in `lib/video.js`, or upgrade to Pro (300s).
- **/tmp storage:** capped at ~500MB per invocation. Fine for a few short clips; don't push scene count much past 6 without testing.
- **Function size:** the bundled ffmpeg binary is large. If deployment fails on size, check Vercel's function size limit for your plan.
- **Hobby plan = non-commercial use only** per Vercel's terms. Fine for a personal/demo tool; if you monetize this, move to Pro.
- **Free third-party APIs** (Groq, Pollinations) can rate-limit or change without notice — this is a real constraint of "free," not a bug in the code.

## What's not included (fair to know)

- No burned-in captions yet (kept out to avoid font-rendering issues in the serverless environment — happy to add if you want to try it).
- No job queue/progress websocket — the frontend just awaits each step directly, which is why scene count is capped.
- No persistent storage of generated reels — each one is generated fresh and downloaded once.

## Project structure

```
app/
  page.js              — UI: story input, progress, preview, download
  api/script/route.js  — story -> scenes (Groq)
  api/voice/route.js   — text -> narration audio (edge-tts)
  api/image/route.js   — prompt -> scene image (Pollinations)
  api/render/route.js  — scenes -> final mp4 (ffmpeg)
lib/video.js           — ffmpeg assembly logic (Ken Burns pan/zoom + concat)
```
