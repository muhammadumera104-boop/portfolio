// Three effects: a liquid ripple on project pictures, an image accordion on the Projects page and a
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
    // Touch screens have no pointer to follow: the drop wanders round the button by itself while it is on screen.
    if (!finePointer()) {
      let on = false;
      new IntersectionObserver(([e]) => (on = e.isIntersecting)).observe(btn);
      const wander = (t) => {
        if (on) {
          const r = btn.getBoundingClientRect();
          aim(Math.cos(t / 900) * (r.width / 2 + 6), Math.sin(t / 650) * 30);
        }
        requestAnimationFrame(wander);
      };
      requestAnimationFrame(wander);
    }
  });
};

export function initReelFx() {
  accordion(); // also a way to browse, so it works with reduced motion too
  if (reduced()) return;
  filters();
  liquid();
  venom();
}
