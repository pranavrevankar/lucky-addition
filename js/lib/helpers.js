// Pure helpers. No DOM, no globals. Easy to unit test.

export function randomTarget(pool) {
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickDistractors(target, pool, count) {
  const candidates = pool.filter((n) => n !== target);
  if (candidates.length < count) {
    throw new Error(`pool too small: need ${count} distractors, got ${candidates.length}`);
  }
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
  for (let i = 0; i < 200; i++) {
    const a = randomTarget(poolA);
    const b = randomTarget(poolB);
    if (a + b <= cap) return { a, b };
  }
  throw new Error('sumPair could not find a valid pair within cap');
}
