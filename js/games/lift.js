export const liftGame = {
  id: 'lift',
  mount(root, ctx) {
    root.innerHTML = `
      <section class="scene" data-scene="lift">
        <button class="home-btn" data-action="home" aria-label="Home">🏠</button>
        <div class="prompt-bar">LIFT coming soon</div>
      </section>`;
    root.querySelector('[data-action="home"]').addEventListener('click', () => ctx.onHome());
  },
  unmount() {},
};
