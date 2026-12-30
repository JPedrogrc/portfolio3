/* Seção Sobre: pontos soltos (o problema) se organizam num sistema
   ligado, com dados passando entre interface, API, regras e banco de dados.
   O ciclo se repete; o cursor espalha os pontos por perto. */
(() => {
  const canvas = document.querySelector('.sys-canvas');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const C = { bg: '#17121f', dot: '#c9a8f0', dim: '#6b5a86', line: 'rgba(201,168,240,.28)', node: '#2a2236', text: '#ffffff', soft: '#bdb6cc', pulse: '#ffd27a' };
  // posições em fração da área (x, y)
  const NODES = [
    { id: 'ui', label: 'Interface', x: 0.30, y: 0.22 },
    { id: 'api', label: 'API', x: 0.62, y: 0.46 },
    { id: 'rules', label: 'Regras', x: 0.26, y: 0.66 },
    { id: 'db', label: 'Banco de dados', x: 0.66, y: 0.80 }
  ];
  const LINKS = [['ui', 'api'], ['api', 'rules'], ['api', 'db'], ['rules', 'db']];
  const N = 240;
  const CYCLE = 12000; // ms: bagunça, organiza, segura

  let W = 0, H = 0, dots = [], pulses = [], t0 = 0;
  const pointer = { x: -999, y: -999 };
  const node = id => NODES.find(n => n.id === id);
  const P = n => ({ x: n.x * W, y: n.y * H });

  function targets() {
    // pontos que formam os anéis dos nós e as linhas de ligação
    const out = [];
    const r = Math.min(W, H) * 0.085;
    NODES.forEach(n => {
      const c = P(n);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        out.push({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r });
      }
    });
    const per = Math.floor((N - out.length) / LINKS.length);
    LINKS.forEach(([a, b]) => {
      const A = P(node(a)), B = P(node(b));
      for (let i = 1; i <= per; i++) {
        const k = i / (per + 1);
        out.push({ x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k });
      }
    });
    while (out.length < N) out.push({ ...out[(Math.random() * out.length) | 0] });
    return out;
  }

  function build() {
    const r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    if (!W || !H) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const tg = targets();
    dots = tg.map(p => ({
      tx: p.x, ty: p.y,
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.6
    }));
    t0 = performance.now();
  }

  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const nodeRadius = () => Math.min(W, H) * 0.085;

  function draw(now) {
    const ph = still ? 0.9 : ((now - t0) % CYCLE) / CYCLE;
    // 0 a 0.25 bagunça, 0.25 a 0.42 organiza, 0.42 a 0.9 sistema, 0.9 a 1 desfaz
    let k;
    if (ph < 0.25) k = 0;
    else if (ph < 0.42) k = ease((ph - 0.25) / 0.17);
    else if (ph < 0.9) k = 1;
    else k = 1 - ease((ph - 0.9) / 0.1);

    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);

    // ligações e nós aparecem conforme o sistema se forma
    ctx.globalAlpha = k;
    ctx.strokeStyle = C.line; ctx.lineWidth = 1.5;
    LINKS.forEach(([a, b]) => {
      const A = P(node(a)), B = P(node(b));
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // pontos
    for (const d of dots) {
      if (!still) {
        d.x += d.vx; d.y += d.vy;
        if (d.x < 0 || d.x > W) d.vx *= -1;
        if (d.y < 0 || d.y > H) d.vy *= -1;
        const dx = d.x - pointer.x, dy = d.y - pointer.y, d2 = dx * dx + dy * dy;
        if (d2 < 3600) { const s = (60 - Math.sqrt(d2)) / 60; d.x += dx * s * 0.08; d.y += dy * s * 0.08; }
      }
      const x = d.x + (d.tx - d.x) * k, y = d.y + (d.ty - d.y) * k;
      ctx.fillStyle = k > 0.5 ? C.dot : C.dim;
      ctx.beginPath(); ctx.arc(x, y, 1.9, 0, Math.PI * 2); ctx.fill();
    }

    // dados passando pelas ligações quando o sistema está pronto
    if (k === 1 && !still) {
      if (Math.random() < 0.06) {
        const [a, b] = LINKS[(Math.random() * LINKS.length) | 0];
        pulses.push(Math.random() < 0.5 ? { a, b, s: 0 } : { a: b, b: a, s: 0 });
      }
    } else if (!still) pulses = [];
    pulses = pulses.filter(p => (p.s += 0.018) < 1);
    pulses.forEach(p => {
      const A = P(node(p.a)), B = P(node(p.b));
      const x = A.x + (B.x - A.x) * p.s, y = A.y + (B.y - A.y) * p.s;
      ctx.fillStyle = C.pulse; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
    });

    // nós por cima das linhas e dos dados
    ctx.globalAlpha = k;
    const R = nodeRadius();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    NODES.forEach(n => {
      const c = P(n);
      ctx.fillStyle = C.node; ctx.beginPath(); ctx.arc(c.x, c.y, R * 0.92, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.text;
      ctx.font = `700 ${Math.max(11, Math.round(R * 0.36))}px Manrope, Inter, sans-serif`;
      const words = n.label.split(' ');
      if (words.length > 2) {
        ctx.fillText(words.slice(0, 2).join(' '), c.x, c.y - R * 0.2);
        ctx.fillText(words.slice(2).join(' '), c.x, c.y + R * 0.22);
      } else ctx.fillText(n.label, c.x, c.y);
    });
    ctx.globalAlpha = 1;

    // legenda: problema ou sistema
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = `600 ${W < 360 ? 12 : 14}px Inter, sans-serif`;
    ctx.fillStyle = C.soft;
    ctx.globalAlpha = 1 - k; ctx.fillText('problema real', 20, H - 22);
    ctx.globalAlpha = k; ctx.fillText('sistema que funciona', 20, H - 22);
    ctx.globalAlpha = 1;

    if (!still) requestAnimationFrame(draw);
  }

  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
  });
  canvas.addEventListener('pointerleave', () => { pointer.x = pointer.y = -999; });

  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { build(); if (still) requestAnimationFrame(draw); }, 200);
  });

  build();
  requestAnimationFrame(draw);
})();
