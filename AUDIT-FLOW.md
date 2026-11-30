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
