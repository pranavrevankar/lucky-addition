import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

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
