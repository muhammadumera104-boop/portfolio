// Paper burn: an element's sheet burns away from a few points, with a glowing ember edge and a charred rim,
// revealing what is underneath. Drawn on a small canvas that the browser scales up, so it stays cheap.

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const valueNoise = (x, y) => {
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

const fbm = (x, y) => {
  let sum = 0;
  let amp = 0.5;
  for (let o = 0; o < 4; o++) {
    sum += valueNoise(x, y) * amp;
    x *= 2.03;
    y *= 2.03;
    amp *= 0.5;
  }
  return sum;
};

const parseColour = (css) => {
  const m = css.match(/\d+(\.\d+)?/g);
  return m && m.length >= 3 ? m.slice(0, 3).map(Number) : [17, 17, 16];
};

/**
 * Burn `host` away. The canvas is painted in `colour` and placed inside `host`; anything else in `host` should be
 * hidden by the caller once this resolves its first frame. Resolves when the sheet is gone.
 */
export const paperBurn = (host, { colour = 'rgb(17,17,16)', duration = 1500 } = {}) =>
  new Promise((resolve) => {
    const W = innerWidth;
    const H = innerHeight;
    const scale = W > 900 ? 5 : 4;
    const gw = Math.ceil(W / scale);
    const gh = Math.ceil(H / scale);
    const canvas = document.createElement('canvas');
    canvas.width = gw;
    canvas.height = gh;
    canvas.className = 'burn';
    canvas.setAttribute('aria-hidden', 'true');
    host.append(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) { resolve(); return; }

    // Where the fire starts: one low on the left, one high on the right, one in the middle a moment later.
    const origins = [[0.18, 0.82, 0], [0.86, 0.22, 0.05], [0.55, 0.55, 0.18]];
    const field = new Float32Array(gw * gh);
    const aspect = W / H;
    let max = 0;
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const nx = x / gw;
        const ny = y / gh;
        let d = Infinity;
        for (const [ox, oy, delay] of origins) d = Math.min(d, Math.hypot((nx - ox) * aspect, ny - oy) + delay);
        const v = d + fbm(nx * 6 * aspect, ny * 6) * 0.42;
        field[y * gw + x] = v;
        if (v > max) max = v;
      }
    }
    for (let i = 0; i < field.length; i++) field[i] /= max;

    const [pr, pg, pb] = parseColour(colour);
    const img = ctx.createImageData(gw, gh);
    const px = img.data;
    const start = performance.now();

    const frame = (now) => {
      if (!canvas.isConnected) { resolve(); return; }
      const k = Math.min(1, (now - start) / duration);
      const t = -0.04 + (k * k * (3 - 2 * k)) * 1.12; // smoothstep, burns slowly, then catches
      for (let i = 0, j = 0; i < field.length; i++, j += 4) {
        const d = field[i] - t;
        if (d < 0) { px[j + 3] = 0; continue; }
        let r = pr; let g = pg; let b = pb; let a = 255;
        if (d < 0.012) { // the ember line, white-hot to orange
          const e = d / 0.012;
          r = 255; g = 236 - e * 90; b = 190 - e * 150;
          a = 255 * (0.55 + e * 0.45);
        } else if (d < 0.05) { // glowing char
          const e = (d - 0.012) / 0.038;
          r = 255 + (34 - 255) * e; g = 146 + (22 - 146) * e; b = 40 + (14 - 40) * e;
        } else if (d < 0.12) { // scorched paper just ahead of the flame
          const e = (d - 0.05) / 0.07;
          r = 34 + (pr - 34) * e; g = 22 + (pg - 22) * e; b = 14 + (pb - 14) * e;
        }
        px[j] = r; px[j + 1] = g; px[j + 2] = b; px[j + 3] = a;
      }
      ctx.putImageData(img, 0, 0);
      if (k < 1) requestAnimationFrame(frame);
      else { canvas.remove(); resolve(); }
    };
    requestAnimationFrame(frame);
  });
