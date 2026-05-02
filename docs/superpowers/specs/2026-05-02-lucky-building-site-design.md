# Lucky's Building Site — Design Spec

**Date:** 2026-05-02
**Author:** Pranav Revankar
**Status:** Draft → pending user review

## Purpose

A browser-based, iPad-responsive interactive game for a 3-year-old (Lucky) to learn:

1. **Number recognition** — connect digit shapes (1–10) to spoken counts he already knows
2. **Counting** — reinforce 1–10 in context
3. **Simple addition** — single-digit sums up to 10

The child plays solo, so the game must use spoken voice prompts, large touch targets, and zero text the kid is required to read. There are no fail states, no time pressure, and no losing — every interaction either advances or gets gently redirected.

## Player profile

- 3 years old
- Counts 1 → 10 verbally
- Cannot recognize written digits yet
- Cannot read words
- Plays solo on iPad in the browser

## Scope (v1)

**In scope:**
- Home screen with 3 game tiles
- Three games: BUILD (counting), LIFT (recognition), ADD (addition)
- Per-game level progression with localStorage persistence
- Voice prompts via Web Speech API (no audio files)
- Sound effects via Web Audio API (generated, no files)
- iPad-first responsive layout, also works on phone/desktop
- Parent menu (long-press gear) for reset/mute/name

**Out of scope (deferred):**
- Pre-recorded voice MP3s (only if Web Speech sounds bad on iPad in practice)
- Multi-child profiles
- Achievement/sticker collection
- More games beyond the initial three
- Analytics, telemetry, ads, IAP, login, network calls of any kind

## Architecture

**Single-page static site.** No backend, no build step.

```
HOME (3 tiles)  ──tap──►  GAME (build | lift | add)
   ▲                              │
   └─────── home button ◄─────────┘
```

### Tech stack

| Layer       | Choice                            | Why |
|-------------|-----------------------------------|-----|
| Markup      | Hand-written HTML                 | Single page, ~3 scenes |
| Styling     | Plain CSS (no preprocessor)       | Small surface; CSS variables for tokens |
| Logic       | Vanilla JS, ES modules            | No framework needed at this scale |
| Persistence | `localStorage`                    | One JSON blob, no schema migration concerns |
| Voice       | Web Speech API (`SpeechSynthesis`)| Free, works on iPad Safari |
| SFX         | Web Audio API (oscillators)       | Generated tones, no files |
| Graphics    | CSS + inline SVG                  | Sharp at any DPI, easy to recolor |
| Hosting     | Any static host (or `file://`)    | No server requirements |

### File layout

```
lucky-addition/
├── index.html              # home screen + 3 game stages, single SPA
├── styles/
│   ├── base.css            # reset, color tokens, typography
│   ├── home.css            # home screen tiles
│   ├── game-shell.css      # shared: prompt bar, counter, home button
│   ├── build.css
│   ├── lift.css
│   └── add.css
├── js/
│   ├── main.js             # boot, scene router, parent menu
│   ├── progress.js         # localStorage read/write, level math
│   ├── audio.js            # speech + chime + jingle helpers
│   ├── games/
│   │   ├── build.js
│   │   ├── lift.js
│   │   └── add.js
│   └── lib/
│       └── confetti.js     # tiny confetti animation
├── assets/
│   └── (reserved for future PNGs; v1 uses inline SVG only)
└── README.md
```

### Game module contract

Each game in `js/games/` exports an object with this shape:

```js
export const buildGame = {
  id: 'build',
  mount(rootEl, ctx) { /* attach DOM, listeners, audio */ },
  unmount() { /* remove DOM, kill listeners, stop audio */ },
};

// ctx provided by router:
ctx = {
  level: number,                    // current level index for this game
  onAdvance: (newLevel) => void,    // game calls this when level threshold met
  onHome: () => void,               // game calls this when home button tapped
  audio: AudioFacade,               // shared speech + sfx helpers
  childName: string,                // "Lucky"
}
```

Games never touch `localStorage` directly. The router (`main.js`) owns persistence and scene lifecycle.

### Persistence shape

One key in `localStorage`: `lucky.progress`

```json
{
  "name": "Lucky",
  "build": { "level": 0 },
  "lift":  { "level": 0 },
  "add":   { "level": 0 },
  "muted": false
}
```

`level` is the index into each game's `LEVELS` array. Increments via `onAdvance`. Survives reloads. Reset by parent menu.

### Routing

`main.js` reads `location.hash` (`#home` | `#build` | `#lift` | `#add`) and mounts the matching scene. Tapping a tile sets the hash and triggers the route change. Browser back gesture works naturally.

## The three games

All three share:
- Top **prompt bar** (white pill, blue text) showing the current ask in large words; `aria-live="polite"` so screen readers also see it
- **Voice** speaks the prompt automatically on render, and on tap of the prompt bar (replay)
- **Home button** (top-left house icon, ≥80×80 px hit area)
- **No fail state.** Wrong actions get gentle redirection, never a deduction or game-over screen
- Levels auto-advance after the per-game success threshold; no level-select UI for the child
- **Re-entry behavior:** when a child returns to a game, play resumes at the last saved level (not from L0)
- **Max-level behavior:** once the highest defined level is reached, the game replays that level indefinitely (rounds re-shuffle but level does not increment past max)

### 🟧 BUILD — Tower Builder

**Skill:** counting + passive digit recognition.

**Mechanic:**
- Voice: *"Build a tower of THREE!"*
- One large yellow button: **TAP TO ADD A BLOCK**
- Each tap drops a colored block onto the tower with bounce animation, plays rising-pitch chime, and bumps a giant numeral that lives next to the tower
- When count reaches the target: tower bounces, applause jingle plays, confetti pops, auto-advances to next round after ~1.7s

**Levels** (`target` value per round):
```
L0: 2, 3, 2, 3, 4
L1: 3, 4, 3, 5, 4
L2: 4, 5, 6, 5, 4
L3: 5, 6, 7, 6, 8
L4: 6, 7, 8, 9, 10
```
Advance to next level after completing all 5 rounds in current level.

**No-fail behavior:**
- Tapping past the target does nothing (button disabled once target reached, before transition)
- No "wrong" interaction is possible

### 🟩 LIFT — Crane Pickup

**Skill:** active digit recognition (the highest-leverage skill — bridges spoken count and written digit).

**Mechanic:**
- Voice: *"Lucky, lift the FOUR!"*
- A crane silhouette spans the screen with N numerals hanging from cables
- Kid taps a numeral → the chosen one rises with a winch animation
- **Correct:** cheerful *"Yes! Four!"*, numeral floats off-screen, **6 correct answers in a level** → advance
- **Wrong:** soft thud, voice says *"That's a TWO. Try again!"*, numeral falls back, all numerals stay tappable. Round does not progress until correct.

**Levels:**
```
L0: target ∈ {1,2,3},      3 numerals shown
L1: target ∈ {1..5},        3 numerals shown
L2: target ∈ {1..7},        3 numerals shown
L3: target ∈ {1..10},       3 numerals shown
L4: target ∈ {1..10},       4 numerals shown
```
Distractors chosen randomly from the level's pool, excluding the target. Six correct answers → advance.

### 🟦 ADD — Brick Wall

**Skill:** simple addition (sums ≤ 10).

**Mechanic:**
- Wall starts pre-built with `A` bricks visible
- Voice: *"You have TWO bricks. Add ONE more!"*
- Visual equation displayed underneath: `2 + 1 = ?`
- Tap-to-add button. Each tap places a brick on the wall and increments a tally
- Once the kid has added `B` bricks, the equation completes: `2 + 1 = 3` (the answer numeral lands with celebration)
- L3+ switches to multiple-choice: *"How many now?"* with 3 numeral options (reuses LIFT recognition)

**Levels:**
```
L0: A∈{1,2,3,4}, B=1, free-tap mode
L1: A∈{2,3}, B=2, free-tap mode
L2: A∈{1..5}, B∈{1,2}, free-tap mode
L3: same as L2 but multiple-choice answer instead of free-tap
L4: A∈{1..7}, B∈{1,2,3}, multiple-choice; sums always ≤ 10
```
Five correct rounds → advance.

**Constraint:** all sums ≤ 10. Generation rejects (A,B) pairs where A+B > 10.

## Audio strategy

### Voice prompts (`audio.js`)

- Use `window.speechSynthesis.speak(new SpeechSynthesisUtterance(text))`
- Default config: `rate: 0.9`, `pitch: 1.1`, `volume: 1.0`
- Voice selection: prefer voices matching `/en-(US|GB|AU)/`; fall back to default
- iPad Safari requires user gesture before first `speak()` — first interaction (tap on home tile) primes it
- If `muted`, all voice calls are no-ops

### Sound effects (`audio.js`)

All generated via `AudioContext` oscillators (no files):

| Effect       | Implementation |
|--------------|----------------|
| Tap chime    | Sine wave, frequency = ascending C-major scale (523, 587, 659, 698, 784, 880, 988, 1046 Hz) by tap index, 250 ms exponential decay |
| Correct      | 3-note jingle: 659 → 784 → 988 Hz, 110 ms apart |
| Wrong        | Square wave at 180 Hz, 200 ms |
| Confetti pop | White noise burst, 80 ms |

iPad Safari requires `AudioContext` to be created or resumed inside a user-gesture handler. We create it lazily on first tap.

## Visual design

### Color tokens (`base.css`)

```
--c-orange:  #ff6f00   /* numerals */
--c-blue:    #1565c0   /* prompts, UI text */
--c-red:     #ef5350   /* block / brick / truck primary */
--c-yellow:  #ffca28   /* button primary */
--c-green:   #66bb6a
--c-cyan:    #42a5f5
--c-purple:  #ab47bc
--c-brown:   #5d4037   /* ground, wood */
--c-cream:   #fff8e1   /* tray background */
--sky:       linear-gradient(180deg, #7ec8e3 0%, #cce8ff 70%)
--ground:    linear-gradient(180deg, #c89968, #8d6748)
```

### Typography

- System rounded font stack: `-apple-system, "SF Pro Rounded", system-ui, sans-serif`
- Numerals: 900 weight, 6px white `-webkit-text-stroke`, drop-shadow for depth
- Prompts: 800 weight, 22–36 px (clamp on viewport width)

### Layout

- iPad first: portrait 768×1024, landscape 1024×768
- `meta viewport` includes `viewport-fit=cover` to handle iPad notch / home indicator
- All layouts use flexbox / grid, no fixed pixel widths above mobile breakpoint
- Touch target minimum: 80×80 px
- All interactive elements have `:active` pressed states

### Animations

- Block drop: `cubic-bezier(.34, 1.56, .64, 1)` with overshoot
- Counter bump: scale 1 → 1.25 → 1 over 250ms on each increment
- Celebration: confetti burst + tower bounce; ~1.7s total before auto-advance

## Parent menu

- Gear icon, top-right of home screen, ~40×40 px
- Tap once: small popover with **Mute** toggle
- Long-press (≥1.5 s): expanded view with:
  - **Reset progress** (confirmation required, big red button)
  - **Change name** (text input)
  - **Mute** toggle (duplicate for convenience)
- The 1.5 s long-press makes accidental child-resets unlikely

## Accessibility

- Prompt bar uses `aria-live="polite"` so screen readers announce changes
- All buttons have `aria-label` describing their action ("Add a block", "Lift the four")
- Tap targets ≥ 80×80 px on iPad
- Color contrast: numerals (orange + white outline) on sky background measured ≥ 4.5:1
- Voice mute respected globally
- No essential information conveyed by color alone (numerals always paired with quantity)

## Testing strategy

### Manual play-testing (the real test)

The primary gate before declaring v1 done is Lucky actually playing it on iPad. Things to watch:
- Does he understand each game without parent intervention?
- Do his taps register reliably?
- Does the voice come through clearly?
- Does he stay engaged for ≥5 minutes per session?

### Automated structural checks (Playwright)

Lightweight smoke tests for things tedious to recheck manually:

1. **Home screen** renders 3 tiles, each links to its game route
2. **Routing**: `#build` mounts BUILD, `#lift` mounts LIFT, `#add` mounts ADD; home button returns to `#home`
3. **Progress persistence**: complete N rounds in a game → reload page → game resumes at the saved level
4. **Level advancement**:
   - BUILD: simulate 5 successful rounds at L0 → assert level becomes L1
   - LIFT: simulate 6 correct picks → assert advancement
   - ADD: simulate 5 correct sums → assert advancement
5. **No-fail invariants**:
   - Wrong tap in LIFT does not change `level` or `correctCount`
   - Rapid double-tap does not double-increment counter
6. **Reset flow**: parent reset clears progress and returns to L0 across all games
7. **Mute**: when muted, no `speechSynthesis.speak` or `AudioContext` calls fire

### Skipped on purpose

- Unit tests on individual functions — most of the code is DOM glue and integration tests catch the meaningful failures
- Cross-browser testing beyond iPad Safari + desktop Chrome — that's the real deployment target

## Risks and unknowns

| Risk | Mitigation |
|------|-----------|
| Web Speech voice on iPad sounds robotic / unclear | Test early on actual device. If bad, swap to ~30 pre-recorded MP3 clips in v2. |
| iOS Safari audio quirks (gesture-gated, autoplay policy) | Init `AudioContext` and prime `speechSynthesis` in first tap handler. |
| Lucky gets bored of 3 games | v1 budget: 3 games. v2 expansion path is clean (drop a file in `js/games/`). |
| He learns to tap randomly through LIFT instead of recognizing | Wrong-answer voice prompt names the digit he tapped — turns mistakes into teaching moments. |
| Browser back gesture exits app instead of returning home | Use hash-based routing so back button works as expected within the app. |

## Open decisions deferred to implementation plan

- Exact confetti animation parameters
- Final SVG sketches for crane and brick wall (will iterate during build)
- Whether the parent menu lives in a modal or a bottom sheet on small screens
- Exact level-advancement thresholds may be tuned after first play session with Lucky
