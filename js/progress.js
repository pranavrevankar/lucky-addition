export const KEY = 'lucky.progress';

export const DEFAULT_PROGRESS = Object.freeze({
  name: 'Lucky',
  build: { level: 0 },
  lift:  { level: 0 },
  add:   { level: 0 },
  count: { level: 0 },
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
