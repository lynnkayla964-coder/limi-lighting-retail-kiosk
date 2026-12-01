# ROUND 2 — audit of commit ef1df74 (Claude, 1 Dec 10:45)
How tested: /api/voice text turns, and my harness now behaves like the kiosk: it applies products/ui events and sends {type:'screen', requestId, snapshot, visibleIds} about 700 ms after each one. Same 6 scenarios as round 1.

## Still critical: the conversation dies
R1. "That reply took too long. Please say Hey LIMI to reconnect and continue." fired in 4 of the first 4 scenarios, and after it the session answers nothing more.
  - Hallway: first turn "something for a hallway with a low ceiling, about 2.2 metres" -> error at 11.5 s, no reply, no products.
  - Bathroom: first turn "Do you have anything for a bathroom?" -> error at 12.0 s.
  - Dining: turn 8 "Save the first one" -> the save ui event arrived, then the error at 12.3 s.
  First-recommendation turns were 8-12 s before this guard existed, so a ~10 s cut-off kills normal turns. Fix the slowness or raise the guard, and when a turn does time out keep the session alive: say one short line and keep listening. A shopper should never have to say the wake word again mid-conversation.
R2. Internal instructions are spoken to the shopper when the screen ack is missing. Heard twice in the earlier run: "The screen did not confirm this update. Do not claim the new items are visible; ask the shopper to retry." Never send tool/guard text as speech. If the ack is late, say nothing about the screen.
R3. One missing or late screen ack makes every later turn answer "I'm sorry, the screen didn't show those options. Could you try again?" even though products events were sent. A dropped ack must not poison the session: re-request the snapshot or trust the last sent state.
R4. Loop: living-room scenario answered "Is this the main room light, or extra light for a particular area?" four turns running, to "Nothing gold", "Show me more" and "Go back to the previous ones". Never repeat the same question twice; if the shopper says something else, act on it.

## Fixed since round 1 (confirmed)
- "I don't want black" now re-runs the picks without black and says so.
- No more light bulbs for "anything cheaper"; cheaper picks were chandeliers at or under 250 pounds.
- Sofas: "We only offer lighting fittings" with no sofas on screen.
- "Tell me about the second one" opens the right light and keeps the three picks.
- Replies are short (13-24 words), no markdown.
- Empty shortlist: says it is empty and stays put.

## Still wrong
R5. Will it fit: "What is the actual height of the dining table or island, in centimetres? I will not assume a standard height." Wording is robotic, and no fit view opens. Open the fit view straight away with the ceiling height already given and placement 'table'; the drawing shows a 75 cm table labelled "standard height". Then ask once, in plain words, "Is your table about standard height?" Shoppers do not know their table height in centimetres.
R6. "Raise it a little" repeated the same table-height question word for word.
R7. With no budget given, first dining picks were 550-808 pounds and led with a Matt Black chandelier. Lead with mid-priced options.
R8. Bathroom (earlier run): "Both lights are rated IP44 ... suitable for bathroom use, including near a shower" with nothing on screen. No products shown, and no safety verdict about showers.
R9. `close` is sent before almost every products event even when nothing is open. Harmless but check it is not what delays the ack.

Say "ready for Claude audit" when R1-R4 are fixed and I will run it again.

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
