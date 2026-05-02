import { pickDistractors, randomTarget } from '../lib/helpers.js';
import { burstConfetti } from '../lib/confetti.js';

const LEVELS = [
  { pool: [1, 2, 3], options: 3 },
  { pool: [1, 2, 3, 4, 5], options: 3 },
  { pool: [1, 2, 3, 4, 5, 6, 7], options: 3 },
  { pool: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], options: 3 },
  { pool: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], options: 4 },
];
const ADVANCE_THRESHOLD = 6;
const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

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
              ${numerals.map((n) => `<button class="num-hook" data-numeral="${n}" aria-label="${WORDS[n]}">${n}</button>`).join('')}
            </div>
          </div>
          <div class="celebrate" aria-hidden="true">🎉</div>
        </section>
      `;
    }

    function promptText() { return `${ctx.childName}, lift the ${WORDS[target].toUpperCase()}!`; }
    function speakPrompt() { ctx.audio.speak(`${ctx.childName}, lift the ${WORDS[target]}!`); }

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
        ctx.audio.speak(`Yes! ${WORDS[target]}!`);
        correct++;
        const cele = root.querySelector('.celebrate');
        cele.classList.remove('show'); void cele.offsetWidth; cele.classList.add('show');
        ctx.audio.correct();
        burstConfetti();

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
        ctx.audio.speak(`That's a ${WORDS[n]}. Try again!`);
        ctx.audio.wrong();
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
      hooks.innerHTML = numerals.map((n) => `<button class="num-hook" data-numeral="${n}" aria-label="${WORDS[n]}">${n}</button>`).join('');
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
