# Lucky's Building Site

A browser-based educational game for 3-year-olds learning digit recognition (1–10), counting, and simple addition. iPad-first, voice-driven, no fail states.

## Run locally

```bash
npm install
npm run serve
# open http://localhost:5173
```

## Test

```bash
npm run test          # unit + e2e
npm run test:unit     # node --test on pure helpers
npm run test:e2e      # Playwright in chromium + iPad Pro 11
```

## Deploy

It's a static site. Drop the project root onto any host (GitHub Pages, Vercel, Netlify, S3) — no build step. Make sure ES modules are served correctly (most hosts do this by default).

## On-device test (the real test)

Open the URL on the actual iPad in Safari. Confirm with the child watching:

- [ ] Voice on the home screen sounds clear and friendly (we prefer female TTS voices)
- [ ] Each game's voice prompt is intelligible
- [ ] Block / numeral / brick taps register first time
- [ ] He understands COUNT without parent help — the entry-point game
- [ ] He understands BUILD (counting toward a target) without help
- [ ] He understands LIFT (tap the named number) — the hardest one for a non-reader
- [ ] ADD makes sense once he's confident with LIFT
- [ ] He stays engaged for ≥5 minutes
- [ ] Mute toggle works (tap gear, tap Mute)
- [ ] Reset works (long-press gear 1.5s, tap Reset, confirm)
- [ ] Change name works (long-press gear, tap Change name, type)
- [ ] No crashes after rapid tapping

## Games

- **COUNT** (start here) — *"How many apples?"* with N emoji on screen, kid taps the right numeral from 3 options. Different object each round.
- **BUILD** — Tap to drop blocks on a tower; static target on the left, growing counter on the right. Voice speaks each count: *"one, two, three..."*
- **LIFT** — *"Lift the FOUR!"* Three numerals hang from a crane; kid taps the right one.
- **ADD** — Pre-built brick wall + voice *"You have two. Add one more!"* Visual equation builds as he taps. Higher levels switch to multiple-choice answers.

All four games progress through 5 levels of difficulty, auto-advancing as the child completes rounds. Progress saves automatically per child per browser.

## Architecture

See `docs/superpowers/specs/2026-05-02-lucky-building-site-design.md`.

Short version: vanilla JS ES modules, hash router, four game modules (`js/games/`), shared `audio.js` + `progress.js`, no framework.

## Adjusting for your child

- **Different name?** Long-press the gear on the home screen → Change name.
- **Mute when needed?** Tap the gear (single tap) → Mute.
- **Reset progress?** Long-press the gear → Reset.
- **Adjust level pools / round count?** Edit the `LEVELS` array at the top of each `js/games/*.js` file. The data shape is documented in the spec.
