# Lucky's Building Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a vanilla browser-based educational game for a 3-year-old (Lucky) to learn digit recognition (1–10), counting, and simple addition. Three games (BUILD/LIFT/ADD) themed around construction, with voice prompts, no-fail interaction, and localStorage progress.

**Architecture:** Static SPA — single `index.html` with hash-based routing between four scenes (home + 3 games). Each game is an isolated ES module exposing `mount(rootEl, ctx)` and `unmount()`. Shared services (`audio.js`, `progress.js`) injected via `ctx`. No frameworks, no build step, no backend.

**Tech Stack:** Vanilla HTML/CSS/JS (ES modules), Web Speech API (voice prompts), Web Audio API (SFX), localStorage (persistence), Playwright (integration tests), `node:test` (unit tests for pure helpers).

**Spec:** `docs/superpowers/specs/2026-05-02-lucky-building-site-design.md`

---

## File Structure

```
lucky-addition/
├── index.html                    # SPA shell + scene containers
├── styles/
│   ├── base.css                  # design tokens, typography, reset
│   ├── home.css                  # home screen tiles
│   ├── game-shell.css            # prompt bar, counter, home button (shared)
│   ├── build.css                 # tower builder
│   ├── lift.css                  # crane pickup
│   └── add.css                   # brick wall
├── js/
│   ├── main.js                   # boot, hash router, parent menu wiring
│   ├── progress.js               # localStorage read/write
│   ├── audio.js                  # speech + sfx + mute
│   ├── games/
│   │   ├── build.js
│   │   ├── lift.js
│   │   └── add.js
│   └── lib/
│       ├── confetti.js
│       └── helpers.js            # pure functions: level math, distractors
├── tests/
│   ├── unit/
│   │   ├── progress.test.js
│   │   ├── helpers.test.js
│   │   └── audio.test.js
│   └── e2e/
│       ├── home.spec.js
│       ├── build.spec.js
│       ├── lift.spec.js
│       ├── add.spec.js
│       ├── progress.spec.js
│       └── parent-menu.spec.js
├── playwright.config.js
├── package.json
├── .gitignore
└── README.md
```

---

## Task 1: Project bootstrap

**Files:**
- Create: `package.json`, `playwright.config.js`, `.gitignore`, `index.html`, `tests/e2e/smoke.spec.js`

- [ ] **Step 1: Initialize git and create `.gitignore`**

```bash
cd /Users/pranavrevankar/Documents/Developer/lucky-addition
git init
```

Create `.gitignore`:

```
node_modules/
.superpowers/
playwright-report/
test-results/
.DS_Store
```

- [ ] **Step 2: Create `package.json`**

```json
{
  "name": "lucky-addition",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test:unit": "node --test tests/unit/",
    "test:e2e": "playwright test",
    "test": "npm run test:unit && npm run test:e2e",
    "serve": "npx --yes serve -l 5173 ."
  },
  "devDependencies": {
    "@playwright/test": "^1.49.0",
    "serve": "^14.2.4"
  }
}
```

Then run:

```bash
npm install
npx playwright install chromium webkit
```

- [ ] **Step 3: Create `playwright.config.js`**

```js
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npx --yes serve -l 5173 .',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'ipad',     use: { ...devices['iPad Pro 11'] } },
  ],
});
```

- [ ] **Step 4: Create minimal `index.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
  <title>Lucky's Building Site</title>
</head>
<body>
  <div id="app"></div>
  <script type="module" src="/js/main.js"></script>
</body>
</html>
```

Create stub `js/main.js` so the page loads without 404:

```js
document.getElementById('app').textContent = 'boot ok';
```

- [ ] **Step 5: Write smoke test**

Create `tests/e2e/smoke.spec.js`:

```js
import { test, expect } from '@playwright/test';

test('page loads and boots', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#app')).toHaveText('boot ok');
});
```

- [ ] **Step 6: Run smoke test, expect PASS**

```bash
npm run test:e2e -- smoke
```

Expected: 2 passing tests (chromium + ipad).

- [ ] **Step 7: Commit**

```bash
git add .
git commit -m "chore: project bootstrap with Playwright smoke test"
```

---

## Task 2: Design tokens and base styles

**Files:**
- Create: `styles/base.css`
- Modify: `index.html`

- [ ] **Step 1: Write `styles/base.css`**

```css
/* design tokens */
:root {
  --c-orange: #ff6f00;
  --c-blue: #1565c0;
  --c-blue-deep: #0d47a1;
  --c-red: #ef5350;
  --c-red-deep: #7f1d1d;
  --c-yellow: #ffca28;
  --c-yellow-deep: #b26a00;
  --c-green: #66bb6a;
  --c-green-deep: #2e7d32;
  --c-cyan: #42a5f5;
  --c-purple: #ab47bc;
  --c-brown: #5d4037;
  --c-cream: #fff8e1;
  --c-white: #ffffff;
  --sky: linear-gradient(180deg, #7ec8e3 0%, #cce8ff 70%);
  --ground: linear-gradient(180deg, #c89968, #8d6748);

  --font-sans: -apple-system, "SF Pro Rounded", system-ui, sans-serif;
  --tap-target: 80px;
  --radius-card: 28px;
  --radius-button: 28px;
}

* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
html, body { margin: 0; padding: 0; height: 100%; overflow: hidden; }
body {
  font-family: var(--font-sans);
  touch-action: manipulation;
  background: var(--sky);
  color: var(--c-blue-deep);
}

/* numeral display style — used everywhere a digit appears huge */
.numeral {
  font-weight: 900;
  color: var(--c-orange);
  -webkit-text-stroke: 6px var(--c-white);
  text-shadow: 8px 8px 0 rgba(0,0,0,0.15);
  line-height: 1;
}

button {
  font-family: inherit;
  cursor: pointer;
  border: none;
  background: none;
}

/* shared bumped-button look (yellow primary) */
.btn-primary {
  background: linear-gradient(180deg, var(--c-yellow) 0%, #ffb300 100%);
  color: #4a2c00;
  border: 5px solid var(--c-yellow-deep);
  border-radius: var(--radius-button);
  font-size: clamp(22px, 4vw, 32px);
  font-weight: 900;
  padding: 22px 56px;
  box-shadow: 0 8px 0 #8a4f00;
  transition: transform 0.08s, box-shadow 0.08s;
  letter-spacing: 0.5px;
}
.btn-primary:active { transform: translateY(6px); box-shadow: 0 2px 0 #8a4f00; }
.btn-primary:disabled { opacity: 0.5; pointer-events: none; }
```

- [ ] **Step 2: Link the stylesheet from `index.html`**

Replace `<head>` content to add the link:

```html
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
  <title>Lucky's Building Site</title>
  <link rel="stylesheet" href="/styles/base.css">
</head>
```

- [ ] **Step 3: Re-run smoke test, expect PASS**

```bash
npm run test:e2e -- smoke
```

Expected: still passes (we only added styling).

- [ ] **Step 4: Commit**

```bash
git add styles/base.css index.html
git commit -m "feat(styles): add base tokens and primary button"
```

---

## Task 3: Pure helper functions (level math, distractor selection)

**Files:**
- Create: `js/lib/helpers.js`, `tests/unit/helpers.test.js`

These are the gnarly bits worth unit-testing. Everything else is DOM glue covered by Playwright.

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/helpers.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickDistractors, randomTarget, advanceLevel, sumPair } from '../../js/lib/helpers.js';

test('pickDistractors returns 2 numbers excluding target, drawn from pool', () => {
  const result = pickDistractors(3, [1,2,3,4,5], 2);
  assert.equal(result.length, 2);
  assert.ok(!result.includes(3));
  for (const n of result) assert.ok([1,2,3,4,5].includes(n));
  assert.equal(new Set(result).size, 2, 'distractors must be unique');
});

test('pickDistractors throws if pool too small', () => {
  assert.throws(() => pickDistractors(1, [1, 2], 5));
});

test('randomTarget returns value from pool', () => {
  for (let i = 0; i < 50; i++) {
    const t = randomTarget([2, 4, 6]);
    assert.ok([2, 4, 6].includes(t));
  }
});

test('advanceLevel returns next level when threshold met', () => {
  assert.equal(advanceLevel(0, 5, 5), 1);
  assert.equal(advanceLevel(2, 6, 6), 3);
});

test('advanceLevel returns same level when below threshold', () => {
  assert.equal(advanceLevel(0, 4, 5), 0);
});

test('advanceLevel caps at max level', () => {
  assert.equal(advanceLevel(4, 5, 5, 4), 4);
});

test('sumPair generates A+B with sum cap', () => {
  for (let i = 0; i < 50; i++) {
    const { a, b } = sumPair([1,2,3,4,5], [1,2], 10);
    assert.ok(a + b <= 10);
    assert.ok([1,2,3,4,5].includes(a));
    assert.ok([1,2].includes(b));
  }
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm run test:unit
```

Expected: FAIL — `Cannot find module '../../js/lib/helpers.js'`.

- [ ] **Step 3: Write `js/lib/helpers.js` to make tests pass**

```js
// Pure helpers. No DOM, no globals. Easy to unit test.

export function randomTarget(pool) {
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickDistractors(target, pool, count) {
  const candidates = pool.filter((n) => n !== target);
  if (candidates.length < count) {
    throw new Error(`pool too small: need ${count} distractors, got ${candidates.length}`);
  }
  // Fisher-Yates partial shuffle
  const shuffled = [...candidates];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
}

export function advanceLevel(current, completed, threshold, max = Infinity) {
  if (completed < threshold) return current;
  return Math.min(current + 1, max);
}

export function sumPair(poolA, poolB, cap) {
  // Reject (a,b) with a+b > cap. Re-roll.
  for (let i = 0; i < 200; i++) {
    const a = randomTarget(poolA);
    const b = randomTarget(poolB);
    if (a + b <= cap) return { a, b };
  }
  throw new Error('sumPair could not find a valid pair within cap');
}
```

- [ ] **Step 4: Run tests, expect PASS**

```bash
npm run test:unit
```

Expected: 7/7 passing.

- [ ] **Step 5: Commit**

```bash
git add js/lib/helpers.js tests/unit/helpers.test.js
git commit -m "feat(lib): pure helpers for level math and distractor selection"
```

---

## Task 4: Progress module (localStorage)

**Files:**
- Create: `js/progress.js`, `tests/unit/progress.test.js`

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/progress.test.js`:

```js
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// Stub localStorage for Node
class MemoryStorage {
  constructor() { this.data = {}; }
  getItem(k) { return this.data[k] ?? null; }
  setItem(k, v) { this.data[k] = String(v); }
  removeItem(k) { delete this.data[k]; }
}

globalThis.localStorage = new MemoryStorage();

const { loadProgress, saveProgress, setLevel, setMuted, setName, resetProgress, DEFAULT_PROGRESS, KEY } =
  await import('../../js/progress.js');

beforeEach(() => { globalThis.localStorage = new MemoryStorage(); });

test('loadProgress returns defaults when nothing saved', () => {
  const p = loadProgress();
  assert.deepEqual(p, DEFAULT_PROGRESS);
});

test('saveProgress + loadProgress round-trip', () => {
  saveProgress({ ...DEFAULT_PROGRESS, name: 'Lucky', muted: true });
  const p = loadProgress();
  assert.equal(p.name, 'Lucky');
  assert.equal(p.muted, true);
});

test('setLevel updates only the named game', () => {
  setLevel('build', 3);
  const p = loadProgress();
  assert.equal(p.build.level, 3);
  assert.equal(p.lift.level, 0);
});

test('setMuted toggles flag', () => {
  setMuted(true);
  assert.equal(loadProgress().muted, true);
  setMuted(false);
  assert.equal(loadProgress().muted, false);
});

test('setName persists name', () => {
  setName('Sam');
  assert.equal(loadProgress().name, 'Sam');
});

test('resetProgress clears all data back to defaults', () => {
  setLevel('build', 4);
  setName('X');
  resetProgress();
  assert.deepEqual(loadProgress(), DEFAULT_PROGRESS);
});

test('loadProgress recovers from corrupted JSON', () => {
  globalThis.localStorage.setItem(KEY, 'not-json{{');
  const p = loadProgress();
  assert.deepEqual(p, DEFAULT_PROGRESS);
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm run test:unit -- --test-name-pattern='progress|loadProgress|saveProgress|setLevel|setMuted|setName|resetProgress'
```

Expected: FAIL — module not found.

- [ ] **Step 3: Write `js/progress.js`**

```js
export const KEY = 'lucky.progress';

export const DEFAULT_PROGRESS = Object.freeze({
  name: 'Lucky',
  build: { level: 0 },
  lift:  { level: 0 },
  add:   { level: 0 },
  muted: false,
});

function clone(o) { return JSON.parse(JSON.stringify(o)); }

export function loadProgress() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return clone(DEFAULT_PROGRESS);
  try {
    const parsed = JSON.parse(raw);
    return { ...clone(DEFAULT_PROGRESS), ...parsed };
  } catch {
    return clone(DEFAULT_PROGRESS);
  }
}

export function saveProgress(p) {
  localStorage.setItem(KEY, JSON.stringify(p));
}

export function setLevel(gameId, level) {
  const p = loadProgress();
  p[gameId] = { ...p[gameId], level };
  saveProgress(p);
}

export function setMuted(muted) {
  const p = loadProgress();
  p.muted = !!muted;
  saveProgress(p);
}

export function setName(name) {
  const p = loadProgress();
  p.name = String(name).slice(0, 20);
  saveProgress(p);
}

export function resetProgress() {
  localStorage.removeItem(KEY);
}
```

- [ ] **Step 4: Run tests, expect PASS**

```bash
npm run test:unit
```

Expected: all unit tests passing.

- [ ] **Step 5: Commit**

```bash
git add js/progress.js tests/unit/progress.test.js
git commit -m "feat(progress): localStorage-backed progress with safe defaults"
```

---

## Task 5: Audio module (speech + sfx + mute)

**Files:**
- Create: `js/audio.js`, `tests/unit/audio.test.js`

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/audio.test.js`:

```js
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

let utterances;
let oscillators;

class FakeUtterance { constructor(text) { this.text = text; } }
class FakeOsc {
  constructor() { this.started = false; this.frequency = { value: 0 }; this.type = ''; }
  connect() {}
  start() { this.started = true; oscillators.push(this); }
  stop() {}
}
class FakeGain { constructor() { this.gain = { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }; } connect() {} }
class FakeAudioContext {
  constructor() { this.currentTime = 0; this.state = 'running'; }
  createOscillator() { return new FakeOsc(); }
  createGain() { return new FakeGain(); }
  resume() { this.state = 'running'; return Promise.resolve(); }
}

beforeEach(() => {
  utterances = [];
  oscillators = [];
  globalThis.SpeechSynthesisUtterance = FakeUtterance;
  globalThis.speechSynthesis = {
    speak: (u) => utterances.push(u),
    cancel: () => { utterances = []; },
    getVoices: () => [],
  };
  globalThis.AudioContext = FakeAudioContext;
  globalThis.webkitAudioContext = FakeAudioContext;
});

test('createAudio.speak schedules an utterance with text', async () => {
  const { createAudio } = await import(`../../js/audio.js?bust=${Date.now()}-1`);
  const audio = createAudio({ muted: false });
  audio.speak('Hello');
  assert.equal(utterances.length, 1);
  assert.equal(utterances[0].text, 'Hello');
});

test('createAudio.speak is no-op when muted', async () => {
  const { createAudio } = await import(`../../js/audio.js?bust=${Date.now()}-2`);
  const audio = createAudio({ muted: true });
  audio.speak('Hello');
  assert.equal(utterances.length, 0);
});

test('createAudio.chime starts an oscillator', async () => {
  const { createAudio } = await import(`../../js/audio.js?bust=${Date.now()}-3`);
  const audio = createAudio({ muted: false });
  audio.chime(0);
  assert.equal(oscillators.length, 1);
});

test('setMuted(true) silences subsequent calls', async () => {
  const { createAudio } = await import(`../../js/audio.js?bust=${Date.now()}-4`);
  const audio = createAudio({ muted: false });
  audio.speak('a');
  audio.setMuted(true);
  audio.speak('b');
  audio.chime(0);
  assert.equal(utterances.length, 1);
  assert.equal(oscillators.length, 0);
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm run test:unit
```

Expected: FAIL — `audio.js` not found.

- [ ] **Step 3: Write `js/audio.js`**

```js
const NOTES = [523, 587, 659, 698, 784, 880, 988, 1046, 1175];

export function createAudio({ muted = false } = {}) {
  let isMuted = muted;
  let ctx = null;

  function ensureCtx() {
    if (ctx) return ctx;
    const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    return ctx;
  }

  function tone(freq, duration = 0.25, type = 'sine', gain = 0.18) {
    if (isMuted) return;
    const c = ensureCtx();
    if (!c) return;
    if (c.state === 'suspended') c.resume?.();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + duration);
  }

  return {
    speak(text) {
      if (isMuted) return;
      if (!globalThis.speechSynthesis) return;
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.9;
      u.pitch = 1.1;
      u.lang = 'en-US';
      const voices = speechSynthesis.getVoices();
      const preferred = voices.find((v) => /en-(US|GB|AU)/i.test(v.lang));
      if (preferred) u.voice = preferred;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    },
    cancelSpeech() {
      globalThis.speechSynthesis?.cancel();
    },
    chime(index) {
      const f = NOTES[Math.min(Math.max(index, 0), NOTES.length - 1)];
      tone(f, 0.25);
    },
    correct() {
      [659, 784, 988].forEach((f, i) => setTimeout(() => tone(f, 0.18), i * 110));
    },
    wrong() {
      tone(180, 0.2, 'square', 0.12);
    },
    pop() {
      tone(880, 0.08, 'triangle', 0.1);
    },
    setMuted(v) { isMuted = !!v; if (isMuted) this.cancelSpeech(); },
    isMuted() { return isMuted; },
  };
}
```

- [ ] **Step 4: Run tests, expect PASS**

```bash
npm run test:unit
```

Expected: all 4 audio tests + previous tests passing.

- [ ] **Step 5: Commit**

```bash
git add js/audio.js tests/unit/audio.test.js
git commit -m "feat(audio): speech + tone helpers with mute"
```

---

## Task 6: Game shell styles (prompt bar, counter, home button)

**Files:**
- Create: `styles/game-shell.css`

These are the shared visual elements all three games use.

- [ ] **Step 1: Write `styles/game-shell.css`**

```css
.scene { position: relative; width: 100%; height: 100vh; display: flex; flex-direction: column; overflow: hidden; }

.scene .prompt-bar {
  text-align: center;
  padding: 18px 24px 14px;
  background: rgba(255,255,255,0.92);
  border-radius: 0 0 32px 32px;
  margin: 0 auto;
  font-size: clamp(22px, 4vw, 36px);
  font-weight: 800;
  color: var(--c-blue-deep);
  max-width: 720px;
  box-shadow: 0 6px 0 rgba(0,0,0,0.06);
  line-height: 1.15;
  cursor: pointer;
}

.scene .counter {
  text-align: center;
  font-size: clamp(80px, 16vw, 160px);
  margin: 8px 0 0;
  transition: transform 0.25s cubic-bezier(.34,1.56,.64,1);
}
.scene .counter.bump { transform: scale(1.25); }

.scene .home-btn {
  position: absolute;
  top: 12px; left: 12px;
  width: var(--tap-target);
  height: var(--tap-target);
  border-radius: 50%;
  background: var(--c-white);
  border: 4px solid var(--c-blue-deep);
  display: flex; align-items: center; justify-content: center;
  font-size: 36px;
  z-index: 10;
  box-shadow: 0 4px 0 rgba(0,0,0,0.18);
}
.scene .home-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 rgba(0,0,0,0.18); }

.scene .play-area {
  flex: 1;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.celebrate {
  position: fixed; inset: 0; pointer-events: none;
  display: flex; align-items: center; justify-content: center;
  font-size: 140px; opacity: 0;
}
.celebrate.show { animation: pop 1.4s ease-out; }
@keyframes pop {
  0% { opacity: 0; transform: scale(0.4) rotate(-8deg); }
  30% { opacity: 1; transform: scale(1.3) rotate(8deg); }
  60% { opacity: 1; transform: scale(1) rotate(0); }
  100% { opacity: 0; transform: scale(1) rotate(0); }
}
```

- [ ] **Step 2: Link from `index.html`**

In `<head>`, add after the base.css link:

```html
<link rel="stylesheet" href="/styles/game-shell.css">
```

- [ ] **Step 3: Commit**

```bash
git add styles/game-shell.css index.html
git commit -m "feat(styles): shared game shell (prompt, counter, home button)"
```

---

## Task 7: Home screen + scene router

**Files:**
- Create: `styles/home.css`, `tests/e2e/home.spec.js`
- Modify: `js/main.js`, `index.html`

- [ ] **Step 1: Write the failing test**

Create `tests/e2e/home.spec.js`:

```js
import { test, expect } from '@playwright/test';

test('home screen shows three game tiles', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-tile]')).toHaveCount(3);
  await expect(page.locator('[data-tile="build"]')).toBeVisible();
  await expect(page.locator('[data-tile="lift"]')).toBeVisible();
  await expect(page.locator('[data-tile="add"]')).toBeVisible();
});

test('tapping a tile routes to that game', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-tile="build"]').click();
  await expect(page).toHaveURL(/#build/);
  await expect(page.locator('[data-scene="build"]')).toBeVisible();
});

test('home button returns from a game to home', async ({ page }) => {
  await page.goto('/#build');
  await page.locator('.home-btn').click();
  await expect(page).toHaveURL(/#home/);
  await expect(page.locator('[data-scene="home"]')).toBeVisible();
});
```

- [ ] **Step 2: Run tests, expect FAIL**

```bash
npm run test:e2e -- home
```

Expected: FAIL — selectors don't exist yet.

- [ ] **Step 3: Write `styles/home.css`**

```css
.home {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #7ec8e3 0%, #cce8ff 50%, #f9e29c 75%, #c89968 100%);
}

.home .header {
  text-align: center;
  padding: 28px 24px 12px;
}
.home .title {
  font-size: clamp(34px, 6vw, 54px);
  font-weight: 900;
  color: var(--c-orange);
  -webkit-text-stroke: 4px var(--c-white);
  text-shadow: 6px 6px 0 rgba(0,0,0,0.18);
  letter-spacing: 1.5px;
  margin: 0;
}
.home .subtitle {
  font-size: clamp(14px, 2.4vw, 18px);
  color: var(--c-blue);
  font-weight: 700;
  margin-top: 6px;
  opacity: 0.7;
}

.home .grid {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  padding: 16px 32px 32px;
}

@media (orientation: portrait) and (max-width: 800px) {
  .home .grid { grid-template-columns: 1fr; }
}

.home .tile {
  background: var(--c-white);
  border-radius: var(--radius-card);
  border: 6px solid;
  box-shadow: 0 10px 0 rgba(0,0,0,0.12);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: var(--tap-target);
  transition: transform 0.12s, box-shadow 0.12s;
}
.home .tile:active { transform: translateY(6px); box-shadow: 0 4px 0 rgba(0,0,0,0.12); }

.home .tile[data-tile="build"] { border-color: #ef6c00; }
.home .tile[data-tile="lift"]  { border-color: var(--c-green-deep); }
.home .tile[data-tile="add"]   { border-color: var(--c-blue); }

.home .tile-art {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.home .tile[data-tile="build"] .tile-art { background: linear-gradient(180deg, #ffe0b2 0%, #ffcc80 100%); }
.home .tile[data-tile="lift"]  .tile-art { background: linear-gradient(180deg, #c8e6c9 0%, #a5d6a7 100%); }
.home .tile[data-tile="add"]   .tile-art { background: linear-gradient(180deg, #bbdefb 0%, #90caf9 100%); }

.home .tile-label {
  text-align: center;
  padding: 14px 8px;
  font-size: clamp(20px, 3.5vw, 28px);
  font-weight: 900;
  color: var(--c-white);
  letter-spacing: 1px;
}
.home .tile[data-tile="build"] .tile-label { background: #ef6c00; }
.home .tile[data-tile="lift"]  .tile-label { background: var(--c-green-deep); }
.home .tile[data-tile="add"]   .tile-label { background: var(--c-blue); }

.home .gear {
  position: absolute;
  top: 14px; right: 14px;
  width: 44px; height: 44px;
  border-radius: 50%;
  background: rgba(255,255,255,0.7);
  display: flex; align-items: center; justify-content: center;
  font-size: 22px;
  z-index: 5;
}
```

- [ ] **Step 4: Add home.css link to `index.html`**

```html
<link rel="stylesheet" href="/styles/home.css">
```

- [ ] **Step 5: Rewrite `js/main.js` with router + home screen**

```js
import { loadProgress, setLevel, setMuted } from './progress.js';
import { createAudio } from './audio.js';
import { buildGame } from './games/build.js';
import { liftGame } from './games/lift.js';
import { addGame } from './games/add.js';

const GAMES = { build: buildGame, lift: liftGame, add: addGame };
const root = document.getElementById('app');
const audio = createAudio({ muted: loadProgress().muted });
let activeGame = null;

function navigate(scene) {
  if (location.hash !== `#${scene}`) {
    location.hash = `#${scene}`;
    return; // hashchange handler will re-enter
  }
  render(scene);
}

function render(scene) {
  if (activeGame?.unmount) {
    activeGame.unmount();
    activeGame = null;
  }
  audio.cancelSpeech();
  root.innerHTML = '';
  if (scene === 'home') return renderHome();
  const game = GAMES[scene];
  if (!game) return navigate('home');
  const progress = loadProgress();
  const ctx = {
    level: progress[game.id].level,
    onAdvance: (newLevel) => setLevel(game.id, newLevel),
    onHome: () => navigate('home'),
    audio,
    childName: progress.name,
  };
  activeGame = game;
  game.mount(root, ctx);
}

function renderHome() {
  const progress = loadProgress();
  root.innerHTML = `
    <section class="home" data-scene="home">
      <button class="gear" aria-label="Parent menu" data-action="gear">⚙️</button>
      <div class="header">
        <h1 class="title">${escape(progress.name)}'S BUILDING SITE</h1>
        <div class="subtitle">tap a game</div>
      </div>
      <div class="grid">
        <button class="tile" data-tile="build" aria-label="Build a tower">
          <div class="tile-art">${tileArt('build')}</div>
          <div class="tile-label">BUILD</div>
        </button>
        <button class="tile" data-tile="lift" aria-label="Lift the number">
          <div class="tile-art">${tileArt('lift')}</div>
          <div class="tile-label">LIFT</div>
        </button>
        <button class="tile" data-tile="add" aria-label="Add bricks">
          <div class="tile-art">${tileArt('add')}</div>
          <div class="tile-label">ADD</div>
        </button>
      </div>
    </section>
  `;
  root.querySelectorAll('[data-tile]').forEach((el) => {
    el.addEventListener('click', () => {
      // Prime audio context on first user gesture
      audio.chime(0);
      navigate(el.dataset.tile);
    });
  });
}

function tileArt(kind) {
  if (kind === 'build') {
    return `
      <div style="display:flex;flex-direction:column-reverse;align-items:center">
        <div style="width:80px;height:24px;background:#ef5350;border-radius:4px;margin:1px 0"></div>
        <div style="width:80px;height:24px;background:#ffca28;border-radius:4px;margin:1px 0"></div>
        <div style="width:80px;height:24px;background:#66bb6a;border-radius:4px;margin:1px 0"></div>
        <div style="width:80px;height:24px;background:#42a5f5;border-radius:4px;margin:1px 0"></div>
      </div>`;
  }
  if (kind === 'lift') {
    return `
      <div style="position:relative;width:100%;height:140px">
        <div style="position:absolute;top:8px;left:12%;right:12%;height:8px;background:#5d4037;border-radius:4px"></div>
        <div style="position:absolute;top:8px;left:50%;width:8px;margin-left:-4px;bottom:0;background:#5d4037"></div>
        <div style="position:absolute;top:50px;left:8%;width:48px;height:48px;border-radius:50%;background:#fff;border:4px solid #2e7d32;display:flex;align-items:center;justify-content:center;font-weight:900;color:#2e7d32">2</div>
        <div style="position:absolute;top:60px;left:50%;transform:translateX(-50%);width:48px;height:48px;border-radius:50%;background:#fff;border:4px solid #ff6f00;display:flex;align-items:center;justify-content:center;font-weight:900;color:#ff6f00">3</div>
        <div style="position:absolute;top:50px;right:8%;width:48px;height:48px;border-radius:50%;background:#fff;border:4px solid #2e7d32;display:flex;align-items:center;justify-content:center;font-weight:900;color:#2e7d32">5</div>
      </div>`;
  }
  if (kind === 'add') {
    return `
      <div style="display:flex;align-items:center;gap:14px;font-size:48px;font-weight:900;color:#1565c0">
        <div style="display:flex;flex-direction:column-reverse">
          <div style="width:44px;height:20px;background:#c62828;border:3px solid #7f1d1d;border-radius:3px"></div>
          <div style="width:44px;height:20px;background:#c62828;border:3px solid #7f1d1d;border-radius:3px"></div>
        </div>
        <span>+</span>
        <div style="width:44px;height:20px;background:#c62828;border:3px solid #7f1d1d;border-radius:3px"></div>
      </div>`;
  }
  return '';
}

function escape(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}

window.addEventListener('hashchange', () => render(currentScene()));
function currentScene() {
  const h = location.hash.replace('#', '');
  return ['home', 'build', 'lift', 'add'].includes(h) ? h : 'home';
}

// expose for tests
window.__lucky = { audio, navigate };

// boot
if (!location.hash) location.hash = '#home';
render(currentScene());
```

- [ ] **Step 6: Create stub game modules so the import doesn't fail**

Create `js/games/build.js`:

```js
export const buildGame = {
  id: 'build',
  mount(root, _ctx) {
    root.innerHTML = `
      <section class="scene" data-scene="build">
        <button class="home-btn" data-action="home" aria-label="Home">🏠</button>
        <div class="prompt-bar">BUILD coming soon</div>
      </section>`;
    root.querySelector('[data-action="home"]').addEventListener('click', () => _ctx.onHome());
  },
  unmount() {},
};
```

Create identical stubs at `js/games/lift.js` and `js/games/add.js` (replace `build` with `lift` / `add` and "BUILD" with "LIFT" / "ADD").

`js/games/lift.js`:

```js
export const liftGame = {
  id: 'lift',
  mount(root, _ctx) {
    root.innerHTML = `
      <section class="scene" data-scene="lift">
        <button class="home-btn" data-action="home" aria-label="Home">🏠</button>
        <div class="prompt-bar">LIFT coming soon</div>
      </section>`;
    root.querySelector('[data-action="home"]').addEventListener('click', () => _ctx.onHome());
  },
  unmount() {},
};
```

`js/games/add.js`:

```js
export const addGame = {
  id: 'add',
  mount(root, _ctx) {
    root.innerHTML = `
      <section class="scene" data-scene="add">
        <button class="home-btn" data-action="home" aria-label="Home">🏠</button>
        <div class="prompt-bar">ADD coming soon</div>
      </section>`;
    root.querySelector('[data-action="home"]').addEventListener('click', () => _ctx.onHome());
  },
  unmount() {},
};
```

- [ ] **Step 7: Run tests, expect PASS**

```bash
npm run test:e2e -- home
```

Expected: 6 passing (3 tests × 2 projects).

- [ ] **Step 8: Commit**

```bash
git add styles/home.css js/main.js js/games/ index.html tests/e2e/home.spec.js
git commit -m "feat(home): home screen with 3 tiles and hash router"
```

---

## Task 8: BUILD game (Tower Builder)

**Files:**
- Create: `styles/build.css`, `tests/e2e/build.spec.js`
- Modify: `js/games/build.js`, `index.html`

- [ ] **Step 1: Write the failing tests**

Create `tests/e2e/build.spec.js`:

```js
import { test, expect } from '@playwright/test';

test('BUILD shows initial level prompt and counter at 0', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#build');
  await expect(page.locator('.prompt-bar')).toContainText('Build a tower of 2');
  await expect(page.locator('.counter')).toHaveText('0');
});

test('tapping the add button increments counter and adds a block', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#build');
  await page.locator('[data-action="add-block"]').click();
  await expect(page.locator('.counter')).toHaveText('1');
  await expect(page.locator('.block')).toHaveCount(1);
});

test('reaching the target advances to the next round', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#build');
  // L0 round 1 target = 2
  await page.locator('[data-action="add-block"]').click();
  await page.locator('[data-action="add-block"]').click();
  await page.waitForTimeout(2000); // celebration + transition
  // Round 2 target = 3 per LEVELS[0]
  await expect(page.locator('.prompt-bar')).toContainText('Build a tower of 3');
  await expect(page.locator('.counter')).toHaveText('0');
});

test('completing all rounds advances level (persisted)', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#build');
  // L0 = [2, 3, 2, 3, 4] → tap 2+3+2+3+4 = 14 times across 5 celebrations
  const targets = [2, 3, 2, 3, 4];
  for (const t of targets) {
    for (let i = 0; i < t; i++) {
      await page.locator('[data-action="add-block"]').click();
    }
    await page.waitForTimeout(2000);
  }
  // After 5 rounds, level should be 1
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('lucky.progress')));
  expect(stored.build.level).toBe(1);
});

test('tapping past target is disabled before transition', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#build');
  await page.locator('[data-action="add-block"]').click();
  await page.locator('[data-action="add-block"]').click();
  // button should now be disabled
  await expect(page.locator('[data-action="add-block"]')).toBeDisabled();
});
```

- [ ] **Step 2: Run tests, expect FAIL**

```bash
npm run test:e2e -- build
```

Expected: FAIL — counter doesn't update, no add-block button.

- [ ] **Step 3: Write `styles/build.css`**

```css
.scene[data-scene="build"] {
  background: linear-gradient(180deg, #7ec8e3 0%, #cce8ff 70%, #b9d97a 70%, #6ea83d 100%);
}

.scene[data-scene="build"] .play-area {
  align-items: flex-end;
  padding: 24px 24px 0;
}

.scene[data-scene="build"] .counter {
  position: absolute;
  top: 50%;
  right: 12%;
  transform: translateY(-50%);
  font-size: clamp(120px, 22vw, 220px);
}
.scene[data-scene="build"] .counter.bump { transform: translateY(-50%) scale(1.2); }

.scene[data-scene="build"] .tower {
  position: relative;
  width: 140px;
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  margin-bottom: 32px;
}
.scene[data-scene="build"] .ground {
  position: absolute;
  bottom: -16px;
  left: -40px; right: -40px;
  height: 8px;
  background: var(--c-brown);
  border-radius: 4px;
}
.scene[data-scene="build"] .block {
  width: 140px;
  height: 56px;
  border-radius: 8px;
  border: 4px solid rgba(0,0,0,0.25);
  box-shadow: inset 0 -8px 0 rgba(0,0,0,0.18), 0 4px 0 rgba(0,0,0,0.1);
  animation: drop 0.45s cubic-bezier(.34,1.56,.64,1);
}
.scene[data-scene="build"] .block::after {
  content: ''; position: absolute; top: 8px; left: 16px;
  width: 18px; height: 18px; border-radius: 50%; background: rgba(255,255,255,0.35);
}
.scene[data-scene="build"] .block::before {
  content: ''; position: absolute; top: 8px; left: 50px;
  width: 18px; height: 18px; border-radius: 50%; background: rgba(255,255,255,0.35);
}
@keyframes drop {
  0%   { transform: translateY(-400px); opacity: 0.4; }
  70%  { transform: translateY(8px); opacity: 1; }
  85%  { transform: translateY(-4px); }
  100% { transform: translateY(0); }
}

.scene[data-scene="build"] .tap-button-wrap {
  padding: 18px 24px calc(28px + env(safe-area-inset-bottom));
  background: rgba(255,255,255,0.6);
  border-top: 6px solid var(--c-yellow);
  display: flex;
  justify-content: center;
}
```

Add link to `index.html`:

```html
<link rel="stylesheet" href="/styles/build.css">
```

- [ ] **Step 4: Replace `js/games/build.js` with the real implementation**

```js
const LEVELS = [
  [2, 3, 2, 3, 4],
  [3, 4, 3, 5, 4],
  [4, 5, 6, 5, 4],
  [5, 6, 7, 6, 8],
  [6, 7, 8, 9, 10],
];
const COLORS = ['#ef5350', '#ffca28', '#66bb6a', '#42a5f5', '#ab47bc', '#ff7043', '#26a69a', '#8d6e63', '#ec407a'];

export const buildGame = {
  id: 'build',
  mount(root, ctx) {
    let level = Math.min(ctx.level, LEVELS.length - 1);
    let roundIdx = 0;
    let count = 0;
    let target = LEVELS[level][roundIdx];
    let timer = null;

    root.innerHTML = render();
    bind();
    speakPrompt();

    function render() {
      return `
        <section class="scene" data-scene="build">
          <button class="home-btn" data-action="home" aria-label="Home">🏠</button>
          <div class="prompt-bar" data-action="replay" aria-live="polite">Build a tower of ${target}!</div>
          <div class="play-area">
            <div class="counter numeral">0</div>
            <div class="tower" data-role="tower">
              <div class="ground"></div>
            </div>
          </div>
          <div class="tap-button-wrap">
            <button class="btn-primary" data-action="add-block">TAP TO ADD A BLOCK</button>
          </div>
          <div class="celebrate" aria-hidden="true">🎉</div>
        </section>
      `;
    }

    function bind() {
      root.querySelector('[data-action="home"]').addEventListener('click', ctx.onHome);
      root.querySelector('[data-action="replay"]').addEventListener('click', speakPrompt);
      root.querySelector('[data-action="add-block"]').addEventListener('click', addBlock);
    }

    function speakPrompt() { ctx.audio.speak(`Build a tower of ${target}!`); }

    function addBlock() {
      if (count >= target) return;
      count++;
      const tower = root.querySelector('[data-role="tower"]');
      const block = document.createElement('div');
      block.className = 'block';
      block.style.background = COLORS[(count - 1) % COLORS.length];
      tower.appendChild(block);
      bumpCounter(count);
      ctx.audio.chime(count - 1);

      if (count >= target) {
        root.querySelector('[data-action="add-block"]').disabled = true;
        timer = setTimeout(celebrate, 500);
      }
    }

    function bumpCounter(value) {
      const c = root.querySelector('.counter');
      c.textContent = value;
      c.classList.remove('bump');
      void c.offsetWidth;
      c.classList.add('bump');
    }

    function celebrate() {
      const el = root.querySelector('.celebrate');
      el.classList.remove('show');
      void el.offsetWidth;
      el.classList.add('show');
      ctx.audio.correct();
      timer = setTimeout(nextRound, 1700);
    }

    function nextRound() {
      roundIdx++;
      if (roundIdx >= LEVELS[level].length) {
        roundIdx = 0;
        level = Math.min(level + 1, LEVELS.length - 1);
        ctx.onAdvance(level);
      }
      target = LEVELS[level][roundIdx];
      count = 0;
      // remove old blocks
      const tower = root.querySelector('[data-role="tower"]');
      tower.querySelectorAll('.block').forEach((b) => b.remove());
      bumpCounter(0);
      root.querySelector('.prompt-bar').textContent = `Build a tower of ${target}!`;
      root.querySelector('[data-action="add-block"]').disabled = false;
      speakPrompt();
    }

    this._cleanup = () => {
      if (timer) clearTimeout(timer);
    };
  },
  unmount() { this._cleanup?.(); },
};
```

- [ ] **Step 5: Run tests, expect PASS**

```bash
npm run test:e2e -- build
```

Expected: 5 tests × 2 projects = 10 passing.

- [ ] **Step 6: Commit**

```bash
git add styles/build.css js/games/build.js tests/e2e/build.spec.js index.html
git commit -m "feat(build): tower builder game with level progression"
```

---

## Task 9: LIFT game (Crane Pickup)

**Files:**
- Create: `styles/lift.css`, `tests/e2e/lift.spec.js`
- Modify: `js/games/lift.js`, `index.html`

- [ ] **Step 1: Write the failing tests**

Create `tests/e2e/lift.spec.js`:

```js
import { test, expect } from '@playwright/test';

test('LIFT shows three numerals at level 0', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#lift');
  await expect(page.locator('[data-numeral]')).toHaveCount(3);
  await expect(page.locator('.prompt-bar')).toContainText(/Lift the/i);
});

test('correct tap increments correct count', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#lift');
  // get target from window.__lucky.lift.target (exposed for tests)
  const target = await page.evaluate(() => window.__lucky.lift.target);
  await page.locator(`[data-numeral="${target}"]`).click();
  await page.waitForTimeout(1500);
  const correctCount = await page.evaluate(() => window.__lucky.lift.correct);
  expect(correctCount).toBe(1);
});

test('wrong tap does not increment correct count', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#lift');
  const { target } = await page.evaluate(() => ({ target: window.__lucky.lift.target }));
  // tap something that's NOT the target
  const numerals = await page.locator('[data-numeral]').evaluateAll((els) =>
    els.map((e) => Number(e.dataset.numeral))
  );
  const wrong = numerals.find((n) => n !== target);
  await page.locator(`[data-numeral="${wrong}"]`).click();
  await page.waitForTimeout(1200);
  const correct = await page.evaluate(() => window.__lucky.lift.correct);
  expect(correct).toBe(0);
});

test('six correct answers advance level', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#lift');
  for (let i = 0; i < 6; i++) {
    const target = await page.evaluate(() => window.__lucky.lift.target);
    await page.locator(`[data-numeral="${target}"]`).click();
    await page.waitForTimeout(1500);
  }
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('lucky.progress')));
  expect(stored.lift.level).toBe(1);
});
```

- [ ] **Step 2: Run tests, expect FAIL**

```bash
npm run test:e2e -- lift
```

Expected: FAIL.

- [ ] **Step 3: Write `styles/lift.css`**

```css
.scene[data-scene="lift"] {
  background: linear-gradient(180deg, #7ec8e3 0%, #cce8ff 70%, #c89968 70%, #8d6748 100%);
}

.scene[data-scene="lift"] .crane {
  position: relative;
  width: 100%;
  flex: 1;
  display: flex;
  align-items: stretch;
  padding: 32px 24px 0;
}
.scene[data-scene="lift"] .crane-arm {
  position: absolute;
  top: 60px;
  left: 8%;
  right: 8%;
  height: 12px;
  background: var(--c-brown);
  border-radius: 6px;
}
.scene[data-scene="lift"] .crane-mast {
  position: absolute;
  top: 60px;
  bottom: 0;
  left: 50%;
  width: 12px;
  margin-left: -6px;
  background: var(--c-brown);
}

.scene[data-scene="lift"] .hooks {
  display: flex;
  width: 100%;
  justify-content: space-around;
  align-items: flex-start;
  padding-top: 80px;
  position: relative;
  z-index: 1;
}

.scene[data-scene="lift"] .num-hook {
  position: relative;
  width: 110px; height: 110px;
  border-radius: 50%;
  background: var(--c-white);
  border: 6px solid var(--c-green-deep);
  display: flex; align-items: center; justify-content: center;
  font-size: 64px;
  font-weight: 900;
  color: var(--c-green-deep);
  cursor: pointer;
  transition: transform 0.4s cubic-bezier(.4,0,1,1);
}
.scene[data-scene="lift"] .num-hook::before {
  content: '';
  position: absolute;
  top: -80px;
  left: 50%;
  margin-left: -2px;
  width: 4px; height: 80px;
  background: var(--c-brown);
}
.scene[data-scene="lift"] .num-hook:active { transform: scale(0.92); }
.scene[data-scene="lift"] .num-hook.lifted { transform: translateY(-300px); opacity: 0; }
.scene[data-scene="lift"] .num-hook.shake { animation: shake 0.4s; }
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-8px); }
  75% { transform: translateX(8px); }
}
```

Add link to `index.html`.

- [ ] **Step 4: Replace `js/games/lift.js`**

```js
import { pickDistractors, randomTarget } from '../lib/helpers.js';

// (targetPool, optionCount)
const LEVELS = [
  { pool: [1, 2, 3], options: 3 },
  { pool: [1, 2, 3, 4, 5], options: 3 },
  { pool: [1, 2, 3, 4, 5, 6, 7], options: 3 },
  { pool: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], options: 3 },
  { pool: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], options: 4 },
];
const ADVANCE_THRESHOLD = 6;
const NUMERAL_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

export const liftGame = {
  id: 'lift',
  mount(root, ctx) {
    let level = Math.min(ctx.level, LEVELS.length - 1);
    let correct = 0;
    let target = randomTarget(LEVELS[level].pool);
    let numerals = buildNumerals();
    let busy = false;

    window.__lucky = window.__lucky || {};
    window.__lucky.lift = { get target() { return target; }, get correct() { return correct; } };

    root.innerHTML = render();
    bind();
    speakPrompt();

    function buildNumerals() {
      const cfg = LEVELS[level];
      const distractors = pickDistractors(target, cfg.pool, cfg.options - 1);
      const all = [target, ...distractors];
      // shuffle
      for (let i = all.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
      }
      return all;
    }

    function render() {
      return `
        <section class="scene" data-scene="lift">
          <button class="home-btn" data-action="home" aria-label="Home">🏠</button>
          <div class="prompt-bar" data-action="replay" aria-live="polite">${promptText()}</div>
          <div class="crane">
            <div class="crane-mast"></div>
            <div class="crane-arm"></div>
            <div class="hooks">
              ${numerals.map((n) => `<button class="num-hook" data-numeral="${n}" aria-label="${NUMERAL_WORDS[n]}">${n}</button>`).join('')}
            </div>
          </div>
          <div class="celebrate" aria-hidden="true">🎉</div>
        </section>
      `;
    }

    function promptText() { return `${ctx.childName}, lift the ${NUMERAL_WORDS[target].toUpperCase()}!`; }
    function speakPrompt() { ctx.audio.speak(`${ctx.childName}, lift the ${NUMERAL_WORDS[target]}!`); }

    function bind() {
      root.querySelector('[data-action="home"]').addEventListener('click', ctx.onHome);
      root.querySelector('[data-action="replay"]').addEventListener('click', speakPrompt);
      root.querySelectorAll('[data-numeral]').forEach((b) =>
        b.addEventListener('click', () => onPick(Number(b.dataset.numeral), b))
      );
    }

    function onPick(n, btn) {
      if (busy) return;
      if (n === target) {
        busy = true;
        btn.classList.add('lifted');
        ctx.audio.correct();
        ctx.audio.speak(`Yes! ${NUMERAL_WORDS[target]}!`);
        correct++;
        const cele = root.querySelector('.celebrate');
        cele.classList.remove('show'); void cele.offsetWidth; cele.classList.add('show');

        if (correct >= ADVANCE_THRESHOLD) {
          correct = 0;
          if (level < LEVELS.length - 1) {
            level++;
            ctx.onAdvance(level);
          }
        }
        setTimeout(nextRound, 1300);
      } else {
        btn.classList.add('shake');
        ctx.audio.wrong();
        ctx.audio.speak(`That's a ${NUMERAL_WORDS[n]}. Try again!`);
        setTimeout(() => btn.classList.remove('shake'), 400);
      }
    }

    function nextRound() {
      busy = false;
      target = randomTarget(LEVELS[level].pool);
      numerals = buildNumerals();
      const promptBar = root.querySelector('.prompt-bar');
      promptBar.textContent = promptText();
      const hooks = root.querySelector('.hooks');
      hooks.innerHTML = numerals.map((n) => `<button class="num-hook" data-numeral="${n}" aria-label="${NUMERAL_WORDS[n]}">${n}</button>`).join('');
      hooks.querySelectorAll('[data-numeral]').forEach((b) =>
        b.addEventListener('click', () => onPick(Number(b.dataset.numeral), b))
      );
      speakPrompt();
    }
  },
  unmount() {
    if (window.__lucky) delete window.__lucky.lift;
  },
};
```

- [ ] **Step 5: Run tests, expect PASS**

```bash
npm run test:e2e -- lift
```

Expected: 4 tests × 2 = 8 passing.

- [ ] **Step 6: Commit**

```bash
git add styles/lift.css js/games/lift.js tests/e2e/lift.spec.js index.html
git commit -m "feat(lift): crane pickup with distractors and 6-correct advancement"
```

---

## Task 10: ADD game (Brick Wall)

**Files:**
- Create: `styles/add.css`, `tests/e2e/add.spec.js`
- Modify: `js/games/add.js`, `index.html`

- [ ] **Step 1: Write the failing tests**

Create `tests/e2e/add.spec.js`:

```js
import { test, expect } from '@playwright/test';

test('ADD shows pre-filled bricks and the equation', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#add');
  await expect(page.locator('.equation')).toBeVisible();
  await expect(page.locator('.brick.fixed')).toHaveCount(await page.evaluate(() => window.__lucky.add.a));
});

test('tapping add-brick fills bricks and completes equation', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#add');
  const { a, b } = await page.evaluate(() => ({ a: window.__lucky.add.a, b: window.__lucky.add.b }));
  for (let i = 0; i < b; i++) {
    await page.locator('[data-action="add-brick"]').click();
  }
  await expect(page.locator('.eq-answer')).toHaveText(String(a + b));
});

test('completing 5 free-tap rounds advances level', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#add');
  for (let r = 0; r < 5; r++) {
    const b = await page.evaluate(() => window.__lucky.add.b);
    for (let i = 0; i < b; i++) {
      await page.locator('[data-action="add-brick"]').click();
    }
    await page.waitForTimeout(1900);
  }
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('lucky.progress')));
  expect(stored.add.level).toBe(1);
});

test('multiple-choice mode at level 3', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lucky.progress', JSON.stringify({
    name: 'Lucky', build: { level: 0 }, lift: { level: 0 }, add: { level: 3 }, muted: false,
  })));
  await page.goto('/#add');
  await expect(page.locator('[data-choice]')).toHaveCount(3);
  const { a, b } = await page.evaluate(() => ({ a: window.__lucky.add.a, b: window.__lucky.add.b }));
  await page.locator(`[data-choice="${a + b}"]`).click();
  await page.waitForTimeout(1500);
  // round advanced; equation should show new sum
  const next = await page.evaluate(() => ({ a: window.__lucky.add.a, b: window.__lucky.add.b }));
  expect(`${next.a},${next.b}`).not.toBe(`${a},${b}`);
});

test('ADD never produces sums above 10', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lucky.progress', JSON.stringify({
    name: 'Lucky', build: { level: 0 }, lift: { level: 0 }, add: { level: 4 }, muted: false,
  })));
  await page.goto('/#add');
  for (let i = 0; i < 20; i++) {
    const { a, b } = await page.evaluate(() => ({ a: window.__lucky.add.a, b: window.__lucky.add.b }));
    expect(a + b).toBeLessThanOrEqual(10);
    // advance to next round via correct choice
    await page.locator(`[data-choice="${a + b}"]`).click();
    await page.waitForTimeout(1300);
  }
});
```

- [ ] **Step 2: Run tests, expect FAIL**

```bash
npm run test:e2e -- add
```

- [ ] **Step 3: Write `styles/add.css`**

```css
.scene[data-scene="add"] {
  background: linear-gradient(180deg, #7ec8e3 0%, #cce8ff 70%, #b9d97a 70%, #6ea83d 100%);
}

.scene[data-scene="add"] .play-area {
  flex-direction: column;
  gap: 16px;
}

.scene[data-scene="add"] .wall {
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  gap: 4px;
}
.scene[data-scene="add"] .brick-row {
  display: flex;
  gap: 4px;
}
.scene[data-scene="add"] .brick {
  width: 60px;
  height: 28px;
  background: var(--c-red);
  border: 3px solid var(--c-red-deep);
  border-radius: 3px;
  box-shadow: inset 0 -4px 0 rgba(0,0,0,0.18);
  animation: drop 0.45s cubic-bezier(.34,1.56,.64,1);
}
.scene[data-scene="add"] .brick.fixed { animation: none; opacity: 0.85; }

.scene[data-scene="add"] .equation {
  font-size: clamp(48px, 9vw, 96px);
  font-weight: 900;
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--c-blue-deep);
}
.scene[data-scene="add"] .eq-answer { color: var(--c-orange); -webkit-text-stroke: 4px var(--c-white); text-shadow: 6px 6px 0 rgba(0,0,0,0.15); min-width: 1ch; display: inline-block; }

.scene[data-scene="add"] .choices {
  display: flex;
  gap: 16px;
  justify-content: center;
  padding: 16px;
}
.scene[data-scene="add"] .choice {
  width: 96px; height: 96px;
  border-radius: 24px;
  background: var(--c-white);
  border: 5px solid var(--c-blue);
  font-size: 48px;
  font-weight: 900;
  color: var(--c-blue);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
}
.scene[data-scene="add"] .choice:active { transform: translateY(3px); }
.scene[data-scene="add"] .choice.shake { animation: shake 0.4s; }

.scene[data-scene="add"] .tap-button-wrap {
  padding: 18px 24px calc(28px + env(safe-area-inset-bottom));
  background: rgba(255,255,255,0.6);
  border-top: 6px solid var(--c-yellow);
  display: flex;
  justify-content: center;
}
```

Add link to `index.html`.

- [ ] **Step 4: Replace `js/games/add.js`**

```js
import { sumPair } from '../lib/helpers.js';

// each level: { aPool, bPool, mode: 'tap' | 'choice', sumCap: 10 }
const LEVELS = [
  { aPool: [1, 2, 3, 4], bPool: [1],     mode: 'tap',    sumCap: 10 },
  { aPool: [2, 3],       bPool: [2],     mode: 'tap',    sumCap: 10 },
  { aPool: [1, 2, 3, 4, 5], bPool: [1,2], mode: 'tap',   sumCap: 10 },
  { aPool: [1, 2, 3, 4, 5], bPool: [1,2], mode: 'choice', sumCap: 10 },
  { aPool: [1, 2, 3, 4, 5, 6, 7], bPool: [1,2,3], mode: 'choice', sumCap: 10 },
];
const ADVANCE_THRESHOLD = 5;
const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

export const addGame = {
  id: 'add',
  mount(root, ctx) {
    let level = Math.min(ctx.level, LEVELS.length - 1);
    let correct = 0;
    let { a, b } = newPair();
    let added = 0;
    let busy = false;

    window.__lucky = window.__lucky || {};
    window.__lucky.add = { get a() { return a; }, get b() { return b; } };

    root.innerHTML = render();
    bind();
    speakPrompt();

    function newPair() {
      const cfg = LEVELS[level];
      return sumPair(cfg.aPool, cfg.bPool, cfg.sumCap);
    }

    function isChoice() { return LEVELS[level].mode === 'choice'; }

    function render() {
      const fixedBricks = Array.from({ length: a }, () => `<div class="brick fixed"></div>`).join('');
      const choiceHtml = isChoice() ? renderChoices() : '';
      const tapBtn = isChoice() ? '' : `
        <div class="tap-button-wrap">
          <button class="btn-primary" data-action="add-brick">TAP TO ADD A BRICK</button>
        </div>`;
      return `
        <section class="scene" data-scene="add">
          <button class="home-btn" data-action="home" aria-label="Home">🏠</button>
          <div class="prompt-bar" data-action="replay" aria-live="polite">${promptText()}</div>
          <div class="play-area">
            <div class="wall" data-role="wall">
              <div class="brick-row" data-role="row-fixed">${fixedBricks}</div>
              <div class="brick-row" data-role="row-added"></div>
            </div>
            <div class="equation"><span>${a}</span><span>+</span><span>${b}</span><span>=</span><span class="eq-answer" data-role="answer">?</span></div>
            ${choiceHtml}
          </div>
          ${tapBtn}
          <div class="celebrate" aria-hidden="true">🎉</div>
        </section>
      `;
    }

    function renderChoices() {
      const correctAns = a + b;
      const alts = new Set();
      while (alts.size < 2) {
        const guess = correctAns + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 2));
        if (guess > 0 && guess <= 10 && guess !== correctAns) alts.add(guess);
      }
      const all = [correctAns, ...alts];
      for (let i = all.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
      }
      return `<div class="choices">${all.map((n) => `<button class="choice" data-choice="${n}">${n}</button>`).join('')}</div>`;
    }

    function promptText() {
      if (isChoice()) return 'How many now?';
      return `You have ${WORDS[a]}. Add ${WORDS[b]} more!`;
    }
    function speakPrompt() { ctx.audio.speak(promptText()); }

    function bind() {
      root.querySelector('[data-action="home"]').addEventListener('click', ctx.onHome);
      root.querySelector('[data-action="replay"]').addEventListener('click', speakPrompt);
      const addBtn = root.querySelector('[data-action="add-brick"]');
      if (addBtn) addBtn.addEventListener('click', addBrick);
      root.querySelectorAll('[data-choice]').forEach((b) =>
        b.addEventListener('click', () => onChoice(Number(b.dataset.choice), b))
      );
    }

    function addBrick() {
      if (added >= b || busy) return;
      added++;
      const row = root.querySelector('[data-role="row-added"]');
      const brick = document.createElement('div');
      brick.className = 'brick';
      row.appendChild(brick);
      ctx.audio.chime(a + added - 1);
      if (added >= b) {
        const ans = root.querySelector('[data-role="answer"]');
        ans.textContent = String(a + b);
        busy = true;
        ctx.audio.correct();
        celebrate();
        registerSuccess();
      }
    }

    function onChoice(n, btn) {
      if (busy) return;
      if (n === a + b) {
        busy = true;
        const ans = root.querySelector('[data-role="answer"]');
        ans.textContent = String(a + b);
        ctx.audio.correct();
        celebrate();
        registerSuccess();
      } else {
        btn.classList.add('shake');
        ctx.audio.wrong();
        setTimeout(() => btn.classList.remove('shake'), 400);
      }
    }

    function celebrate() {
      const el = root.querySelector('.celebrate');
      el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    }

    function registerSuccess() {
      correct++;
      if (correct >= ADVANCE_THRESHOLD) {
        correct = 0;
        if (level < LEVELS.length - 1) {
          level++;
          ctx.onAdvance(level);
        }
      }
      setTimeout(nextRound, 1700);
    }

    function nextRound() {
      busy = false;
      added = 0;
      const pair = newPair();
      a = pair.a; b = pair.b;
      root.innerHTML = render();
      bind();
      speakPrompt();
    }
  },
  unmount() {
    if (window.__lucky) delete window.__lucky.add;
  },
};
```

- [ ] **Step 5: Run tests, expect PASS**

```bash
npm run test:e2e -- add
```

Expected: 5 × 2 = 10 passing.

- [ ] **Step 6: Commit**

```bash
git add styles/add.css js/games/add.js tests/e2e/add.spec.js index.html
git commit -m "feat(add): brick wall addition with free-tap and multiple-choice modes"
```

---

## Task 11: Confetti effect

**Files:**
- Create: `js/lib/confetti.js`
- Modify: `js/games/build.js`, `js/games/lift.js`, `js/games/add.js`

- [ ] **Step 1: Write `js/lib/confetti.js`**

```js
const COLORS = ['#ef5350', '#ffca28', '#66bb6a', '#42a5f5', '#ab47bc', '#ff7043'];

export function burstConfetti(container = document.body, count = 30) {
  const layer = document.createElement('div');
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:1000';
  container.appendChild(layer);

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    const size = 8 + Math.random() * 10;
    const dx = (Math.random() - 0.5) * 600;
    const dy = -200 - Math.random() * 300;
    piece.style.cssText = `
      position:absolute;
      left:50%; top:50%;
      width:${size}px; height:${size * 0.6}px;
      background:${COLORS[i % COLORS.length]};
      border-radius:2px;
      transform:translate(-50%,-50%);
      animation:confetti-fly 1.4s ease-out forwards;
      --dx:${dx}px; --dy:${dy}px;
    `;
    layer.appendChild(piece);
  }
  setTimeout(() => layer.remove(), 1500);
}

// Inject keyframes once
if (!document.getElementById('confetti-kf')) {
  const style = document.createElement('style');
  style.id = 'confetti-kf';
  style.textContent = `
    @keyframes confetti-fly {
      0%   { transform: translate(-50%,-50%) rotate(0); opacity: 1; }
      100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy) + 80vh)) rotate(720deg); opacity: 0; }
    }
  `;
  document.head.appendChild(style);
}
```

- [ ] **Step 2: Wire into all three games**

In `js/games/build.js`, at the top:

```js
import { burstConfetti } from '../lib/confetti.js';
```

Inside the `celebrate()` function, after the existing animation triggers:

```js
function celebrate() {
  const el = root.querySelector('.celebrate');
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  ctx.audio.correct();
  burstConfetti();
  timer = setTimeout(nextRound, 1700);
}
```

Apply the same pattern to `js/games/lift.js` and `js/games/add.js` — import, then call `burstConfetti()` in their celebrate paths.

- [ ] **Step 3: Re-run all e2e tests**

```bash
npm run test:e2e
```

Expected: still pass — confetti is purely cosmetic.

- [ ] **Step 4: Commit**

```bash
git add js/lib/confetti.js js/games/
git commit -m "feat(confetti): burst animation on celebrations"
```

---

## Task 12: Parent menu (gear icon, long-press, reset/mute/name)

**Files:**
- Create: `tests/e2e/parent-menu.spec.js`
- Modify: `js/main.js`, `styles/home.css`

- [ ] **Step 1: Write the failing tests**

Create `tests/e2e/parent-menu.spec.js`:

```js
import { test, expect } from '@playwright/test';

test('quick-tap on gear shows mute toggle', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-action="gear"]').click();
  await expect(page.locator('[data-menu="quick"]')).toBeVisible();
  await expect(page.locator('[data-action="mute-toggle"]')).toBeVisible();
});

test('mute toggle persists state', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-action="gear"]').click();
  await page.locator('[data-action="mute-toggle"]').click();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('lucky.progress')));
  expect(stored.muted).toBe(true);
});

test('long-press gear (1.5s) opens full menu with reset and name', async ({ page }) => {
  await page.goto('/');
  const gear = page.locator('[data-action="gear"]');
  await gear.dispatchEvent('pointerdown');
  await page.waitForTimeout(1700);
  await gear.dispatchEvent('pointerup');
  await expect(page.locator('[data-menu="full"]')).toBeVisible();
  await expect(page.locator('[data-action="reset-confirm"]')).toBeVisible();
  await expect(page.locator('[data-action="change-name"]')).toBeVisible();
});

test('reset progress requires confirmation and clears localStorage', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lucky.progress', JSON.stringify({
    name: 'Lucky', build: { level: 3 }, lift: { level: 2 }, add: { level: 1 }, muted: false,
  })));
  await page.goto('/');
  const gear = page.locator('[data-action="gear"]');
  await gear.dispatchEvent('pointerdown');
  await page.waitForTimeout(1700);
  await gear.dispatchEvent('pointerup');
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-action="reset-confirm"]').click();
  const stored = await page.evaluate(() => localStorage.getItem('lucky.progress'));
  expect(stored).toBeNull();
});

test('change name updates title', async ({ page }) => {
  await page.goto('/');
  const gear = page.locator('[data-action="gear"]');
  await gear.dispatchEvent('pointerdown');
  await page.waitForTimeout(1700);
  await gear.dispatchEvent('pointerup');
  page.once('dialog', (d) => d.accept('Sam'));
  await page.locator('[data-action="change-name"]').click();
  await expect(page.locator('.title')).toContainText('SAM');
});
```

- [ ] **Step 2: Run tests, expect FAIL**

```bash
npm run test:e2e -- parent-menu
```

- [ ] **Step 3: Add menu styles to `styles/home.css`**

Append:

```css
.parent-menu {
  position: absolute;
  top: 64px; right: 14px;
  background: var(--c-white);
  border: 4px solid var(--c-blue);
  border-radius: 18px;
  padding: 12px;
  z-index: 20;
  box-shadow: 0 6px 20px rgba(0,0,0,0.2);
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 200px;
}
.parent-menu button {
  background: var(--c-blue);
  color: var(--c-white);
  border-radius: 12px;
  padding: 12px 16px;
  font-size: 16px;
  font-weight: 700;
}
.parent-menu button.danger { background: var(--c-red); }
```

- [ ] **Step 4: Add menu logic to `js/main.js`**

After `renderHome` function definition, add:

```js
function bindGear() {
  const gear = root.querySelector('[data-action="gear"]');
  if (!gear) return;
  let pressTimer = null;
  let longFired = false;

  gear.addEventListener('pointerdown', (e) => {
    longFired = false;
    pressTimer = setTimeout(() => { longFired = true; openFullMenu(); }, 1500);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) =>
    gear.addEventListener(ev, () => {
      if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
    })
  );
  gear.addEventListener('click', () => {
    if (!longFired) openQuickMenu();
  });
}

function closeMenus() {
  root.querySelectorAll('.parent-menu').forEach((m) => m.remove());
}

function openQuickMenu() {
  closeMenus();
  const home = root.querySelector('.home');
  const muted = loadProgress().muted;
  const menu = document.createElement('div');
  menu.className = 'parent-menu';
  menu.dataset.menu = 'quick';
  menu.innerHTML = `
    <button data-action="mute-toggle">${muted ? '🔇 Unmute' : '🔊 Mute'}</button>
  `;
  home.appendChild(menu);
  menu.querySelector('[data-action="mute-toggle"]').addEventListener('click', () => {
    const newMuted = !loadProgress().muted;
    setMuted(newMuted);
    audio.setMuted(newMuted);
    closeMenus();
  });
}

function openFullMenu() {
  closeMenus();
  const home = root.querySelector('.home');
  const muted = loadProgress().muted;
  const menu = document.createElement('div');
  menu.className = 'parent-menu';
  menu.dataset.menu = 'full';
  menu.innerHTML = `
    <button data-action="change-name">✏️ Change name</button>
    <button data-action="mute-toggle">${muted ? '🔇 Unmute' : '🔊 Mute'}</button>
    <button data-action="reset-confirm" class="danger">🗑 Reset progress</button>
  `;
  home.appendChild(menu);
  menu.querySelector('[data-action="mute-toggle"]').addEventListener('click', () => {
    const newMuted = !loadProgress().muted;
    setMuted(newMuted);
    audio.setMuted(newMuted);
    closeMenus();
  });
  menu.querySelector('[data-action="change-name"]').addEventListener('click', () => {
    const newName = prompt('New name?', loadProgress().name);
    if (newName && newName.trim()) {
      setName(newName.trim());
      render('home');
    }
  });
  menu.querySelector('[data-action="reset-confirm"]').addEventListener('click', () => {
    if (confirm('Reset all progress?')) {
      resetProgress();
      audio.setMuted(false);
      render('home');
    }
  });
}
```

Also import the new helpers at the top of `main.js`:

```js
import { loadProgress, setLevel, setMuted, setName, resetProgress } from './progress.js';
```

And call `bindGear()` at the end of `renderHome()`:

```js
function renderHome() {
  // ...existing code...
  root.querySelectorAll('[data-tile]').forEach((el) => { /* ... */ });
  bindGear();
}
```

- [ ] **Step 5: Run tests, expect PASS**

```bash
npm run test:e2e -- parent-menu
```

Expected: 5 × 2 = 10 passing.

- [ ] **Step 6: Commit**

```bash
git add styles/home.css js/main.js tests/e2e/parent-menu.spec.js
git commit -m "feat(menu): parent gear with quick mute and long-press reset/name"
```

---

## Task 13: Progress persistence end-to-end test

**Files:**
- Create: `tests/e2e/progress.spec.js`

This is a final smoke test to confirm progress survives reloads across all three games.

- [ ] **Step 1: Write the test**

```js
import { test, expect } from '@playwright/test';

test('BUILD progress survives reload', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#build');
  // complete L0 fully (5 rounds: 2,3,2,3,4)
  for (const t of [2, 3, 2, 3, 4]) {
    for (let i = 0; i < t; i++) {
      await page.locator('[data-action="add-block"]').click();
    }
    await page.waitForTimeout(2000);
  }
  // now on L1
  await page.reload();
  await expect(page.locator('.prompt-bar')).toContainText('Build a tower of 3'); // L1[0] = 3
});

test('LIFT progress survives reload', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#lift');
  for (let i = 0; i < 6; i++) {
    const t = await page.evaluate(() => window.__lucky.lift.target);
    await page.locator(`[data-numeral="${t}"]`).click();
    await page.waitForTimeout(1500);
  }
  await page.reload();
  // pool should now be 1..5 (L1) — reasonable check: all numerals must be ≤ 5
  await page.waitForSelector('[data-numeral]');
  const nums = await page.locator('[data-numeral]').evaluateAll((els) => els.map((e) => Number(e.dataset.numeral)));
  expect(nums.every((n) => n <= 5)).toBe(true);
});

test('reset menu wipes progress for all three games', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lucky.progress', JSON.stringify({
    name: 'Lucky', build: { level: 4 }, lift: { level: 4 }, add: { level: 4 }, muted: false,
  })));
  await page.goto('/');
  const gear = page.locator('[data-action="gear"]');
  await gear.dispatchEvent('pointerdown');
  await page.waitForTimeout(1700);
  await gear.dispatchEvent('pointerup');
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-action="reset-confirm"]').click();
  await page.goto('/#build');
  await expect(page.locator('.prompt-bar')).toContainText('Build a tower of 2'); // L0[0]
});
```

- [ ] **Step 2: Run tests, expect PASS**

```bash
npm run test:e2e -- progress
```

Expected: 3 × 2 = 6 passing.

- [ ] **Step 3: Run full test suite**

```bash
npm run test
```

Expected: all unit + e2e tests pass.

- [ ] **Step 4: Commit**

```bash
git add tests/e2e/progress.spec.js
git commit -m "test: end-to-end persistence smoke tests"
```

---

## Task 14: README and manual play-test checklist

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write `README.md`**

```markdown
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

Open the URL on Lucky's actual iPad in Safari. Things to confirm with him watching:

- [ ] Voice on the home screen sounds clear and friendly
- [ ] Each game's voice prompt is intelligible
- [ ] Block / numeral / brick taps register first time
- [ ] He understands BUILD without parent help (if not, simplify the prompt)
- [ ] He understands LIFT without parent help — this is the hardest one
- [ ] ADD makes sense after a few rounds (or skip ADD until he's confident with LIFT)
- [ ] He stays engaged for ≥5 minutes
- [ ] Mute toggle works
- [ ] Reset works (parent test only)
- [ ] No crashes after rapid tapping

## Architecture

See `docs/superpowers/specs/2026-05-02-lucky-building-site-design.md`.

Short version: vanilla JS ES modules, hash router, three game modules (`js/games/`), shared `audio.js` + `progress.js`, no framework.
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: README with run/test/deploy instructions"
```

---

## Task 15: iPad polish pass

**Files:**
- Modify: as needed

This task is intentionally open-ended — it's the manual-iPad pass that the spec calls "the real test."

- [ ] **Step 1: Open the running app on the iPad you'll give Lucky**
- [ ] **Step 2: Walk through the on-device test checklist in `README.md`**
- [ ] **Step 3: Note issues**

Things likely to need tweaks (don't pre-empt — only fix what fails):
- Voice quality (if Web Speech is bad, plan v2 work to swap to MP3s)
- Tap target hit-detection (sometimes iPad Safari has weird offsets near safe areas)
- Animation jank on first interaction (iOS gates AudioContext until first gesture — already handled, but verify)
- Numeral readability against the busy gradient backgrounds

- [ ] **Step 4: For each issue found, fix and commit incrementally**

Each fix should follow the same TDD-then-implement pattern where possible.

---

## Self-review

**Spec coverage check:**

| Spec section | Tasks |
|--------------|-------|
| Persistence (`lucky.progress` shape) | Task 4 |
| Audio (speech + sfx + mute) | Task 5 |
| Home screen + 3 tiles + routing | Task 7 |
| BUILD: levels, mechanic, no-fail, max-level cap | Task 8 |
| LIFT: levels, distractors, 6-correct advance, wrong-answer feedback | Tasks 3, 9 |
| ADD: free-tap mode, multiple-choice mode, sum cap ≤ 10 | Tasks 3, 10 |
| Confetti animations | Task 11 |
| Parent menu (gear, long-press, mute/reset/name) | Task 12 |
| Persistence smoke tests | Task 13 |
| README + manual iPad test | Tasks 14, 15 |
| iPad-responsive layout | Tasks 2, 7 (viewport meta + media queries) |
| Color tokens, typography, ≥80px tap targets | Task 2 |
| `aria-live`, accessible labels | Tasks 6, 8, 9, 10 |

All spec sections mapped. ✅

**Placeholder scan:** No "TBD", no "implement later", no "similar to Task N" — every step has actual code. ✅

**Type/name consistency:**
- `mount(root, ctx)` and `unmount()` interface used consistently in all three games ✅
- `ctx` shape: `level`, `onAdvance`, `onHome`, `audio`, `childName` — used identically across games ✅
- `loadProgress()` / `saveProgress()` / `setLevel()` / `setMuted()` / `setName()` / `resetProgress()` — names match between Tasks 4 and 12 ✅
- `audio.speak / chime / correct / wrong / pop / setMuted / cancelSpeech` — referenced consistently ✅
- `data-action` and `data-numeral` / `data-choice` / `data-tile` selectors — used identically in tests and implementation ✅

Plan is complete and internally consistent.
