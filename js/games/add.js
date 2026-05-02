import { sumPair } from '../lib/helpers.js';
import { burstConfetti } from '../lib/confetti.js';

const LEVELS = [
  { aPool: [1, 2, 3, 4],       bPool: [1],       mode: 'tap',    sumCap: 10 },
  { aPool: [2, 3],             bPool: [2],       mode: 'tap',    sumCap: 10 },
  { aPool: [1, 2, 3, 4, 5],    bPool: [1, 2],    mode: 'tap',    sumCap: 10 },
  { aPool: [1, 2, 3, 4, 5],    bPool: [1, 2],    mode: 'choice', sumCap: 10 },
  { aPool: [1, 2, 3, 4, 5, 6, 7], bPool: [1, 2, 3], mode: 'choice', sumCap: 10 },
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
        const offset = (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 2));
        const guess = correctAns + offset;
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
      ctx.audio.speak(WORDS[a + added] || String(a + added));
      if (added >= b) {
        const ans = root.querySelector('[data-role="answer"]');
        ans.textContent = String(a + b);
        busy = true;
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
        ctx.audio.speak(`Yes! ${WORDS[a + b]}!`);
        celebrate();
        registerSuccess();
      } else {
        btn.classList.add('shake');
        ctx.audio.speak(`That's a ${WORDS[n]}. Try again!`);
        ctx.audio.wrong();
        setTimeout(() => btn.classList.remove('shake'), 400);
      }
    }

    function celebrate() {
      const el = root.querySelector('.celebrate');
      el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
      ctx.audio.correct();
      burstConfetti();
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
