# LIMI lighting retail kiosk

Work-in-progress customer-side showroom prototype. Voice starts with **Hey LIMI**; the kiosk is voice-operated, with phone QR upload, catalogue recommendations, product/finish selection, shortlist and a height/clearance illustration.

**Round 7 full audit: 490/501 original customers clean (97.8%), 38/40 additional wording cases (95%), 2.69-second median, zero timeouts. Subsequent focused fixes and recorded-audio checks are documented in AUDIT-FLOW.md. 265 regression tests pass; physical kiosk acceptance remains separate.** See [HANDOFF.md](HANDOFF.md) and [KNOWN-ISSUES.md](KNOWN-ISSUES.md).

For LG development, start with the [LIMI Lighting TV handoff](LG-TV.md). It covers the remote, Companion, local preview and release workflow.

## Run locally

Requirements: Node.js 22+ (tested on 26), Python 3.12 recommended, Google Cloud CLI, and an approved Google Cloud project with Vertex AI access for the models below.

```sh
npm ci
cp .env.example .env
# Edit GOOGLE_CLOUD_PROJECT in .env. Never commit credentials.
gcloud auth login
LIMI_SETUP_PYTHON=python3.12 npm run setup:wake
npm run build
npm start
```

Open http://localhost:5173/. Grant the kiosk microphone access. For hands-free audio, provision Chrome autoplay once; on macOS `sh scripts/open-kiosk.sh` opens an isolated Chrome app profile with the autoplay flag. Other systems can launch Chrome/Chromium with `--autoplay-policy=no-user-gesture-required --app=http://localhost:5173/`.

`?touch` enables desktop test controls and disables the local wake listener. Default mode is non-touchable. The phone and kiosk must share a reachable LAN for photo/shortlist QR links.

## Voice and AI

- **Default:** original Gemini Live `gemini-live-2.5-flash-native-audio`, internal voice `Kore`; public identity is only “your lighting adviser”.
- Text/vision reasoning: Gemini `gemini-3.8-flash` through Vertex AI. Free-form intent classification uses `gemini-3.1-flash-lite` with a bounded retry; exact navigation and known source-fact questions stay local. `LIMI_INTENT_MODEL` can configure that separate classifier; the default uses `MINIMAL` thinking, which must be supported by the chosen model.
- Wake phrase: local Vosk English recogniser; standby microphone audio stays on the kiosk.
- `LIMI_VOICE_MODE=grounded` is an experimental separated transcription/reasoning/TTS implementation. The user rejected its scripted feel. **Do not make it the default or replace the Live voice without agreement.**
- No proactive budget question. Honour a volunteered limit; discuss price when shoppers ask for cheaper/affordability options.

Classification is shared by chat and Native Live turns. New numeric/finish/room facts carry literal evidence from the current words; source-backed safety and suitability filters stay authoritative. Spoken GBP limits and ranges also use local number parsing. Phone sharing can use the displayed exact options when the shortlist is empty, without silently saving them.

Google authentication uses the local `gcloud` account; set `GCLOUD_BIN` if needed. No credentials, tokens, service-account files or API keys are provided here.

## Catalogue

Public TL Home snapshot: **381 public records, 896 variants, 1,940 gallery images**, including 187 lighting products. The administrative payment-link entry is hidden from shopper results. Catalogue descriptions, dimensions, options, availability and image provenance are retained in `public/catalogue.json` / `public/full-catalogue.json`.

623 of 647 lighting variants have a verified specific photo mapping. The other 24 show an unavailable placeholder on explicit inspection; default recommendations favour options with verified photos. These are dated public records, not live retailer inventory or installation certification. Catalogue copy and photographs originate from https://tlhome.co.uk/; source URLs remain with each record.

`npm run catalogue` refreshes public pagination, source pages and images. Respect retailer rate limits; the importer retries and retains a local source cache under ignored `work/`.

## Checks

```sh
npm test
npm run build
```

265 regression tests pass in this fix round. Synthetic happy-path checks do **not** establish real-shopper acceptance; the live user audit exposed the failures listed in KNOWN-ISSUES.md. Use synthetic/public inputs for early testing. Real customer data must remain within LIMI's approved infrastructure; the current cloud prototype is not the sovereign production deployment.

## Code map

- `src/`: existing React UI, microphone/playback and local wake client.
- `server/index.mjs`: HTTP routes, photo/chat orchestration and WebSocket sessions.
- `server/voice-session.mjs`: default Live voice coordination.
- `server/providers/`: replaceable model/speech adapters.
- `server/catalogue*.mjs`, `recommend.mjs`, `adviser-actions.mjs`: retrieval and variant suitability.
- `server/screen-actions.mjs`, `fit-plan.mjs`, `handoff.mjs`, `photo-share.mjs`: validated UI actions and temporary sharing.
- `shared/`: fit calculations and canonical option values.
- `test/`: unit/regression checks. Local recordings, audit captures, credentials, builds and dependencies are excluded.

Broad searches show up to 10 verified catalogue options when available, refinements 6–8, and explicit best-three requests 3. Wide-list card numbers retain the server-sent order. Store hours are optional confirmed configuration in `STORE_HOURS_JSON` with `STORE_TIME_ZONE`; empty configuration stays unknown. HTTP kiosk sessions are short-lived and kept in process memory, cleared on customer reset.

Search speech asks about the room’s existing colour scheme and style instead of narrating option counts. “Narrow it down” selects a smaller set from the displayed options; subsequent answers preserve that narrowing. Broad searches use the existing larger two-row picture presentation.

The prototype uses `europe-west4` for the original Native Live Kore voice. This region was verified during the Round 6 audit after the US region returned resource-exhaustion errors. Credentials are cached only until their actual Google expiry (with a safety margin), and transient Live disconnects have bounded recovery. Known prices, options and dimensions are answered locally; the native voice writes conversational wording without a second text-model call.

Run `npm run audit:voice` against the running local kiosk to execute the same 501 synthetic customers / 1,192 voice turns from Claude's audit. This makes live calls to the configured provider, with four concurrent sessions by default. It emulates screen acknowledgements and checks wire events; it does not replace a real microphone/speaker or visual kiosk check. Results go to `work/shopper-audit-results.json`. Use `AUDIT_IDS=M09,C10 npm run audit:voice` for a focused check. The full run exits unsuccessfully below 95% clean, above a 5-second median, for any safety-filter failure, or below 90% in a critical group.
