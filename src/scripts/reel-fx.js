// Four effects: an ASCII portrait, a liquid ripple on project pictures, an image accordion on the Projects page and a
// "venom" button whose liquid body reaches for the pointer. All stay still with reduced motion.

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
const svgNS = 'http://www.w3.org/2000/svg';

/** One hidden SVG with the filters the effects below use. */
const filters = () => {
  if (document.getElementById('fx-filters')) return;
  const svg = document.createElementNS(svgNS, 'svg');
  svg.id = 'fx-filters';
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  svg.innerHTML = `
    <filter id="fx-liquid" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="3" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="fx-goo">
      <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b"/>
      <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"/>
    </filter>`;
  document.body.append(svg);
};

// ── ASCII portrait ──────────────────────────────────────────────────────────────────────────────────────────────
/** The portrait first appears as characters that settle into the photo; afterwards a lens of characters follows the
 * pointer (or a tap) across it. */
const asciiPortrait = () => {
  document.querySelectorAll('.portrait').forEach((fig) => {
    const img = fig.querySelector('img');
    if (!img) return;
    const run = () => {
      const canvas = document.createElement('canvas');
      canvas.className = 'portrait__ascii';
      canvas.setAttribute('aria-hidden', 'true');
      fig.querySelector('picture')?.after(canvas);
      const ctx = canvas.getContext('2d');
      const RAMP = ' .:-=+*#%@';
      let cells = [];
      let cols = 0;
      let rows = 0;
      let cw = 0;
      let ch = 0;
      let dpr = 1;
      const sample = () => {
        const r = fig.getBoundingClientRect();
        dpr = Math.min(2, devicePixelRatio || 1);
        canvas.width = Math.round(r.width * dpr);
        canvas.height = Math.round(r.height * dpr);
        cw = Math.max(6, r.width / 70);
        ch = cw * 1.6;
        cols = Math.ceil(r.width / cw);
        rows = Math.ceil(r.height / ch);
        const off = document.createElement('canvas');
        off.width = cols;
        off.height = rows;
        const o = off.getContext('2d', { willReadFrequently: true });
        // object-fit: cover, like the photo underneath.
        const s = Math.max(cols / img.naturalWidth, rows / img.naturalHeight);
        const w = img.naturalWidth * s;
        const h = img.naturalHeight * s;
        o.drawImage(img, (cols - w) / 2, (rows - h) / 2, w, h);
        const data = o.getImageData(0, 0, cols, rows).data;
        cells = [];
        for (let y = 0; y < rows; y++)
          for (let x = 0; x < cols; x++) {
            const i = (y * cols + x) * 4;
            const lum = (0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]) / 255;
            cells.push(RAMP[Math.min(RAMP.length - 1, Math.floor((1 - lum) * RAMP.length))]);
          }
      };
      const style = () => getComputedStyle(document.documentElement);
      let lens = null;
      let reveal = 0;
      const t0 = performance.now();
      let raf = 0;
      const draw = (t) => {
        raf = 0;
        reveal = Math.min(1, (t - t0) / 2200);
        const css = style();
        const bg = css.getPropertyValue('--bg').trim() || '#fff';
        const fg = css.getPropertyValue('--fg').trim() || '#000';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.font = `${Math.round(ch * 0.95)}px ui-monospace, Consolas, monospace`;
        ctx.textBaseline = 'top';
        const front = (1 - reveal) * (rows + 8) - 4; // rows above this line are still characters
        const R = 9;
        let any = false;
        for (let y = 0; y < rows; y++)
          for (let x = 0; x < cols; x++) {
            let a = Math.max(0, Math.min(1, front - y + Math.sin(x * 0.7 + t / 300) * 1.5));
            if (lens) {
              const d = Math.hypot(x - lens.x / cw, (y - lens.y / ch) * 1.6);
              a = Math.max(a, Math.max(0, 1 - d / R) ** 0.6);
            }
            if (a <= 0.02) continue;
            any = true;
            ctx.globalAlpha = a;
            ctx.fillStyle = bg;
            ctx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5);
            ctx.fillStyle = fg;
            const flick = a < 0.9 && Math.random() < 0.15 ? RAMP[(Math.random() * RAMP.length) | 0] : cells[y * cols + x];
            ctx.fillText(flick, x * cw, y * ch);
          }
        ctx.globalAlpha = 1;
        if (reveal < 1 || lens || any) raf = requestAnimationFrame(draw);
      };
      const kick = () => {
        if (!raf) raf = requestAnimationFrame(draw);
      };
      sample();
      kick();
      addEventListener('resize', () => {
        sample();
        kick();
      });
      const at = (e) => {
        const r = fig.getBoundingClientRect();
        lens = { x: e.clientX - r.left, y: e.clientY - r.top };
        kick();
      };
      if (finePointer()) {
        // Listen on the window: the big name in the home hero lies over the portrait and takes its events.
        addEventListener('pointermove', (e) => {
          const r = fig.getBoundingClientRect();
          const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
          if (inside) at(e);
          else if (lens) lens = null;
        }, { passive: true });
      } else {
        fig.addEventListener('pointerdown', (e) => {
          at(e);
          setTimeout(() => (lens = null), 900);
        });
      }
    };
    if (img.complete && img.naturalWidth) run();
    else img.addEventListener('load', run, { once: true });
  });
};

// ── Liquid ripple ───────────────────────────────────────────────────────────────────────────────────────────────
/** Pictures in the project gallery and the showcase ripple like water when the pointer (or a finger) arrives. */
const liquid = () => {
  const map = document.querySelector('#fx-liquid feDisplacementMap');
  const turb = document.querySelector('#fx-liquid feTurbulence');
  if (!map) return;
  let active = null;
  let t0 = 0;
  const step = (t) => {
    if (!active) return;
    const k = (t - t0) / 900;
    const s = k < 1 ? Math.sin(k * Math.PI) * 38 : 0;
    map.setAttribute('scale', s.toFixed(1));
    turb.setAttribute('baseFrequency', `${(0.012 + k * 0.004).toFixed(4)} ${(0.02 + k * 0.006).toFixed(4)}`);
    if (k < 1) requestAnimationFrame(step);
    else {
      active.classList.remove('is-liquid');
      active = null;
    }
  };
  const start = (img) => {
    if (active && active !== img) active.classList.remove('is-liquid');
    active = img;
    img.classList.add('is-liquid');
    t0 = performance.now();
    requestAnimationFrame(step);
  };
  document.addEventListener(finePointer() ? 'pointerover' : 'pointerdown', (e) => {
    const media = e.target.closest?.('.work-card__media, .showcase__window');
    if (!media || (e.relatedTarget && media.contains(e.relatedTarget))) return;
    const img = media.querySelector('img');
    if (img) start(img);
  });
};

// ── Image accordion ─────────────────────────────────────────────────────────────────────────────────────────────
/** Hover (or tap) a strip to open it; the second tap on a phone follows the link. */
const accordion = () => {
  document.querySelectorAll('[data-accordion]').forEach((box) => {
    const items = [...box.querySelectorAll('.accordion__item')];
    const open = (el) => items.forEach((i) => i.classList.toggle('is-open', i === el));
    items.forEach((el) => {
      el.addEventListener('pointerenter', () => finePointer() && open(el));
      el.addEventListener('focus', () => open(el));
      el.addEventListener('click', (e) => {
        if (!el.classList.contains('is-open')) {
          e.preventDefault();
          open(el);
        }
      });
    });
    // Phones: the strips also open one by one as the box scrolls through the screen.
    if (!finePointer() && !reduced()) {
      const update = () => {
        const r = box.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const k = Math.max(0, Math.min(0.999, (innerHeight * 0.55 - r.top) / r.height));
        const el = items[Math.floor(k * items.length)];
        if (el && !el.classList.contains('is-open')) open(el);
      };
      addEventListener('scroll', update, { passive: true });
    }
  });
};

// ── Venom button ────────────────────────────────────────────────────────────────────────────────────────────────
/** The button's body is liquid: a drop stretches out of it towards the pointer and falls back with a wobble. */
const venom = () => {
  document.querySelectorAll('.cta-band .btn--paper, [data-venom]').forEach((btn) => {
    if (btn.querySelector('.venom')) return;
    btn.classList.add('has-venom');
    btn.insertAdjacentHTML('afterbegin', '<span class="venom" aria-hidden="true"><i class="venom__body"></i><i class="venom__drop"></i><i class="venom__drip"></i></span>');
    const drop = btn.querySelector('.venom__drop');
    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let raf = 0;
    const tick = () => {
      x += (tx - x) * 0.14;
      y += (ty - y) * 0.14;
      drop.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    const aim = (nx, ny) => {
      tx = nx;
      ty = ny;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const zone = btn.closest('section') || btn;
    zone.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      if (d > 260) return aim(0, 0);
      const pull = Math.min(1, (260 - d) / 160);
      aim(Math.max(-r.width / 2 - 24, Math.min(r.width / 2 + 24, dx)) * pull, Math.max(-46, Math.min(46, dy)) * pull);
    });
    zone.addEventListener('pointerleave', () => aim(0, 0));
  });
};

export function initReelFx() {
  accordion(); // also a way to browse, so it works with reduced motion too
  if (reduced()) return;
  filters();
  asciiPortrait();
  liquid();
  venom();
}
