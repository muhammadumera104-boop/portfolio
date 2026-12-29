// On phones the home page is long, so each section after the hero folds to its heading plus one button: "Open the
// 4 projects", "Open the latest 3 posts" and so on. A tap opens it in place. Wider screens, and visitors without
// JavaScript, see every section open as before.

const FOLDS = [
  { section: '.work', body: '.showcase', noun: (n) => `the ${n} projects`, count: '.showcase__slide', hint: 'Case studies, live sites and source code' },
  { section: '.skills-peek', body: '.levels', noun: () => 'my skills', count: '.levels__list li', hint: 'Practiced, learning now and exploring', unit: 'skills' },
  { section: '.path-peek', body: '.path-rail', noun: (n) => `the ${n} steps`, count: '.path-rail__step', hint: 'From the first line of C to the web' },
  { section: '.edu-peek', body: '.edu-list', noun: () => 'my education', count: '.edu-list__row', hint: 'School, college and university', unit: 'places' },
  { section: '.latest', body: '.post-grid', noun: (n) => `the latest ${n} posts`, count: '.post-card', hint: 'Notes with screenshots and video guides' },
  { section: '.online', body: '.repo-grid', noun: (n) => `${n} repositories`, count: '.repo-grid > li', hint: 'Code on GitHub' },
];

const icon = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

export function initFold() {
  if (!document.querySelector('.hero')) return; // only the home page
  const phone = matchMedia('(max-width: 760px)');

  FOLDS.forEach((f, k) => {
    const section = document.querySelector(f.section);
    const body = section?.querySelector(f.body);
    if (!body) return;
    const n = section.querySelectorAll(f.count).length;
    const id = body.id || `fold-${k}`;
    body.id = id;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fold';
    button.setAttribute('aria-controls', id);
    button.setAttribute('aria-expanded', 'false');
    button.innerHTML = `
      <span class="fold__count">${String(n).padStart(2, '0')}<small>${f.unit || ''}</small></span>
      <span class="fold__text"><span class="fold__label">Open ${f.noun(n)}</span><span class="fold__hint">${f.hint}</span></span>
      <span class="fold__icon">${icon}</span>`;
    const wrap = document.createElement('div');
    wrap.className = 'fold-body';
    body.before(wrap);
    wrap.append(body);
    wrap.before(button);

    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      button.querySelector('.fold__label').textContent = open ? `Close ${f.noun(n)}` : `Open ${f.noun(n)}`;
      wrap.classList.toggle('is-open', open);
      // Scroll positions below have moved: let the scroll animations measure again once it has opened.
      setTimeout(() => dispatchEvent(new Event('resize')), 520);
    });
  });

  const apply = () => document.documentElement.classList.toggle('has-folds', phone.matches);
  apply();
  phone.addEventListener('change', apply);
}
