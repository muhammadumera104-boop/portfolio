// Light motion and behaviour shared by every page, without GSAP, so the blog, case-study and 404 pages stay small.
//  - initPageMotion: the page title rises in and blocks fade up as they enter (IntersectionObserver).
//  - initCaseIndex: the "On this page" index of a case study marks the section being read.
//  - initNavInk: the dark pill in the main navigation slides to the hovered or current link.
//  - initGallery: category filter and search on the projects page.
//  - initEvidence: the "where each tool was used" switcher on the skills page.
//  - initClock: local time in Karachi in the home hero.
// The rest state is always visible: elements are only hidden by a class this script adds, and shown again by it.

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initPageMotion() {
  const root = document.documentElement;
  if (root.classList.contains('motion-ready')) return; // the GSAP motion system already runs on this page
  root.classList.add('motion-ready');
  if (reduce() || !('IntersectionObserver' in window)) return;

  // Titles: lines rise out of their masks.
  document.querySelectorAll('[data-hero-line], [data-hero-fade]').forEach((el, i) => {
    el.classList.add('rise');
    el.style.setProperty('--d', `${Math.min(i, 8) * 70}ms`);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));
  });

  const blocks = [...document.querySelectorAll('[data-reveal], .cs-block, .post-card, .rel-card, .video-card')];
  blocks.forEach((el) => el.classList.add('reveal'));
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }),
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );
  blocks.forEach((el) => io.observe(el));
  // Safety net: nothing stays hidden for long, whatever happens.
  setTimeout(() => blocks.forEach((el) => el.classList.add('is-in')), 4000);
}

export function initCaseIndex() {
  const links = [...document.querySelectorAll('[data-toc-link]')];
  if (!links.length || !('IntersectionObserver' in window)) return;
  const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) => a.removeAttribute('aria-current'));
        byId.get(entry.target.id)?.setAttribute('aria-current', 'true');
      }),
    { rootMargin: '-30% 0px -60% 0px' },
  );
  byId.forEach((_a, id) => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });
}

export function initNavInk() {
  const pill = document.querySelector('[data-nav-pill]');
  const ink = pill?.querySelector('[data-nav-ink]');
  if (!pill || !ink) return;
  const links = [...pill.querySelectorAll('.site-nav__link')];
  const current = () => links.find((a) => a.getAttribute('aria-current') === 'page');
  const move = (link) => {
    if (!link) {
      ink.style.opacity = '0';
      return;
    }
    const box = pill.getBoundingClientRect();
    const r = link.getBoundingClientRect();
    ink.style.opacity = '1';
    ink.style.width = `${r.width}px`;
    ink.style.transform = `translateX(${r.left - box.left}px)`;
    links.forEach((a) => a.classList.toggle('is-inked', a === link));
  };
  const rest = () => move(current());
  links.forEach((a) => {
    a.addEventListener('pointerenter', () => move(a));
    a.addEventListener('focus', () => move(a));
  });
  pill.addEventListener('pointerleave', rest);
  pill.addEventListener('focusout', (e) => {
    if (!pill.contains(e.relatedTarget)) rest();
  });
  addEventListener('resize', rest, { passive: true });
  document.fonts?.ready.then(rest);
  ink.classList.add('no-anim');
  rest();
  requestAnimationFrame(() => ink.classList.remove('no-anim'));
}

export function initGallery() {
  const host = document.querySelector('[data-gallery]');
  if (!host) return;
  const search = host.querySelector('[data-work-search]');
  const empty = host.querySelector('[data-work-empty]');
  const count = document.querySelector('[data-work-count]');
  const state = { category: '', q: '' };
  const params = new URLSearchParams(location.search);
  state.category = params.get('category') || '';
  state.q = params.get('q') || '';
  if (search) search.value = state.q;

  const apply = () => {
    const cards = [...host.querySelectorAll('.work-card')];
    const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    cards.forEach((card) => {
      const okCat = !state.category || card.dataset.category === state.category;
      const okQ = words.every((w) => (card.dataset.search || '').includes(w));
      card.hidden = !(okCat && okQ);
      if (!card.hidden) shown += 1;
    });
    host.querySelectorAll('[data-filter]').forEach((b) => {
      const on = b.dataset.filter === state.category;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (empty) empty.hidden = shown > 0;
    if (count) count.textContent = String(shown);
    const next = new URLSearchParams();
    if (state.category) next.set('category', state.category);
    if (state.q) next.set('q', state.q);
    const query = next.toString();
    history.replaceState(null, '', `${location.pathname}${query ? `?${query}` : ''}`);
  };

  host.addEventListener('click', (event) => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    state.category = button.dataset.filter;
    apply();
  });
  let timer;
  search?.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.q = search.value.trim();
      apply();
    }, 150);
  });
  // Cards may be swapped for the live list (scripts/hydrate.js); re-apply the filter when that happens.
  host.addEventListener('gallery:update', apply);
  apply();
}

export function initEvidence() {
  const host = document.querySelector('[data-evidence]');
  if (!host) return;
  host.addEventListener('click', (event) => {
    const button = event.target.closest('[data-tech]');
    if (!button) return;
    host.querySelectorAll('[data-tech]').forEach((b) => {
      const on = b === button;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    host.querySelectorAll('[data-tech-set]').forEach((set) => (set.hidden = set.dataset.techSet !== button.dataset.tech));
  });
}

export function initClock() {
  const el = document.querySelector('[data-clock]');
  if (!el) return;
  const format = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' });
  const tick = () => {
    el.textContent = format.format(new Date());
    el.setAttribute('datetime', new Date().toISOString());
  };
  tick();
  setInterval(tick, 30_000);
}
