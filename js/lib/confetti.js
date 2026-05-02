const COLORS = ['#ef5350', '#ffca28', '#66bb6a', '#42a5f5', '#ab47bc', '#ff7043'];

if (typeof document !== 'undefined' && !document.getElementById('confetti-kf')) {
  const style = document.createElement('style');
  style.id = 'confetti-kf';
  style.textContent = `
    @keyframes confetti-fly {
      0%   { transform: translate(-50%,-50%) rotate(0); opacity: 1; }
      100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy) + 80vh)) rotate(720deg); opacity: 0; }
    }
  `;
  document.head.appendChild(style);
}

export function burstConfetti(container = document.body, count = 30) {
  const layer = document.createElement('div');
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:1000';
  container.appendChild(layer);

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    const size = 8 + Math.random() * 10;
    const dx = (Math.random() - 0.5) * 600;
    const dy = -200 - Math.random() * 300;
    piece.style.cssText = `
      position:absolute;
      left:50%; top:50%;
      width:${size}px; height:${size * 0.6}px;
      background:${COLORS[i % COLORS.length]};
      border-radius:2px;
      transform:translate(-50%,-50%);
      animation:confetti-fly 1.4s ease-out forwards;
      --dx:${dx}px; --dy:${dy}px;
    `;
    layer.appendChild(piece);
  }
  setTimeout(() => layer.remove(), 1500);
}
