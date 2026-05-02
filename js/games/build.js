export const buildGame = {
  id: 'build',
  mount(root, ctx) {
    root.innerHTML = `
      <section class="scene" data-scene="build">
        <button class="home-btn" data-action="home" aria-label="Home">🏠</button>
        <div class="prompt-bar">BUILD coming soon</div>
      </section>`;
    root.querySelector('[data-action="home"]').addEventListener('click', () => ctx.onHome());
  },
  unmount() {},
};
