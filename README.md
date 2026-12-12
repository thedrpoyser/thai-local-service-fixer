# Thai Local Service Fixer

A web app for travelers, digital nomads, and expats in Chiang Mai who need help with everyday errands: 90-day check-ins, English-speaking clinics, scooter rentals, AC repair, bills, and Thai addresses.

It is a three-step desk:

1. **Describe the errand.** The first preset is the 3-minute demo: a 3-day scooter to ride Pai, Doi Inthanon, or the Samoeng Loop. The other presets cover a 90-day check-in, urgent AC repair, and an English-friendly clinic, plus a custom request and a `ครับ (khrap)` / `ค่ะ (kha)` particle.
2. **Vetted matches and current rules.** `/api/search-providers` calls Exa when `EXA_API_KEY` is set. Otherwise it serves a curated Chiang Mai shortlist and labels the screen Demo.
3. **Polite Thai voice note.** `/api/voice-note` calls ElevenLabs (`eleven_multilingual_v2`) when `ELEVENLABS_API_KEY` is set and returns a playable MP3. Without a key, Play uses the browser Thai voice and Download saves a synthesized demo note. Copy, WhatsApp (`wa.me`), LINE, and a Thai address card sit beside the note.

The request tracker follows `Searching → Provider Matched → Outreach Sent → Provider Replied → Confirmed`. Step 3 keeps a WhatsApp-style thread on that person’s request: the Thai voice note you send, the shop’s reply, and the next polite follow-up. The server saves that log to Convex when `CONVEX_URL` and `CONVEX_SERVER_SECRET` are set. Each signed-in person only sees their own errands. The browser never talks to Convex directly. Otherwise the log stays in this browser.

## Quickstart

```bash
npm install
npm run dev
```

Open http://localhost:3000. Demo Mode needs no keys.

## Live keys

Copy `.env.example` to `.env.local` and fill in what you have.

| Variable | What it turns on |
| --- | --- |
| `EXA_API_KEY` | Live provider search. [Exa dashboard](https://dashboard.exa.ai/api-keys) |
| `ELEVENLABS_API_KEY` | Studio Thai MP3s. [ElevenLabs API keys](https://elevenlabs.io/app/settings/api-keys) |
| `ELEVENLABS_VOICE_ID` | Optional. Defaults to a male voice for ครับ and a female voice for ค่ะ. Model is `eleven_multilingual_v2`. |
| `CONVEX_URL` | Server tracker at `/api/requests`. Use the `https://….convex.cloud` deployment URL. |
| `CONVEX_SERVER_SECRET` | Long random string. The same value must be set on the Convex deployment. |

Convex, once:

```bash
npx convex dev
```

That logs you in, creates the `requests` table from `convex/schema.ts`, and prints the deployment URL. Put that `https://….convex.cloud` URL in `CONVEX_URL`. Then set the same random string in both places:

```bash
npx convex env set CONVEX_SERVER_SECRET <your-long-random-string>
```

The status pipeline and fields live in `convex/requests.ts`. Each row is stored for one signed-in person. Calls that do not present the server secret are rejected.

If a key is missing or a provider errors, that step falls back to Demo and the stage path still finishes.

## For contributors

- Presets, providers, hours, and rule briefings live in `lib/catalog.ts`. Thai scripts live in `lib/messages.ts`.
- Keep Demo Mode working with zero keys. Do not make a key required for `npm run dev` or `npm run build`.
- Curated places are public desks (immigration, HomePro, Scooter Hub, Fleet CNX, CM Mediclinic, Chiang Mai Ram, Bangkok Hospital Chiang Mai). The rules panel is a briefing, not legal or medical advice. Confirm before you go.
- The 90-day copy tells people the Airport Road office, not the old Promenada desk.
- Run `npm run build` before you push.
