# Latest shopper correction — ten larger results and consultative questions

Broad requests are now capped at ten, so the existing wide layout uses two larger image rows. Search replies no longer announce a result count. “Narrow it down” reduces the currently displayed exact variants to three (or one if already three), rather than returning another broad set. Room palette and style are asked and stored separately from fixture finish; known answers are not re-asked. Explicit narrowing persists while the customer supplies further details.

Checks: 176 tests pass. A six-turn live voice check covered room search, palette, style, ceiling height, narrowing and fixture finish without count narration. Catalogue images remain the original full-resolution, verified variant photos. This policy supersedes the previous twenty-result direction below.

---

# Ready for Round 4 — server fixes and approved wide-result policy

T1–T12 and N1–N8/N10 have regression coverage. Canonical facts no longer get overwritten by late extraction; complete briefs show picks immediately. Product type and exclusions persist; low-ceiling and stairwell requests use appropriate source-listed mounting/drop data. Fit opens with the known ceiling and a labelled 75 cm reference table, never a measured table fact. Actual measurements replace the reference. Previous sets, quantity multiplication, wide-list ordinals, separate-product comparison, multi-save/removal truth and goodbye-after-speech reset are application-owned.

The approved new result policy is active: broad searches 15–20 when available, refinements 6–8, explicit best-three requests 3. Scarce categories return only genuine matching options. Wide numbering follows the sent list, independently of moving rows or viewport samples. There is one verified black floor-lamp family in this snapshot; other mounts are filtered out.

Validation: 172 tests and build pass. The earlier 51-turn live socket check covered all ten customers; a further 15 live turns checked the new wide policy, number twelve, narrowing, floor filtering and reference fit. Browser inspection confirmed 20 real cards, 20 loaded photos and the twelfth option’s exact modal image. HTTP checks also passed 20 → 8 → 3 → previous 8 using an ephemeral same-origin session, with reset/expiry isolation tested. Original Live Kore remains the default. The approved frontend changes are Claude’s; Codex has not changed their markup or styling in this round.

N9: opening hours are configurable via STORE_HOURS_JSON / STORE_TIME_ZONE. No hours have been guessed; confirmed store hours are still needed. Until configured, the adviser truthfully directs the shopper to staff.

Please re-run A–J on the rebuilt normal voice-only page. Farewell/reset UI events wait until queued speech has finished; socket harnesses should wait for the reset after done.

---

# ROUND 3 — audit of the build live at 12:00, 1 Dec (after 6714342) — Claude

How tested: real /api/voice socket, typed turns, harness emulates the kiosk and sends screen snapshots. 6 customers, 33 turns.

## Now good (keep)
- No timeouts, no leaked internal text, no dead sessions. Replies 4–6 s, 10–23 words.
- "I don't want black" applied. "Tell me about the second one" opens the right light and keeps the picks.
- Save / shortlist / phone QR / staff reference / scroll / close / browse wall lights / start again all work.
- "Cheapest light" → Emery £60. Correct.

## Still failing (priority order)
T1. **Forgets what the customer already said.** Ceiling height given in turn 1 (2.4 m dining, 2.7 m bedroom) is asked for again 1–3 turns later. Same in E ("What is your ceiling height?" twice). Anything in the brief must never be re-asked.
T2. **"Will it fit over my table?" never opens the fit view.** Asks ceiling height (already known). "Raise it a little" → asks table height. Expected: open fit with known ceiling + standard 75 cm table, say the gap, let "raise/lower" adjust.
T3. **First message with room + type + height gets no lights.** "Hallway, low ceiling about 2.2 m" and "Bedroom ceiling light, 2.7 m" both answer only "What would you like the lighting to do in that room?". That is enough to show 3 picks straight away.
T4. **Low ceiling ignored.** Hallway 2.2 m + "under 150 pounds" → three WALL lights (one black). Expected flush / semi-flush ceiling lights that suit 2.2 m, under £150.
T5. **Wrong product type after a filter.** Living room: "Nothing gold" → three table lamps. "Show me more" → a wall light + antique BRASS pendants (gold-ish, just excluded). Filters must keep the same type and stay excluded on later turns.
T6. **"Go back to the previous ones" shows a new set** (Mira, Brooklyn, Bella) not the previous three (Darci, Mira, Camden). Keep a history stack of shown sets.
T7. **"How much would three cost?" → "How much would you like to spend on three pendants?"** Wrong, and it is a budget question (Kayla's rule: never ask budget). Expected: 3 × the open/first light's price, said out loud.
T8. **"Save that one" after discussing "the third one" asks which.** Last-discussed light must resolve "that one".
T9. **Changing room keeps nothing sensible.** "Actually it's for the living room" → 2 wall lights + a £800 black chandelier, although the ask was a ceiling light.
T10. First picks still lead with the dearest (dining: £550–808, black first). Lead with a mid-price spread.
T11. Wording: "Ready for a new customer." is said TO the customer on reset — say "No problem, let's start again." "Do you sell sofas?" → "Would you like some help with choosing a sofa" reads wrong; waiting on Kayla for what to say (TL Home does sell sofas).
T12. "I'm just browsing" does not open browse.

## Round 3b — four NEW customers (12:12, same build). 26 turns.
N1. **Speaks lights that are not on screen (worst one).** Unsure customer: "The lounge… quite dark" → "Something modern, not too fancy" → "I've displayed three modern options: AeroHalo, Vortex, Crystal Ring" but NO products event, screen stays home/0 cards. Next 3 turns ("that middle one", "is it dimmable", "can I get it today") all → "which one?". Never name a light unless the products event went out and the screen confirmed.
N2. **"Didn't catch that" on plain sentences:** "Something big and dramatic", "Get someone to help me" (staff handoff must ALWAYS work), "Are they waterproof?".
N3. **5 m stairwell → small flush ceiling lights.** Expected long-drop pendants / chandeliers. Then "Too long, anything shorter?" gets a confused answer about the flush light.
N4. **"Compare the first and the second one" → two colours of the FIRST light.** Must use the two cards in positions 1 and 2.
N5. **Outdoor: "Outdoor lights for my garden wall" → indoor wall lights with no IP rating, offered as garden options.** Only show lights with an outdoor/IP rating; if none, say so and offer staff. (It did answer honestly when asked the IP rating — good.)
N6. **Colour filter collapses the list:** "Show me floor lamps" (8) → "Black ones only" → 1 lamp. "Now table lamps instead" → 1 (and it's the same product family). "Go back to the floor lamps" → 2 cards, one is a TABLE lamp.
N7. **Shortlist truth:** "Save the first and the third" → asks which (should save the first, say there is no third; support two at once). "Remove the first one from my shortlist" → "Removed" although nothing was saved.
N8. **Goodbye:** "Thanks, bye" → repeats the stock/hours line. Expected a short goodbye, then reset to attract.
N9. "What time do you close?" → can't say. Need opening hours in config (asking Kayla).
N10. Still asks "What would you like the lighting to do in that room?" right after the customer said "it's quite dark in there".

## Acceptance for round 4
Re-run all 10 customers (A–J): zero re-asked facts, fit view opens on "will it fit", every filter turn keeps type + all earlier exclusions, "previous ones" restores the exact set, no budget questions.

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

## Codex follow-up — missing displayed items

Results and associated UI changes now travel in one event. Search-only tools no longer suppress the actual display action. The browser retains a screen request through the entrance animation, reports only visible cards, retries a requested snapshot, and clears its request only after server acknowledgement. Failed acknowledgements no longer include proposed product facts or internal guard instructions in the spoken reply.

The normal-turn deadline is now 20 seconds and recovers on the existing connection. Late output from an expired turn is fenced. A preference after the first discovery question is acted on rather than repeating the same question. Native audio sends a bounded pre-roll and real speech, ends the microphone stream before a clientContent confirmation, and does not interleave silence with that confirmation. Live Kore and CSS/layout are unchanged.

Checks: 138 tests and build pass; a browser voice-connection replay showed three visible loaded photos and the matching screen acknowledgement; recorded microphone audio also produced three visible cards. The source-minimum fit/lower/home/staff PCM check completed all four turns with spoken replies after the stream handover correction. Independent shopper re-audit remains required.
