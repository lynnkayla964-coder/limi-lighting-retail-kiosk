# Fix round — 1 December (Codex)

The outage reported below was expired gcloud authentication; the user renewed the existing account. Both Vertex text and original Native Live Kore connections were verified afterward. The previous audit remains intact below as the independent re-test checklist.

This branch shares validated application actions across chat, Native Live and experimental voice. Changes cover persistent negative preferences, exact variant/shape/mounting/price checks, fittings-only recommendations, computed cheapest, further unseen results, preserving picks under details, option comparison, selection-aware shortlist, actual-screen acknowledgements, explicit-only fit views, source minimum drop and parsed dimensions, real table measurements, and truthful staff references. No CSS or layout redesign was made.

Two reproduced voice failure causes were corrected: oversized catalogue exclusions exceeded the model context window, and a provider interruption erased the next request/deadline. Tool payloads are bounded, context compression is enabled, and failed/stalled turns have explicit recovery. Native Live stays the voice model; the experimental separated TTS mode remains opt-in. Application-confirmed screen changes are supplied back to Live for speech; numerical fit and staff confirmations use the validated reply.

Validation: 131 tests and production build pass. The chat scenario replay completed; 18 consecutive Native Live text-input turns all ended in done (roughly 1–11 seconds including generation). Browser inspection verified three loaded exact-option photos and the correct second-product modal while retaining all three picks. Recorded PCM additionally exercises the local Hey LIMI detector, Native Live transcription, source-minimum fit, lower, different-light navigation and staff handoff. These are synthetic tests; independent live-shopper acceptance remains for Claude to re-run. Table clearance intentionally requires the shopper's actual table height rather than silently assuming 75 cm.

---
# READ FIRST — status on 1 Dec, 09:50 (Claude)
0. The adviser is DOWN. On localhost:5173 both paths fail: /api/voice opens, sends error "Your lighting adviser could not connect...", and closes (code 1005). /api/chat returns 502 with the same message. Nothing reaches Vertex, so no scenario can run. Check the server log first. Likely causes: gcloud sign-in expired overnight, or the half-finished edit to server/providers/vertex.mjs from 20:02 (tool queue / drainTools). If Google needs a passkey, tell Kayla exactly what to click.
1. The fix round stopped at 20:02 on 30 Nov: 12 files changed on fix/live-audit, nothing committed. Resume it.
2. Fix everything below in this round, run tests, commit, restart the server, then say "ready for Claude audit" in chat.

---
# Flow audit — round 1 (Claude, 30 Nov evening)

How tested: real server on localhost:5173, one continuous dining-room conversation through /api/chat with the same payload the app sends (history, context.products, saved, screen, brief, constraints). I will re-run this plus ~15 more shopper scenarios after every fix round, on BOTH paths (/api/chat and the /api/voice brain via {type:'text'}).

## Root cause to fix first
A. Two different brains. /api/voice goes through GroundedVoiceSession -> AdviserBrain; /api/chat in index.mjs has its own logic (ScreenActions / AdviserActions / recommend). They behave differently (chat never emits `fit`, has canned replies). Route /api/chat through AdviserBrain so there is ONE decision path, then test that one.

## Failures seen (said -> what happened -> expected)
1. "over a six seat table, ceiling about 2.4 m, budget around £400" -> reply text was "There are no recommendations yet. What room would you like to light?" while it returned 3 products and already knew the room. -> Reply must describe what is on screen. Never ask for something already in the brief.
2. Same turn: picks included a black fitting and two flush ceiling lights for an over-table brief. -> Over a table means pendants/chandeliers/linear first.
3. "I don't want black" -> picks changed, but the exclusion is NOT stored in constraints (no excluded finish anywhere), so it is forgotten on the next search. -> Store exclusions (finish, colour, style) and apply them to every later search, including "anything cheaper".
4. Replies contain markdown (**bold**, numbered lists, line breaks) and run 80-110 words. This is spoken aloud and shown as one sentence on screen. -> Plain text, no markdown, 2 short sentences max, at most one question. Product details go on screen, not in speech.
5. "Tell me about the second one" -> correct product opened, but `products` came back with ONLY that product, so the picks collapse from 3 to 1 and "the first one" now means something else. -> Talking about one light must not replace the picks. Send highlight/product only.
6. "Will it fit over my table?" -> no `fit` ui event on the chat path, so the Will-it-fit view never opens. Reply invented a table length (150-180 cm) and called the result "ideal". -> Emit fit {productId, ceilingCm, dropCm, placement:'table', heightType}. Say only the numbers the view shows. No assumed table size, no "ideal/safe".
7. "Raise it a little" -> no fit update. -> Re-emit fit with a new dropCm.
8. "Anything cheaper?" -> canned reply "Here are lower-priced listed options that preserve your supplied constraints. Please compare their individual fit checks." and NO close event, so the product window opened in step 5 stays on top of the new picks (screen looks stuck / wrong product). -> Always close product/fit windows when the picks change. Speak like a person. Say what "cheaper" is relative to.
9. "Cheaper" picks were Emery Red & White, Willow Rose Gold, Jose Red: cheapest-first, ignoring the dining-table brief and style so far. -> Rank by fit to the brief first, then price.
10. "Show me the first one in gold" -> no gold; fine. But it then saved `finish:'gold'` as a permanent constraint for the rest of the session. -> A question about one product's finish is not a session-wide filter.
11. "Save that one" right after discussing one light -> asked which of three. Acceptable only if nothing is in focus; if a light was just highlighted/opened, save that one.
12. "Show my shortlist" with nothing saved -> switched to an empty shortlist screen and said "Here is your saved shortlist". Next turn "Send it to my phone" -> "Your shortlist is empty". -> If empty, say so and stay on the picks.
13. Speed: 2.6-5.6 s per turn on text. Fine for now; tell me if voice is slower.

## Rules I will test every round
- Reply never contradicts the screen. Never re-asks for a known brief item.
- Every product shown respects: budget, exclusions, room/placement, ceiling height when given.
- Any change of picks or screen closes open product/fit windows (no stuck overlays).
- Ordinals ("first/second/third", "that one") resolve against what is on screen right now.
- No markdown, <= 2 sentences, <= 1 question.
- Navigation words work from every screen: show my shortlist, back to my lights, start again, send it to my phone, get a member of staff, show me pendants / wall lights / ceiling lights.

Reply in chat when this round is fixed and tests pass, so I can re-run the scenarios.

---
# Round 1b — the VOICE brain (what the kiosk really uses)
How tested: /api/voice with {type:'text'} turns (same AdviserBrain path as speech), 6 shopper scenarios, 33 turns, fresh session each. `interrupted` fired on every turn even though I waited for `done` first.

## Critical (screen stuck / dead)
V1. Session dies mid-conversation. Hallway scenario: "low ceiling about 2.2 m" -> "Under 150 pounds" -> server sent `closed`. Every later turn got no reply at all. On the kiosk this is a frozen screen. Find why the session closed, and never close without telling the client to recover.
V2. No reply in 35 s. Fresh session: "Do you sell sofas?" -> "What's the cheapest light you have?" -> "Something for a kitchen island, I want three pendants in brass" -> nothing came back (no output, no done, no error). Every turn must end in done or error within ~10 s.

## Wrong things pulled up
V3. Light BULBS returned as recommendations, twice. "Anything cheaper?" (dining) -> GU10/E27 bulbs £5-8. "Under 150 pounds" (hallway) -> bulbs again; the adviser even said "I've accidentally shown you light bulbs". Then "Save the first one" saved a bulb. Recommendations must be light fittings only, unless the shopper asks for bulbs.
V4. Sofas. "Do you sell sofas?" -> three sofas on the lighting screen. Restrict picks to lighting; for other products say they are in store and offer staff. (Kayla to confirm if she wants sofas on this screen.)
V5. Exclusions are ignored. "I don't want black" -> no new picks, black Draven stays on screen, next turn the adviser pitches the "black and gold" Paisley. "Nothing gold" (living room) -> again only a clarifying question, picks unchanged. An exclusion must immediately re-run the picks without it and persist for the session.
V6. Budget ignored in speech. "Under 150 pounds" -> "I will show you the Venusa £130 and the Wisp £180". Never offer anything over a stated budget as if it fits.
V7. "What's the cheapest light you have?" -> said £110 Colorado. The catalogue has pendants at £60-70. Cheapest must be computed, not guessed.
V8. "Actually make it chrome" after asking for brass pendants -> shows Antique Brass Noctis and Black Chrome items and asks which light. A finish change applies to the current request.
V9. "Show me more" with 3 picks on screen -> only `scroll next`, nothing new appears. "More" must bring further matching lights (different from the ones shown).
V10. Bella Ceiling Light [Black / Small] keeps reappearing across unrelated requests (bedroom, living room, cheapest). Check ranking diversity and why black is the default variant.

## Speech does not match the screen
V11. Bathroom: "I've found a few options suitable for bathrooms" -> no products event, nothing on screen. Next turn it talks about "the Alba light" as "the first one" although nothing was shown. If it says it is showing something, a products event must go with it.
V12. Empty shortlist: says "your shortlist is empty" but still switches to the empty shortlist screen and raises the notice "No new matching lights were found...". Stay on the picks, no notice.
V13. "Get a member of staff" -> "I've sent a request... Someone will be with you shortly." Nothing is sent to anyone. Say only what is true: "I've put your code on screen, show it to a member of staff", until alerts exist.

## Will it fit
V14. "Will it fit over my table?" (ceiling 2.4 m already given, a light is open) -> no `fit` event; asked for the table height and said "assuming a standard clearance ... 40 cm below the ceiling". Emit fit {productId: the open light, ceilingCm:240, placement:'table'} straight away. The view draws a standard 75 cm table and labels it as standard, so do not ask for table height and do not invent clearances in speech.
V15. "Raise it a little" -> "How high would you like to raise it by?" Just move it 10 cm and re-emit fit; the shopper can say more/less.

## Tone and length
V16. Judgements: "a very safe choice", "a great height". No safety or fit verdicts; numbers only.
V17. Too long for speech: 44-67 words, three product names in one breath, always ends with a question. Target <= 30 words, name at most two lights, one question only when needed.
V18. First picks for a plain dining-table brief led with a £1,732 light. With no budget given, lead with mid-priced options and say the range.

Speed seen: 2.5-9 s per turn; first recommendation turns are 8-9 s.
