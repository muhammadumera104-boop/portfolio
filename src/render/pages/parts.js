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
    imageUrl: p.screenshots?.[0]?.url || '',
    imageAlt: p.screenshots?.[0]?.alt || '',
    liveUrl: p.demo || '',
    githubUrl: p.repo || '',
    displayOrder: Number(p.number),
  }));

/** Every project the site ships with, in display order: the case studies first, then the web work. */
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
