// Motion for the Projects and Blog pages. Each page has its own set, so they do not feel the same:
// Projects: a name marquee that leans with the scroll, numbers that count up, pictures that open like a shutter,
// cards that tilt and a cursor label. Blog: a title that decodes itself, rows that slide in from alternate sides
// with their pictures coming into focus, and video cards that pop in one after another.
// Nothing runs with reduced motion, and the hidden starting states only apply once `fx-on` is set here.

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Adds `is-in` to each element as it scrolls into view; new elements in `root` are picked up too. */
const revealIn = (root, selector, { threshold = 0.18, setup } = {}) => {
  if (!root) return;
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }),
    { threshold, rootMargin: '0px 0px -6% 0px' },
  );
  const scan = () =>
    root.querySelectorAll(`${selector}:not([data-fx])`).forEach((el, i) => {
      el.dataset.fx = '';
      setup?.(el, i);
      io.observe(el);
    });
  scan();
  new MutationObserver(scan).observe(root, { childList: true, subtree: true });
};

/** The marquee moves on its own and speeds up, and leans, while the page scrolls. */
const marquee = () => {
  const box = document.querySelector('[data-marquee]');
  const track = box?.firstElementChild;
  if (!track) return;
  let x = 0;
  let last = scrollY;
  let boost = 0;
  const tick = () => {
    const v = scrollY - last;
    last = scrollY;
    boost += (Math.max(-40, Math.min(40, v)) - boost) * 0.12;
    x -= 0.6 + Math.abs(boost) * 0.35;
    const half = track.scrollWidth / 2;
    if (half && -x >= half) x += half;
    track.style.transform = `translate3d(${x}px,0,0) skewX(${(-boost * 0.5).toFixed(2)}deg)`;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

/** Numbers count up from zero the first time they are seen. */
const countUp = () => {
  const els = document.querySelectorAll('[data-count]');
  if (!els.length) return;
  const io = new IntersectionObserver((entries) =>
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const end = Number(e.target.dataset.count) || 0;
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 1400);
        e.target.textContent = String(Math.round(end * (1 - (1 - k) ** 4))).padStart(2, '0');
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }),
  );
  els.forEach((el) => {
    el.textContent = '00';
    io.observe(el);
  });
};

/** Project cards: the picture opens like a shutter, then the card tilts under the pointer, with a label. */
const projectCards = () => {
  const grid = document.querySelector('[data-project-grid]');
  if (!grid) return;
  revealIn(grid, '.work-card', { setup: (el, i) => el.style.setProperty('--d', `${(i % 3) * 0.09}s`) });
  if (!finePointer()) return;
  const tag = document.createElement('span');
  tag.className = 'cursor-tag';
  tag.setAttribute('aria-hidden', 'true');
  tag.textContent = 'Open';
  document.body.append(tag);
  grid.addEventListener('pointermove', (e) => {
    const media = e.target.closest('.work-card__media');
    tag.classList.toggle('is-on', Boolean(media));
    tag.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    const card = e.target.closest('.work-card');
    if (!media || !card) return;
    const r = media.getBoundingClientRect();
    media.style.setProperty('--rx', `${(((e.clientY - r.top) / r.height - 0.5) * -6).toFixed(2)}deg`);
    media.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 8).toFixed(2)}deg`);
  });
  grid.addEventListener('pointerout', (e) => {
    const media = e.target.closest('.work-card__media');
    if (media && !media.contains(e.relatedTarget)) {
      media.style.removeProperty('--rx');
      media.style.removeProperty('--ry');
      tag.classList.remove('is-on');
    }
  });
};

/** A heading whose letters start as random symbols and settle into the real words, left to right. */
const decode = () => {
  const el = document.querySelector('[data-decode]');
  if (!el) return;
  const glyphs = '01<>/{}[]#*+=_';
  const nodes = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) nodes.push({ node: walk.currentNode, text: walk.currentNode.textContent });
  const total = nodes.reduce((n, t) => n + t.text.length, 0);
  el.setAttribute('aria-label', el.textContent);
  const t0 = performance.now();
  const frame = (t) => {
    const done = Math.floor(((t - t0) / 1300) * total);
    let i = 0;
    nodes.forEach((n) => {
      n.node.textContent = [...n.text]
        .map((c) => {
          const k = i++;
          if (c === ' ' || k < done) return c;
          return glyphs[(k * 7 + Math.floor(t / 60)) % glyphs.length];
        })
        .join('');
    });
    if (done < total) requestAnimationFrame(frame);
    else nodes.forEach((n) => (n.node.textContent = n.text));
  };
  requestAnimationFrame(frame);
};

/** Blog rows slide in from alternate sides; video cards pop in one after another. */
const blogRows = () => {
  revealIn(document.querySelector('.blog-list'), '.post-card', { setup: (el, i) => el.classList.add(i % 2 ? 'from-right' : 'from-left') });
  const videos = document.querySelector('[data-all-videos]');
  revealIn(videos, '.video-card', { threshold: 0.25, setup: (el, i) => el.style.setProperty('--d', `${(i % 4) * 0.08}s`) });
};

export function initPageFx() {
  if (reduced()) return;
  const onProjects = document.querySelector('[data-project-grid]');
  const onBlog = document.querySelector('.blog-list');
  if (!onProjects && !onBlog) return;
  document.documentElement.classList.add('fx-on');
  if (onProjects) {
    marquee();
    countUp();
    projectCards();
  }
  if (onBlog) {
    decode();
    blogRows();
  }
}
