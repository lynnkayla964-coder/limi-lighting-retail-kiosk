# Developer handoff

## Current status

This baseline deliberately preserves the current working tree before audit fixes. The user asked for a public repo and a WhatsApp handoff first, then fixes. The original conversational Live Kore voice is restored as the default; budget questions are optional/customer-led. The catalogue import, phone transfer and test scaffolding exist, but real-user testing found substantial state/selection/UI mismatches.

Do not describe this snapshot as ready to deploy to a store. See KNOWN-ISSUES.md for the live audit, and AUDIT-FLOW.md for a separate text-path QA report. The latter's initial description of the voice path is outdated: default voice is **VoiceSession / Gemini Live**, not GroundedVoiceSession.

## Setup and integration boundaries

1. Follow README.md; provide your own approved project access and gcloud login. No credentials should be shared through the repo.
2. Default service is port 5173. Use a separate port (for example `PORT=5174 npm start`) for experiments so an active shopper demo is not interrupted.
3. The API accepts localhost for kiosk-only operations. Phone transfer uses scoped, single-use/expiring LAN URLs. Do not expose this prototype directly to the public internet.
4. The default Live voice, `/api/chat`, and experimental grounded brain have differing decision paths. Unify validated state and actions **without changing the approved Live Kore voice or making replies scripted**.
5. Frontend layout/CSS is managed separately. Preserve class names, JSX layout and the voice contract; coordinate structural changes such as variant comparison with the frontend owner.

## Frontend contract

- `.shell.hero` / `.shell.docked`; `data-voice=off|connecting|listening|thinking|speaking`.
- WebSocket events include `input`, `output`, `audio` (24 kHz mono PCM16), `products`, `brief`, `highlight`, `ui`, `ui-batch`, `done`, `interrupted`, `closed`, `error`.
- Product results retain `{id, reason, checks}` plus exact `variantId`, `variantTitle`, selected price and verified local image when available.
- UI actions: browse, picks, home, shortlist, save/unsave, product, close, phone, staff, photo, scroll, reset, and fit.
- Fit uses the exact variant's minimum installed drop. Never substitute body height for installed drop, infer measurements from a photo, assume a table height, or certify installation safety.

## Sharing behavior

Photo links: one upload, up to 10 minutes, local transfer then explicit/default prototype search using Google. Shortlist links: 30-minute snapshots. Staff action creates a retrievable local reference; it does **not** notify an external staff service. No checkout, order, reservation or till integration exists.

## Fix priority

First: one authoritative current screen/brief/variant state, negative constraints and shape/size enforcement. Then: accurate fit placement and dimensions, selection-preserving finish changes, genuinely new alternatives, and variant comparison. Preserve original Live voice, natural question-led discovery, and no unsolicited budget prompts.
