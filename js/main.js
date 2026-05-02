import { loadProgress, setLevel, setMuted, setName, resetProgress } from './progress.js';
import { createAudio } from './audio.js';
import { buildGame } from './games/build.js';
import { liftGame } from './games/lift.js';
import { addGame } from './games/add.js';
import { countGame } from './games/count.js';

const GAMES = { build: buildGame, lift: liftGame, add: addGame, count: countGame };
const root = document.getElementById('app');
const audio = createAudio({ muted: loadProgress().muted });
let activeGame = null;

function navigate(scene) {
  if (location.hash !== `#${scene}`) {
    location.hash = `#${scene}`;
    return;
  }
  render(scene);
}

function render(scene) {
  if (activeGame?.unmount) {
    activeGame.unmount();
    activeGame = null;
  }
  audio.cancelSpeech();
  root.innerHTML = '';
  if (scene === 'home') return renderHome();
  const game = GAMES[scene];
  if (!game) return navigate('home');
  const progress = loadProgress();
  const ctx = {
    level: progress[game.id].level,
    onAdvance: (newLevel) => setLevel(game.id, newLevel),
    onHome: () => navigate('home'),
    audio,
    childName: progress.name,
  };
  activeGame = game;
  game.mount(root, ctx);
}

function renderHome() {
  const progress = loadProgress();
  root.innerHTML = `
    <section class="home" data-scene="home">
      <button class="gear" aria-label="Parent menu" data-action="gear">⚙️</button>
      <div class="header">
        <h1 class="title">${escape(progress.name.toUpperCase())}'S BUILDING SITE</h1>
        <div class="subtitle">tap a game</div>
      </div>
      <div class="grid">
        <button class="tile" data-tile="count" aria-label="Count things">
          <div class="tile-art">${tileArt('count')}</div>
          <div class="tile-label">COUNT</div>
        </button>
        <button class="tile" data-tile="build" aria-label="Build a tower">
          <div class="tile-art">${tileArt('build')}</div>
          <div class="tile-label">BUILD</div>
        </button>
        <button class="tile" data-tile="lift" aria-label="Lift the number">
          <div class="tile-art">${tileArt('lift')}</div>
          <div class="tile-label">LIFT</div>
        </button>
        <button class="tile" data-tile="add" aria-label="Add bricks">
          <div class="tile-art">${tileArt('add')}</div>
          <div class="tile-label">ADD</div>
        </button>
      </div>
    </section>
  `;
  root.querySelectorAll('[data-tile]').forEach((el) => {
    el.addEventListener('click', () => {
      audio.chime(0); // prime audio context on first user gesture
      navigate(el.dataset.tile);
    });
  });
  bindGear();
}

function bindGear() {
  const gear = root.querySelector('[data-action="gear"]');
  if (!gear) return;
  let pressTimer = null;
  let longFired = false;

  gear.addEventListener('pointerdown', () => {
    longFired = false;
    pressTimer = setTimeout(() => { longFired = true; openFullMenu(); }, 1500);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) =>
    gear.addEventListener(ev, () => {
      if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
    })
  );
  gear.addEventListener('click', () => {
    if (!longFired) openQuickMenu();
  });
}

function closeMenus() {
  root.querySelectorAll('.parent-menu').forEach((m) => m.remove());
}

function muteLabel() { return loadProgress().muted ? '🔇 Unmute' : '🔊 Mute'; }

function openQuickMenu() {
  closeMenus();
  const home = root.querySelector('.home');
  if (!home) return;
  const menu = document.createElement('div');
  menu.className = 'parent-menu';
  menu.dataset.menu = 'quick';
  menu.innerHTML = `<button data-action="mute-toggle">${muteLabel()}</button>`;
  home.appendChild(menu);
  menu.querySelector('[data-action="mute-toggle"]').addEventListener('click', toggleMute);
}

function openFullMenu() {
  closeMenus();
  const home = root.querySelector('.home');
  if (!home) return;
  const menu = document.createElement('div');
  menu.className = 'parent-menu';
  menu.dataset.menu = 'full';
  menu.innerHTML = `
    <button data-action="change-name">✏️ Change name</button>
    <button data-action="mute-toggle">${muteLabel()}</button>
    <button data-action="reset-confirm" class="danger">🗑 Reset progress</button>
  `;
  home.appendChild(menu);
  menu.querySelector('[data-action="mute-toggle"]').addEventListener('click', toggleMute);
  menu.querySelector('[data-action="change-name"]').addEventListener('click', () => {
    const newName = prompt('New name?', loadProgress().name);
    if (newName && newName.trim()) {
      setName(newName.trim());
      render('home');
    }
  });
  menu.querySelector('[data-action="reset-confirm"]').addEventListener('click', () => {
    if (confirm('Reset all progress?')) {
      resetProgress();
      audio.setMuted(false);
      render('home');
    }
  });
}

function toggleMute() {
  const newMuted = !loadProgress().muted;
  setMuted(newMuted);
  audio.setMuted(newMuted);
  closeMenus();
}

function tileArt(kind) {
  if (kind === 'build') {
    return `
      <div style="display:flex;flex-direction:column-reverse;align-items:center">
        <div style="width:80px;height:24px;background:#ef5350;border-radius:4px;margin:1px 0"></div>
        <div style="width:80px;height:24px;background:#ffca28;border-radius:4px;margin:1px 0"></div>
        <div style="width:80px;height:24px;background:#66bb6a;border-radius:4px;margin:1px 0"></div>
        <div style="width:80px;height:24px;background:#42a5f5;border-radius:4px;margin:1px 0"></div>
      </div>`;
  }
  if (kind === 'lift') {
    return `
      <div style="position:relative;width:100%;height:140px">
        <div style="position:absolute;top:8px;left:12%;right:12%;height:8px;background:#5d4037;border-radius:4px"></div>
        <div style="position:absolute;top:8px;left:50%;width:8px;margin-left:-4px;bottom:0;background:#5d4037"></div>
        <div style="position:absolute;top:50px;left:8%;width:48px;height:48px;border-radius:50%;background:#fff;border:4px solid #2e7d32;display:flex;align-items:center;justify-content:center;font-weight:900;color:#2e7d32">2</div>
        <div style="position:absolute;top:60px;left:50%;transform:translateX(-50%);width:48px;height:48px;border-radius:50%;background:#fff;border:4px solid #ff6f00;display:flex;align-items:center;justify-content:center;font-weight:900;color:#ff6f00">3</div>
        <div style="position:absolute;top:50px;right:8%;width:48px;height:48px;border-radius:50%;background:#fff;border:4px solid #2e7d32;display:flex;align-items:center;justify-content:center;font-weight:900;color:#2e7d32">5</div>
      </div>`;
  }
  if (kind === 'add') {
    return `
      <div style="display:flex;align-items:center;gap:14px;font-size:48px;font-weight:900;color:#1565c0">
        <div style="display:flex;flex-direction:column-reverse">
          <div style="width:44px;height:20px;background:#c62828;border:3px solid #7f1d1d;border-radius:3px"></div>
          <div style="width:44px;height:20px;background:#c62828;border:3px solid #7f1d1d;border-radius:3px"></div>
        </div>
        <span>+</span>
        <div style="width:44px;height:20px;background:#c62828;border:3px solid #7f1d1d;border-radius:3px"></div>
      </div>`;
  }
  if (kind === 'count') {
    return `
      <div style="display:flex;flex-direction:column;align-items:center;gap:10px">
        <div style="display:flex;gap:6px;font-size:40px">🍎🍎🍎</div>
        <div style="font-size:54px;font-weight:900;color:#ab47bc;-webkit-text-stroke:3px #fff;text-shadow:3px 3px 0 rgba(0,0,0,0.15)">?</div>
      </div>`;
  }
  return '';
}

function escape(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}

window.addEventListener('hashchange', () => render(currentScene()));
function currentScene() {
  const h = location.hash.replace('#', '');
  return ['home', 'build', 'lift', 'add', 'count'].includes(h) ? h : 'home';
}

window.__lucky = { audio, navigate };

if (!location.hash) location.hash = '#home';
render(currentScene());
