export const addGame = {
  id: 'add',
  mount(root, ctx) {
    root.innerHTML = `
      <section class="scene" data-scene="add">
        <button class="home-btn" data-action="home" aria-label="Home">🏠</button>
        <div class="prompt-bar">ADD coming soon</div>
      </section>`;
    root.querySelector('[data-action="home"]').addEventListener('click', () => ctx.onHome());
  },
  unmount() {},
};
