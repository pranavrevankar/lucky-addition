import { pickDistractors, randomTarget } from '../lib/helpers.js';
import { burstConfetti } from '../lib/confetti.js';

const OBJECTS = [
  { word: 'apple',  plural: 'apples',  emoji: '🍎' },
  { word: 'duck',   plural: 'ducks',   emoji: '🦆' },
  { word: 'ball',   plural: 'balls',   emoji: '⚽' },
  { word: 'star',   plural: 'stars',   emoji: '⭐' },
  { word: 'truck',  plural: 'trucks',  emoji: '🚚' },
  { word: 'banana', plural: 'bananas', emoji: '🍌' },
  { word: 'cat',    plural: 'cats',    emoji: '🐱' },
  { word: 'car',    plural: 'cars',    emoji: '🚗' },
  { word: 'heart',  plural: 'hearts',  emoji: '❤️' },
  { word: 'brick',  plural: 'bricks',  emoji: '🧱' },
  { word: 'tree',   plural: 'trees',   emoji: '🌳' },
  { word: 'cookie', plural: 'cookies', emoji: '🍪' },
];

const LEVELS = [
  { pool: [1, 2, 3, 5, 7, 10], options: 3 },
  { pool: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], options: 3 },
  { pool: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], options: 4 },
  { pool: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], options: 4 },
  { pool: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], options: 4 },
];
const ADVANCE_THRESHOLD = 6;
const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

export const countGame = {
  id: 'count',
  mount(root, ctx) {
    let level = Math.min(ctx.level, LEVELS.length - 1);
    let correctCount = 0;
    let target = randomTarget(LEVELS[level].pool);
    let lastObject = null;
    let object = pickObject();
    let options = buildOptions();
    let busy = false;

    window.__lucky = window.__lucky || {};
    window.__lucky.count = {
      get target() { return target; },
      get correct() { return correctCount; },
      get object() { return object.word; },
    };

    root.innerHTML = render();
    bind();
    speakPrompt();

    function pickObject() {
      let next;
      do {
        next = OBJECTS[Math.floor(Math.random() * OBJECTS.length)];
      } while (lastObject && next.word === lastObject.word);
      lastObject = next;
      return next;
    }

    function buildOptions() {
      const cfg = LEVELS[level];
      const distractors = pickDistractors(target, cfg.pool, cfg.options - 1);
      const all = [target, ...distractors];
      for (let i = all.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
      }
      return all;
    }

    function render() {
      const objectsHtml = Array.from({ length: target }, () => `<div class="cnt-obj">${object.emoji}</div>`).join('');
      return `
        <section class="scene" data-scene="count">
          <button class="home-btn" data-action="home" aria-label="Home">🏠</button>
          <div class="prompt-bar" data-action="replay" aria-live="polite">${promptText()}</div>
          <div class="play-area">
            <div class="cnt-objects" data-role="objects">${objectsHtml}</div>
            <div class="cnt-options">
              ${options.map((n) => `<button class="cnt-option" data-numeral="${n}" aria-label="${WORDS[n]}">${n}</button>`).join('')}
            </div>
          </div>
          <div class="celebrate" aria-hidden="true">🎉</div>
        </section>
      `;
    }

    function promptText() { return `How many ${object.plural}?`; }
    function speakPrompt() { ctx.audio.speak(promptText()); }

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
        btn.classList.add('chosen');
        ctx.audio.speak(`Yes! ${WORDS[target]}!`);
        correctCount++;
        const cele = root.querySelector('.celebrate');
        cele.classList.remove('show'); void cele.offsetWidth; cele.classList.add('show');
        ctx.audio.correct();
        burstConfetti();

        if (correctCount >= ADVANCE_THRESHOLD) {
          correctCount = 0;
          if (level < LEVELS.length - 1) {
            level++;
            ctx.onAdvance(level);
          }
        }
        setTimeout(nextRound, 1300);
      } else {
        btn.classList.add('shake');
        ctx.audio.speak(`That's a ${WORDS[n]}. Try again!`);
        ctx.audio.wrong();
        setTimeout(() => btn.classList.remove('shake'), 400);
      }
    }

    function nextRound() {
      busy = false;
      target = randomTarget(LEVELS[level].pool);
      object = pickObject();
      options = buildOptions();
      root.innerHTML = render();
      bind();
      speakPrompt();
    }
  },
  unmount() {
    if (window.__lucky) delete window.__lucky.count;
  },
};
