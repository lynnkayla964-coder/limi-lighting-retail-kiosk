# Developer handoff

For the LG showroom, see [the TV handoff](LG-TV.md) for the integration branch, preview and device workflow.

## Current status

The pre-fix snapshot remains tagged `pre-audit-fixes-2026-11-30`. This branch contains the 1 December fixes and is ready for independent shopper-scenario review. The original Gemini Live 2.5 Kore model remains the default voice. No unsolicited budget questions.

Chat and voice share AdviserBrain, AdviserActions, ScreenActions and FitPlan for validated selection/state. Native Live keeps conversational speech; explicit actions are applied by the application and then confirmed by the same Native Live voice. Fit numbers, missing measurements and staff statements use the validated reply. The experimental separated ASR/TTS mode remains opt-in.

## Setup and integration boundaries

1. Follow README.md; provide your own approved project access and gcloud login. No credentials should be shared through the repo.
2. Default service is port 5173. Use a separate port (for example `PORT=5174 npm start`) for experiments so an active shopper demo is not interrupted.
3. The API accepts localhost for kiosk-only operations. Phone transfer uses scoped, single-use/expiring LAN URLs. Do not expose this prototype directly to the public internet.
4. Keep the shared application controller authoritative. Do not change the approved Live Kore voice or replace its conversational delivery with the experimental TTS pipeline.
5. Frontend layout/CSS is managed separately. Preserve class names, JSX layout and the voice contract; coordinate structural changes such as variant comparison with the frontend owner.

## Frontend contract

- `.shell.hero` / `.shell.docked`; `data-voice=off|connecting|listening|thinking|speaking`.
- WebSocket events include `input`, `output`, `audio` (24 kHz mono PCM16), `products`, `brief`, `highlight`, `ui`, `ui-batch`, `done`, `interrupted`, `closed`, `error`.
- Product results retain `{id, reason, checks}` plus exact `variantId`, `variantTitle`, selected price and verified local image when available.
- UI actions: browse, picks, home, shortlist, save/unsave, product, close, phone, staff, photo, scroll, reset, and fit.
- Fit uses the exact variant's minimum installed drop. Never substitute body height for installed drop, infer measurements from a photo, assume a table height, or certify installation safety.

## Sharing behavior

Photo links: one upload, up to 10 minutes, local transfer then explicit/default prototype search using Google. Shortlist links: 30-minute snapshots. Staff action creates a retrievable local reference; it does **not** notify an external staff service. No checkout, order, reservation or till integration exists.

## Independent audit priority

Re-run the original issues against the acknowledged screen/brief/variant state, negative constraints, shape/size enforcement, accurate fit placement and dimensions, selection-preserving finish changes, genuinely new alternatives, and variant comparison. Preserve original Live voice, natural question-led discovery, and no unsolicited budget prompts.
