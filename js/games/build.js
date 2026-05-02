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
