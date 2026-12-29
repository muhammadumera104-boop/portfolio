// Building blocks shared by the page renderers: page heads, the mega display type, project cards and the closing CTA.
// Everything is a plain string so the build can prerender it (no DOM, no CSS imports).
import { profile, links, projects as caseStudies, webProjects, cv } from '../../data/content.js';
import { esc, list, arrow, external } from '../util.js';
import { projectPath, rootPath } from '../../shared/seo.js';
import { repoUrl } from '../../shared/utils.js';

/** A heading whose words rise out of a mask, one line per entry of `lines`. Words may contain <em>. */
export const maskLines = (lines, { hero = false } = {}) =>
  list(lines, (line) => `<span class="line"><span class="line__inner"${hero ? ' data-hero-line' : ''}>${line}</span></span>`);

/** The eyebrow used above every section: an index in brackets and a label. */
export const eyebrow = (index, text) => `<p class="eyebrow"><span class="eyebrow__index">(${esc(index)})</span> ${esc(text)}</p>`;

/** A section head: eyebrow, a big title (lines rise in on scroll) and an optional lead. */
export const sectionHead = ({ index, label, id, lines, lead = '', tag = 'h2', aside = '' }) => `
  <header class="s-head">
    <div class="s-head__top">${eyebrow(index, label)}${aside}</div>
    <${tag} class="s-head__title" id="${id}" data-lines>${maskLines(lines)}</${tag}>
    ${lead ? `<p class="s-head__lead" data-reveal>${lead}</p>` : ''}
  </header>`;

/** The head of an inner page: breadcrumb, eyebrow, a display title and a lead, with an optional figure on the right. */
export const pageHero = ({ index, label, lines, lead, id = 'page-title', figure = '', meta = '' }) => `
<section class="p-hero${figure ? ' p-hero--figure' : ''}" aria-labelledby="${id}">
  <div class="container p-hero__grid">
    <div class="p-hero__copy">
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">${esc(label)}</span></nav>
      ${eyebrow(index, label)}
      <h1 class="p-hero__title" id="${id}" data-lines>${maskLines(lines, { hero: true })}</h1>
      ${lead ? `<p class="p-hero__lead" data-hero-fade>${lead}</p>` : ''}
      ${meta}
    </div>
    ${figure}
  </div>
</section>`;

/** Black-and-white portrait, used in the home hero and on the About page. */
export const portrait = ({ cls = '', eager = false, caption = '' } = {}) =>
  profile.portrait
    ? `<figure class="portrait ${cls}">
    <picture>
      <source srcset="${esc(rootPath(profile.portrait.replace(/\.(jpe?g|png)$/i, '.webp')))}" type="image/webp">
      <img src="${esc(rootPath(profile.portrait))}" alt="${esc(profile.portraitAlt)}" width="600" height="720" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
    </picture>
    ${caption ? `<figcaption class="portrait__plate">${caption}</figcaption>` : ''}
  </figure>`
    : '';

// ── Projects ────────────────────────────────────────────────────────────────────────────────────────────────────

/** The three case studies as project records (same shape as the web projects). */
export const caseStudyRecords = () =>
  caseStudies.map((p) => ({
    slug: p.id,
    title: p.title,
    category: 'Systems & algorithms',
    kind: p.kind,
    status: p.status,
    summary: p.summary,
    techStack: p.tech,
    imageUrl: p.cover || p.screenshots?.[0]?.url || '',
    imageAlt: p.screenshots?.[0]?.alt || '',
    liveUrl: p.demo || '',
    githubUrl: p.repo || '',
    displayOrder: Number(p.number),
  }));

/** Every project the site ships with, in display order: the case studies first, then the web work. */
/**
 * Older or unfinished work that keeps its own page (old links and posts point there) but is not listed with the
 * finished projects.
 */
export const UNLISTED = new Set(['calculator', 'gu-tech-attendance', 'taskflow', 'mindbridge', 'edutrack', 'allocator', 'clothing-shop-erp']);

/** Finished projects only, in the order they are shown. */
export const listedProjects = (items = allBuiltInProjects()) => {
  const studies = new Set(caseStudies.map((c) => c.id));
  // The live builds first, then the study projects; the sort keeps each group's own order.
  return items.filter((p) => !UNLISTED.has(p.slug)).sort((a, b) => Number(studies.has(a.slug)) - Number(studies.has(b.slug)));
};

export const allBuiltInProjects = () => [...caseStudyRecords(), ...[...webProjects].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))];

const isLocal = (href) => href && !/^https?:\/\//i.test(href);

/**
 * One card in the project gallery. The whole picture links to the case study; the live demo and the source are
 * separate links. `index` is the number printed on the card.
 */
export const projectCard = (p, index = 0, { reveal = true, level = 'h3' } = {}) => {
  const shot = p.imageUrl || p.screenshots?.[0]?.url || '';
  const img = shot ? rootPath(shot) : '';
  const live = p.liveUrl ? (isLocal(p.liveUrl) ? rootPath(p.liveUrl) : p.liveUrl) : '';
  const repo = repoUrl(p.githubUrl);
  const words = [p.title, p.kind, p.category, p.summary, ...(p.techStack || [])].join(' ').toLowerCase();
  return `
<article class="work-card"${reveal ? ' data-reveal' : ''} data-category="${esc(p.category || '')}" data-search="${esc(words)}">
  <a class="work-card__media" href="${esc(projectPath(p.slug))}" tabindex="-1" aria-hidden="true">
    ${img ? `<img src="${esc(img)}" alt="" width="960" height="600" loading="lazy" decoding="async">` : `<span class="work-card__blank">${esc((p.title || '').slice(0, 2))}</span>`}
    <span class="work-card__go">${arrow('ne')}</span>
  </a>
  <div class="work-card__body">
    <p class="work-card__meta label"><span>${String(index).padStart(2, '0')}</span><span>${esc(p.category || '')}</span><span>${esc(p.status || '')}</span></p>
    <${level} class="work-card__title"><a href="${esc(projectPath(p.slug))}">${esc(p.title)}</a></${level}>
    <p class="work-card__kind">${esc(p.kind || '')}</p>
    <p class="work-card__summary">${esc(p.summary || '')}</p>
    <ul class="chips" aria-label="Technologies">${list((p.techStack || []).slice(0, 6), (t) => `<li class="chip">${esc(t)}</li>`)}</ul>
    <p class="work-card__links">
      <a class="link-arrow" href="${esc(projectPath(p.slug))}">Case study ${arrow('right')}</a>
      ${live ? external(live, `${isLocal(p.liveUrl) ? 'Demo' : 'Live'} ${arrow('ne')}`, 'link-arrow') : ''}
      ${repo ? external(repo, `GitHub ${arrow('ne')}`, 'link-arrow') : ''}
    </p>
  </div>
</article>`;
};

/** The gallery grid (filled at build time with the live list from Firestore, see build/seo-plugin.js). */
export const projectGrid = (items, { reveal = true } = {}) => list(items, (p, i) => projectCard(p, i + 1, { reveal }));

// ── Closing CTA ─────────────────────────────────────────────────────────────────────────────────────────────────

export const ctaBand = ({ lines = ['Let’s build', '<em>something</em> real.'], text = 'Internship, collaboration or a good question about one of the projects: email is the fastest way to reach me.' } = {}) => `
<section class="cta-band inverse" aria-labelledby="cta-title">
  <div class="container cta-band__grid">
    ${eyebrow('Next', 'Get in touch')}
    <h2 class="cta-band__title" id="cta-title" data-lines>${maskLines(lines)}</h2>
    <div class="cta-band__foot">
      <p class="cta-band__text">${esc(text)}</p>
      <a class="cta-band__email" href="mailto:${esc(profile.email)}">${esc(profile.email)}</a>
      <div class="cta-band__actions">
        <a class="btn btn--paper" href="/contact/">Write a message <span class="btn__disc">${arrow('ne')}</span></a>
        <a class="btn btn--ghost" href="${cv.path}" download="${cv.file}">Download CV ${arrow('down')}</a>
        ${list(links, (l) => external(l.href, `${esc(l.label)} ${arrow('ne')}`, 'link-arrow'))}
      </div>
    </div>
  </div>
</section>`;

// ── Showcase ────────────────────────────────────────────────────────────────────────────────────────────────────

const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/** The four projects shown first, in the order a visitor should meet them. */
const FEATURED = ['erp-multi-tenant', 'gu-tech-lms', 'souqly', 'siteforge'];

/** Featured projects as showcase slides. */
export const featuredProjectSlides = () =>
  FEATURED.map((slug) => allBuiltInProjects().find((p) => p.slug === slug))
    .filter(Boolean)
    .map((p) => {
      const repo = repoUrl(p.githubUrl);
      const live = p.liveUrl && /^https?:/i.test(p.liveUrl) ? p.liveUrl : '';
      return {
        key: p.slug,
        title: p.title,
        meta: p.kind || p.category || '',
        summary: p.summary,
        tech: p.techStack || [],
        href: projectPath(p.slug),
        image: rootPath(p.imageUrl || ''),
        host: hostOf(live) || (repo ? 'github.com' : 'localhost'),
        primary: 'Read the case study',
        extra: [live && { href: live, label: 'Live site' }, repo && { href: repo, label: 'Source' }].filter(Boolean),
      };
    });

/**
 * A browser window pinned to the screen while its slides change as you scroll (scripts/effects.js), on phones and
 * laptops alike. Without JavaScript, or with reduced motion, the slides are simply listed.
 */
export const showcaseHtml = (slides, { label = 'Featured' } = {}) => {
  const total = String(slides.length).padStart(2, '0');
  return `
<div class="showcase" data-showcase aria-label="${esc(label)}">
  <div class="showcase__stage container">
    <ol class="showcase__list">
      ${list(slides, (p, i) => `
      <li class="showcase__slide" data-slide>
        <article class="showcase__copy" aria-labelledby="show-${esc(p.key)}">
          <p class="label showcase__meta"><span>${String(i + 1).padStart(2, '0')} / ${total}</span><span>${esc(p.meta)}</span></p>
          <h3 class="showcase__title" id="show-${esc(p.key)}">${esc(p.title)}</h3>
          <p class="showcase__summary">${esc(p.summary)}</p>
          ${p.tech?.length ? `<ul class="chips" aria-label="Technologies">${list(p.tech.slice(0, 5), (t) => `<li class="chip">${esc(t)}</li>`)}</ul>` : ''}
          <p class="showcase__links">
            <a class="btn btn--ink btn--sm" href="${esc(p.href)}">${esc(p.primary)} <span class="btn__disc">${arrow('right')}</span></a>
            ${list(p.extra || [], (l) => external(l.href, `${esc(l.label)} ${arrow('ne')}`, 'link-arrow'))}
          </p>
        </article>
        <a class="showcase__window" href="${esc(p.href)}" tabindex="-1" aria-hidden="true">
          <span class="showcase__bar"><i></i><i></i><i></i><span>${esc(p.host)}</span></span>
          <span class="showcase__shot">${p.image ? `<img src="${esc(p.image)}" alt="" width="960" height="600" loading="lazy" decoding="async">` : ''}</span>
        </a>
      </li>`)}
    </ol>
    <p class="showcase__rail" aria-hidden="true"><span data-showcase-num>01</span> / ${total} <span class="showcase__progress"><i data-showcase-bar></i></span></p>
  </div>
</div>`;
};

// ── Portal tiles (home) ─────────────────────────────────────────────────────────────────────────────────────────

/** Three columns of pictures that drift in opposite directions inside a tile. Pictures repeat to fill the loop. */
const drift = (images) => {
  const cols = [0, 1, 2].map((c) => images.filter((_, i) => i % 3 === c));
  return `<span class="portal-tile__drift" aria-hidden="true">${list(cols, (col, c) => {
    const pics = col.length ? col : images;
    const run = list([...pics, ...pics], (src) => `<img src="${esc(src)}" alt="" width="480" height="300" loading="lazy" decoding="async">`);
    return `<span class="portal-tile__col portal-tile__col--${c}">${run}</span>`;
  })}</span>`;
};

/** The home page's way into the work and the writing: one tile each, alive with their own pictures. */
export const portalTiles = ({ posts = [] } = {}) => {
  const all = listedProjects();
  const projectImages = [...new Set(all.map((p) => p.imageUrl).filter(Boolean))].map(rootPath);
  const postImages = [...new Set(posts.map((p) => p.coverImage).filter(Boolean))].map(rootPath);
  const videos = posts.reduce((n, p) => n + (p.videos?.length || 0), 0);
  const tile = ({ href, index, word, count, unit, line, images, id }) => `
  <a class="portal-tile" href="${href}" data-tilt aria-labelledby="${id}">
    ${drift(images)}
    <span class="portal-tile__grid" aria-hidden="true"></span>
    <span class="portal-tile__scan" aria-hidden="true"></span>
    <span class="portal-tile__top label"><span>(${index})</span><span class="portal-tile__live"><i></i>Live index</span></span>
    <span class="portal-tile__count" aria-hidden="true">${String(count).padStart(2, '0')}<small>${unit}</small></span>
    <span class="portal-tile__word" id="${id}">${word}</span>
    <span class="portal-tile__foot"><span class="portal-tile__line">${line}</span><span class="portal-tile__go">${arrow('ne')}</span></span>
  </a>`;
  return `
<section class="section portals" id="projects" aria-labelledby="portals-title">
  <div class="container">
    <h2 class="sr-only" id="portals-title">Projects and blog</h2>
    <div class="portals__grid">
      ${tile({ href: '/projects/', index: '01', word: 'Projects', count: all.length, unit: 'projects', line: 'Case studies, live sites and source code', images: projectImages, id: 'portal-projects' })}
      ${tile({ href: '/blog/', index: '02', word: 'Blog', count: posts.length, unit: `posts · ${videos} videos`, line: 'Notes with real screenshots and video guides', images: postImages, id: 'portal-blog' })}
    </div>
  </div>
</section>`;
};
