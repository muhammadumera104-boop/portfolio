// Paper burn: a sheet of cream paper, with the intro's text printed on it, catches fire at one corner and burns
// away in a sweep: a flickering flame front, a white-hot line, a black charred rim, a brown scorch ahead of it and
// sparks rising off the edge. What is underneath (the real page) shows through the hole. Drawn on a canvas at half
// resolution that the browser scales up; one frame costs a few milliseconds.

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const noise = (x, y) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

const fbm = (x, y, octaves = 4) => {
  let sum = 0;
  let amp = 0.5;
  for (let o = 0; o < octaves; o++) {
    sum += noise(x, y) * amp;
    x *= 2.03;
    y *= 2.03;
    amp *= 0.5;
  }
  return sum;
};

const mix = (a, b, t) => a + (b - a) * t;

/**
 * Burn the page-sized `host` away. `paint(ctx, scale)` draws the sheet (paper and its text) onto a canvas the size
 * of the viewport divided by `scale`; the caller hides its own DOM copy once the promise's first frame is up.
 */
export const paperBurn = (host, { paint, duration = 2200 } = {}) =>
  new Promise((resolve) => {
    const W = innerWidth;
    const H = innerHeight;
    const scale = 2;
    const gw = Math.ceil(W / scale);
    const gh = Math.ceil(H / scale);
    const canvas = document.createElement('canvas');
    canvas.width = gw;
    canvas.height = gh;
    canvas.className = 'burn';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) { resolve(); return; }

    // The sheet as it looks before the fire: paper, grain and the printed text.
    paint?.(ctx, scale, gw, gh);
    const sheet = ctx.getImageData(0, 0, gw, gh).data;
    host.append(canvas);

    // The burn order: a sweep from the bottom-left corner to the top-right, broken up by large, slow noise so the
    // front is ragged like real paper. Normalised to 0..1.
    const aspect = W / H;
    const field = new Float32Array(gw * gh);
    let lo = Infinity;
    let hi = -Infinity;
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const nx = x / gw;
        const ny = y / gh;
        const sweep = Math.hypot(nx * aspect, 1 - ny) / Math.hypot(aspect, 1);
        const v = sweep * 0.78 + fbm(nx * 3.2 * aspect, ny * 3.2) * 0.34;
        field[y * gw + x] = v;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
    for (let i = 0; i < field.length; i++) field[i] = (field[i] - lo) / (hi - lo);

    const out = ctx.createImageData(gw, gh);
    const px = out.data;
    const sparks = [];
    const start = performance.now();

    const frame = (now) => {
      if (!canvas.isConnected) { resolve(); return; }
      const time = (now - start) / 1000;
      const k = Math.min(1, (now - start) / duration);
      // Catches slowly, then runs: the front goes from just before the corner to past the far edge.
      const t = -0.06 + k ** 1.35 * 1.2;

      for (let y = 0, i = 0; y < gh; y++) {
        for (let x = 0; x < gw; x++, i++) {
          const j = i * 4;
          let d = field[i] - t;
          if (d < -0.1) { px[j + 3] = 0; continue; } // long burnt: nothing left to draw
          if (d > 0.2) { // untouched paper
            px[j] = sheet[j]; px[j + 1] = sheet[j + 1]; px[j + 2] = sheet[j + 2]; px[j + 3] = 255;
            continue;
          }
          // Near the front the edge flickers: fine noise that moves upwards over time.
          if (d < 0.08) d += (fbm(x * 0.09, y * 0.09 + time * 2.6, 2) - 0.5) * 0.045;
          if (d < -0.07) { px[j + 3] = 0; continue; }
          let r; let g; let b; let a = 255;
          if (d < 0) {
            // Flames licking up from the burnt side.
            const f = (1 + d / 0.07) * fbm(x * 0.05, y * 0.035 + time * 3.4, 2) * 1.75;
            if (f < 0.35) { px[j + 3] = 0; continue; }
            const e = Math.min(1, (f - 0.35) / 0.65);
            r = 255; g = mix(70, 214, e); b = mix(0, 92, e); a = mix(40, 235, e);
          } else if (d < 0.006) { // white-hot line
            r = 255; g = 244; b = 205;
          } else if (d < 0.022) { // orange glow into deep red
            const e = (d - 0.006) / 0.016;
            r = mix(255, 150, e); g = mix(160, 28, e); b = mix(40, 8, e);
          } else if (d < 0.05) { // char
            const e = (d - 0.022) / 0.028;
            r = mix(60, 14, e); g = mix(14, 11, e); b = mix(6, 10, e);
          } else { // scorch: the paper browns before it burns
            const e = Math.min(1, (d - 0.05) / 0.15);
            const sr = sheet[j]; const sg = sheet[j + 1]; const sb = sheet[j + 2];
            r = mix(38, sr, e ** 0.6); g = mix(24, sg, e ** 0.6); b = mix(14, sb, e ** 0.6);
          }
          px[j] = r; px[j + 1] = g; px[j + 2] = b; px[j + 3] = a;
          // Now and then a spark leaves the hot line.
          if (d < 0.01 && d > 0 && Math.random() < 0.0016) sparks.push({ x, y, vx: (Math.random() - 0.3) * 0.6, vy: -0.6 - Math.random() * 1.2, life: 1 });
        }
      }
      ctx.putImageData(out, 0, 0);

      ctx.globalCompositeOperation = 'lighter';
      for (let s = sparks.length - 1; s >= 0; s--) {
        const p = sparks[s];
        p.x += p.vx; p.y += p.vy; p.vy -= 0.01; p.life -= 0.022;
        if (p.life <= 0) { sparks.splice(s, 1); continue; }
        ctx.fillStyle = `rgba(255, ${Math.round(150 + 90 * p.life)}, 60, ${p.life})`;
        ctx.fillRect(p.x, p.y, 1.2, 1.2);
      }
      ctx.globalCompositeOperation = 'source-over';

      if (k < 1 || sparks.length) requestAnimationFrame(frame);
      else { canvas.remove(); resolve(); }
    };
    requestAnimationFrame(frame);
  });

/** Draws a DOM text element onto the sheet canvas where it sits on screen, in its own font and colour. */
export const printText = (ctx, el, scale) => {
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  const cs = getComputedStyle(el);
  const size = parseFloat(cs.fontSize) / scale;
  if ('fontStretch' in ctx) ctx.fontStretch = parseFloat(cs.fontStretch) >= 112 ? 'expanded' : 'normal';
  ctx.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
  ctx.fillStyle = cs.color;
  if ('letterSpacing' in ctx) ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : `${parseFloat(cs.letterSpacing) / scale}px`;
  ctx.textBaseline = 'alphabetic';
  const text = cs.textTransform === 'uppercase' ? el.textContent.toUpperCase() : el.textContent;
  const m = ctx.measureText(text);
  const asc = m.fontBoundingBoxAscent ?? size * 0.8;
  const desc = m.fontBoundingBoxDescent ?? size * 0.2;
  const lh = (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2) / scale;
  ctx.textAlign = 'left';
  ctx.fillText(text, r.left / scale, r.top / scale + (lh - (asc + desc)) / 2 + asc);
};
