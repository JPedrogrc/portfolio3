/* Ilustração do topo desenhada com caracteres de código.
   Lê a imagem base, transforma as partes escuras em caracteres
   e anima: montagem ao carregar, troca de caracteres, uma faixa
   de cor que percorre o rosto e o cursor afastando os caracteres. */
(() => {
  const fig = document.querySelector('.hero-photo');
  const canvas = fig && fig.querySelector('.code-face');
  const src = fig && fig.querySelector('.code-src');
  if (!canvas || !src || !canvas.getContext) return;

  const ctx = canvas.getContext('2d');
  const GLYPHS = '{}[]()<>/\\=+-*;:.,01#$&|!?_~%@';
  const INK = '#17121f';
  const ACAI = '#5a2d8c';
  const LIGHT = '#b9a3d6';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pick = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];

  let cells = [], W = 0, H = 0, step = 7, start = 0;
  const pointer = { x: -999, y: -999 };

  function build() {
    const rect = canvas.getBoundingClientRect();
    W = rect.width; H = rect.height;
    if (!W || !H) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    step = W < 380 ? 4.5 : 5;
    const cols = Math.floor(W / step), rows = Math.floor(H / step), S = 4;
    const off = document.createElement('canvas');
    off.width = cols * S; off.height = rows * S;
    const o = off.getContext('2d');
    o.fillStyle = '#fff'; o.fillRect(0, 0, off.width, off.height);
    o.drawImage(src, 0, 0, off.width, off.height);
    const px = o.getImageData(0, 0, off.width, off.height).data;
    // escuridão de cada célula: a mais forte dos seus pixels, para não perder as linhas finas
    const darkAt = (c, r) => {
      let m = 0;
      for (let y = r * S; y < r * S + S; y++) for (let x = c * S; x < c * S + S; x++) {
        const i = (y * off.width + x) * 4;
        const d = 1 - (px[i] + px[i + 1] + px[i + 2]) / 765;
        if (d > m) m = d;
      }
      return m;
    };

    cells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dark = darkAt(c, r);
        if (dark < 0.3) continue;
        const x = c * step + step / 2, y = r * step + step / 2;
        cells.push({
          x, y, dark,
          ch: pick(),
          sx: x + (Math.random() - 0.5) * W * 0.8,
          sy: y + (Math.random() - 0.5) * H * 0.8,
          dx: 0, dy: 0,
          delay: Math.random() * 500
        });
      }
    }
    start = performance.now();
  }

  const ease = t => 1 - Math.pow(1 - t, 3);

  function frame(now) {
    ctx.clearRect(0, 0, W, H);
    ctx.font = `700 ${Math.round(step * 1.4)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const t = now - start;
    const band = ((now / 4200) % 1.6 - 0.3) * (W + H); // faixa diagonal de cor

    for (const p of cells) {
      if (!still && Math.random() < 0.012) p.ch = pick();

      // cursor afasta os caracteres
      const ddx = p.x - pointer.x, ddy = p.y - pointer.y;
      const d2 = ddx * ddx + ddy * ddy, R = 46;
      if (!still && d2 < R * R) {
        const d = Math.sqrt(d2) || 1, f = (R - d) / R * 9;
        p.dx += (ddx / d * f - p.dx) * 0.25;
        p.dy += (ddy / d * f - p.dy) * 0.25;
      } else {
        p.dx *= 0.88; p.dy *= 0.88;
      }

      const k = still ? 1 : ease(Math.min(1, Math.max(0, (t - p.delay) / 1100)));
      const x = p.sx + (p.x - p.sx) * k + p.dx;
      const y = p.sy + (p.y - p.sy) * k + p.dy;

      const inBand = !still && Math.abs(p.x + p.y - band) < 34;
      ctx.globalAlpha = Math.min(1, 0.35 + p.dark * 0.9) * (0.25 + 0.75 * k);
      ctx.fillStyle = inBand ? ACAI : (p.dark > 0.55 ? INK : '#3a3346');
      if (inBand && p.dark < 0.4) ctx.fillStyle = LIGHT;
      ctx.fillText(p.ch, x, y);
    }
    ctx.globalAlpha = 1;
    if (!still) requestAnimationFrame(frame);
  }

  function setPointer(e) {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
  }
  canvas.addEventListener('pointermove', setPointer);
  canvas.addEventListener('pointerleave', () => { pointer.x = pointer.y = -999; });

  function go() {
    fig.classList.add('code-ready');
    build();
    if (!cells.length) { fig.classList.remove('code-ready'); return; }
    requestAnimationFrame(frame);
  }

  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { build(); if (still) requestAnimationFrame(frame); }, 200);
  });

  if (src.complete && src.naturalWidth) go();
  else src.addEventListener('load', go, { once: true });
})();
