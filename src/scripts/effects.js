import { initReelFx } from './reel-fx.js';
import { initPageFx } from './page-fx.js';
// Four signature effects, all in black and white:
//  - liquid glass: the header pills catch a soft highlight that follows the pointer;
//  - flashlight: on the dark statement, the pointer is a torch that reveals the code underneath;
//  - showcase: on the home page the featured projects change inside one pinned browser window as you scroll;
//  - particle text: the footer wordmark is drawn as dust that scatters from the pointer and settles back.
// Each one is decoration over real markup: without JavaScript, or with reduced motion, the page reads the same.
// GSAP is loaded only where the showcase exists (the home page), so blog and case-study pages stay light.

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Liquid glass: each pill gets --gx/--gy, where its specular highlight sits. */
const liquidGlass = () => {
  if (!finePointer()) return;
  document.querySelectorAll('.logo, .site-nav__list, .site-header__actions .icon-btn').forEach((el) => {
    el.classList.add('glass');
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--gx', `${e.clientX - r.left}px`);
      el.style.setProperty('--gy', `${e.clientY - r.top}px`);
    });
  });
};

/** Flashlight: the statement's hidden code layer shows only inside a circle around the pointer. */
const flashlight = () => {
  const section = document.querySelector('[data-torch]');
  if (!section || !finePointer() || reduced()) return;
  let frame = 0;
  let x = 0;
  let y = 0;
  const paint = () => {
    frame = 0;
    section.style.setProperty('--tx', `${x}px`);
    section.style.setProperty('--ty', `${y}px`);
  };
  section.addEventListener('pointermove', (e) => {
    const r = section.getBoundingClientRect();
    x = e.clientX - r.left;
    y = e.clientY - r.top;
    section.classList.add('is-lit');
    if (!frame) frame = requestAnimationFrame(paint);
  });
  section.addEventListener('pointerleave', () => section.classList.remove('is-lit'));
};

/** Showcase: pin the window and move through its slides as the page scrolls, on phones and laptops alike. */
const showcase = async () => {
  const root = document.querySelector('[data-showcase]');
  if (!root || reduced()) return;
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);
  const slides = [...root.querySelectorAll('[data-slide]')];
  if (slides.length < 2) return;
  root.classList.add('is-pinned');
  const num = root.querySelector('[data-showcase-num]');
  const bar = root.querySelector('[data-showcase-bar]');
  const copy = (s) => s.querySelector('.showcase__copy');
  const shot = (s) => s.querySelector('.showcase__window');

  gsap.set(slides.slice(1).map(copy), { autoAlpha: 0, y: 30 });
  gsap.set(slides.slice(1).map(shot), { clipPath: 'inset(100% 0% 0% 0% round 18px)' });

  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    scrollTrigger: {
      trigger: root,
      start: 'top top',
      end: `+=${slides.length * 85}%`,
      scrub: 0.5,
      pin: true,
      anticipatePin: 1,
      onUpdate: (self) => {
        // The project on show is the last one whose text has faded in.
        let i = 0;
        slides.forEach((s, k) => { if (Number(gsap.getProperty(copy(s), 'autoAlpha')) > 0.5) i = k; });
        num.textContent = String(i + 1).padStart(2, '0');
        bar.style.transform = `scaleX(${self.progress})`;
      },
    },
  });
  // The first window opens out of a small frame, the way a page loads.
  tl.fromTo(shot(slides[0]), { clipPath: 'inset(14% 18% 14% 18% round 18px)' }, { clipPath: 'inset(0% 0% 0% 0% round 18px)', duration: 0.6 });
  slides.slice(1).forEach((slide, k) => {
    const prev = slides[k];
    tl.to(copy(prev), { autoAlpha: 0, y: -30, duration: 0.35 }, '+=0.45')
      .to(shot(slide), { clipPath: 'inset(0% 0% 0% 0% round 18px)', duration: 0.7 }, '<')
      .fromTo(slide.querySelector('.showcase__shot img'), { scale: 1.15 }, { scale: 1, duration: 0.7 }, '<')
      .to(copy(slide), { autoAlpha: 1, y: 0, duration: 0.4 }, '<+=0.3');
  });
  tl.to({}, { duration: 0.4 });
};

/** Portal tiles: they lean towards the pointer; on touch screens they lean gently by themselves as they pass. */
const portalTilt = () => {
  const tiles = document.querySelectorAll('[data-tilt]');
  if (!tiles.length || reduced()) return;
  tiles.forEach((tile) => {
    if (finePointer()) {
      tile.addEventListener('pointermove', (e) => {
        const r = tile.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        tile.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`);
        tile.style.setProperty('--ry', `${(x * 9).toFixed(2)}deg`);
        tile.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`);
        tile.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`);
      });
      tile.addEventListener('pointerleave', () => {
        ['--rx', '--ry', '--mx', '--my'].forEach((v) => tile.style.removeProperty(v));
      });
    }
  });
  if (!finePointer()) {
    // Touch: tilt follows the tile's position on screen while scrolling.
    let frame = 0;
    const update = () => {
      frame = 0;
      tiles.forEach((tile) => {
        const r = tile.getBoundingClientRect();
        const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight));
        tile.style.setProperty('--rx', `${(p * 8).toFixed(2)}deg`);
        tile.style.setProperty('--my', `${(50 - p * 40).toFixed(1)}%`);
      });
    };
    addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(update); }, { passive: true });
    update();
  }
};

/** Particle text: sample the wordmark's pixels into dots with a spring back to their place. */
const particleText = () => {
  const word = document.querySelector('.site-footer__wordmark');
  if (!word || reduced() || !('IntersectionObserver' in window)) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'site-footer__dust';
  canvas.setAttribute('aria-hidden', 'true');
  word.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w = 0;
  let h = 0;
  let px; let py; let hx; let hy; let vx; let vy;
  let count = 0;
  let colour = '#fff';
  const mouse = { x: -1e4, y: -1e4 };
  let running = false;
  let visible = false;

  const build = () => {
    const rect = word.getBoundingClientRect();
    w = Math.round(rect.width);
    h = Math.round(rect.height);
    if (!w || !h) return;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const cs = getComputedStyle(word);
    colour = cs.color;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const o = off.getContext('2d', { willReadFrequently: true });
    if ('fontStretch' in o) o.fontStretch = 'expanded';
    o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    o.textAlign = 'center';
    o.textBaseline = 'alphabetic';
    o.fillStyle = '#000';
    const text = word.firstChild?.textContent?.trim().toUpperCase() || 'UMER RIZWAN';
    // Sit the sampled text where CSS puts the real glyphs: centred in the content box, on the same baseline.
    const fs = parseFloat(cs.fontSize);
    const pt = parseFloat(cs.paddingTop) || 0;
    const m = o.measureText(text);
    const asc = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent;
    const desc = m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent;
    const lh = parseFloat(cs.lineHeight) || fs * 0.78;
    const pl = parseFloat(cs.paddingLeft) || 0;
    const pr = parseFloat(cs.paddingRight) || 0;
    o.fillText(text, pl + (w - pl - pr) / 2, pt + (lh - (asc + desc)) / 2 + asc);

    const data = o.getImageData(0, 0, w, h).data;
    const gap = w < 600 ? 3 : 4;
    const pts = [];
    for (let y = 0; y < h; y += gap) {
      for (let x = 0; x < w; x += gap) if (data[(y * w + x) * 4 + 3] > 128) pts.push(x, y);
    }
    count = pts.length / 2;
    hx = new Float32Array(count); hy = new Float32Array(count);
    px = new Float32Array(count); py = new Float32Array(count);
    vx = new Float32Array(count); vy = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      hx[i] = pts[i * 2];
      hy[i] = pts[i * 2 + 1];
      // Start as a loose cloud, so the name assembles the first time it is seen.
      px[i] = Math.random() * w;
      py[i] = h + Math.random() * h * 0.8;
    }
    word.classList.add('is-dust');
  };

  const R = 90;
  const tick = () => {
    if (!running) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = colour;
    let energy = 0;
    for (let i = 0; i < count; i++) {
      const dx = px[i] - mouse.x;
      const dy = py[i] - mouse.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < R * R) {
        const d = Math.sqrt(d2) || 1;
        const f = (1 - d / R) * 6;
        vx[i] += (dx / d) * f;
        vy[i] += (dy / d) * f;
      }
      vx[i] = (vx[i] + (hx[i] - px[i]) * 0.045) * 0.86;
      vy[i] = (vy[i] + (hy[i] - py[i]) * 0.045) * 0.86;
      px[i] += vx[i];
      py[i] += vy[i];
      energy += Math.abs(vx[i]) + Math.abs(vy[i]);
      ctx.fillRect(px[i], py[i], 2, 2);
    }
    // Stop drawing once everything has settled and nothing is pushing it.
    if (energy / (count || 1) < 0.01 && mouse.x < -1e3) { running = false; return; }
    requestAnimationFrame(tick);
  };
  const wake = () => { if (!running && visible) { running = true; requestAnimationFrame(tick); } };

  word.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    wake();
  });
  word.addEventListener('pointerleave', () => { mouse.x = -1e4; mouse.y = -1e4; wake(); });

  let built = false;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !built) { built = true; document.fonts.ready.then(() => { build(); wake(); }); } else wake();
  }, { threshold: 0.2 }).observe(word);

  let resizeTimer = 0;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (built && Math.round(word.getBoundingClientRect().width) !== w) { build(); for (let i = 0; i < count; i++) { px[i] = hx[i]; py[i] = hy[i]; } wake(); } }, 200);
  });
  // The theme toggle changes the wordmark colour.
  new MutationObserver(() => { colour = getComputedStyle(word).color; wake(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
};

export const initEffects = () => {
  liquidGlass();
  flashlight();
  showcase();
  portalTilt();
  initPageFx();
  initReelFx();
  particleText();
};
