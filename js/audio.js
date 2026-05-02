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
      u.pitch = 1.15;
      u.lang = 'en-US';
      const voices = speechSynthesis.getVoices();
      const en = voices.filter((v) => /^en[-_]/i.test(v.lang));
      // known female voice names across iOS / macOS / Windows / Chrome
      const femaleNames = /samantha|karen|moira|tessa|susan|allison|ava|catherine|veena|victoria|fiona|zira|hazel|female|woman|google us english/i;
      const preferred =
        en.find((v) => femaleNames.test(v.name)) ||
        en.find((v) => /en-(US|GB|AU)/i.test(v.lang)) ||
        en[0];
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
