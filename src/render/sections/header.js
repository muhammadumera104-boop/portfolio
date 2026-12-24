import { nav, links, profile } from '../../data/content.js';
import { esc, list, arrow, external } from '../util.js';

// `current` is the path of the page being shown ('/about/', '/projects/' ...). A case study passes '/projects/' and
// a post '/blog/', so the section it belongs to stays marked in the navigation.
export const header = (current = '') => {
  const cur = (h) => (h === current ? ' aria-current="page"' : '');
  return `
<a class="skip-link" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"><span class="progress__bar" data-progress></span></div>
<header class="site-header" data-header>
  <div class="site-header__inner">
    <a class="logo" href="/" aria-label="${esc(profile.name)} — home"><span class="logo__mark" aria-hidden="true">MU</span><span class="logo__text">Umer Rizwan</span></a>
    <nav class="site-nav" aria-label="Main">
      <ul class="site-nav__list" data-nav-pill>${list(nav, (item) => `<li><a class="site-nav__link" href="${esc(item.href)}"${cur(item.href)} data-nav-link>${esc(item.label)}</a></li>`)}<li class="site-nav__ink" aria-hidden="true" data-nav-ink></li></ul>
    </nav>
    <div class="site-header__actions">
      <button class="icon-btn palette-open" type="button" data-palette-open aria-label="Search the site" aria-keyshortcuts="Control+K Meta+K">
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m13.2 13.2 4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        <kbd class="palette-open__hint" data-palette-hint aria-hidden="true">Ctrl K</kbd>
      </button>
      <button class="icon-btn lang-toggle" type="button" data-lang-toggle aria-label="Switch to Urdu (اردو)"><span data-lang-text lang="ur">اردو</span></button>
      <button class="icon-btn theme-toggle" type="button" data-theme-toggle aria-label="Switch to dark theme">
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 3.5a6.5 6.5 0 0 1 0 13z" fill="currentColor"/></svg>
      </button>
      <a class="btn btn--ink btn--sm site-header__cta" href="/contact/">Let’s talk <span class="btn__disc">${arrow('ne')}</span></a>
      <button class="icon-btn menu-toggle" type="button" data-menu-toggle aria-expanded="false" aria-controls="mobile-menu" aria-label="Open menu">
        <span class="menu-toggle__bars" aria-hidden="true"><span></span><span></span></span>
      </button>
    </div>
  </div>
</header>
<div class="mobile-menu" id="mobile-menu" data-menu hidden>
  <nav aria-label="Mobile">
    <ol class="mobile-menu__list">
      <li style="--i:0"><a href="/"${cur('/')}><span class="label">00</span>Home</a></li>
      ${list(nav, (item, i) => `<li style="--i:${i + 1}"><a href="${esc(item.href)}"${cur(item.href)}><span class="label">${String(i + 1).padStart(2, '0')}</span>${esc(item.label)}</a></li>`)}
    </ol>
  </nav>
  <div class="mobile-menu__foot">
    <a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a>
    <div class="mobile-menu__social">${list(links, (l) => external(l.href, `${esc(l.label)} ${arrow('ne')}`))}</div>
  </div>
</div>`;
};
