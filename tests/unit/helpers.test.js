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
