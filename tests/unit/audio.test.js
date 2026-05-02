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
    cancel: () => {}, // tracked; doesn't wipe historical utterances log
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
