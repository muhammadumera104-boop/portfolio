// Markup for a project's own page (/projects/<slug>/): a case study. Used at build time (prerendered, crawlable HTML) and
// in the browser for projects added after the last deploy. Sections without content are left out, so a project never
// shows an empty heading or placeholder text, and nothing is invented: every block comes from the project's own data.
import { esc, list, arrow, external } from './util.js';
import { videoGuidesHtml } from './blog.js';
import { figures } from './visuals.js';
import { optimizeImage } from '../shared/cloudinary.js';
import { normalizeVideos } from '../shared/media.js';
import { projectPath, rootPath } from '../shared/seo.js';
import { repoUrl } from '../shared/utils.js';

const SHOT_WIDTHS = { thumb: 960, full: 1600 };

const isLocalDemo = (href) => href && !/^https?:\/\//i.test(href);
const demoHref = (href) => (isLocalDemo(href) ? rootPath(href) : href);

// Notes printed under the interactive sketches so nobody mistakes them for the original program.
const SKETCH_NOTES = {
  pathfinder: 'Interactive sketch of the idea, written in JavaScript for this page. The original project is a Python terminal tool.',
  heap: 'Interactive sketch of a free-list allocator, written in JavaScript for this page. The original study is in C.',
  edutrack: 'Illustration of the program’s class structure and console menu — not a screenshot.',
};

/** One numbered block of the case study. `title` doubles as the entry in the side index. */
const block = (id, n, title, body, extra = '') =>
  body
    ? `<section class="cs-block${extra}" id="${id}" aria-labelledby="${id}-h"><p class="cs-block__num label">${n}</p><h2 id="${id}-h" class="cs-block__title">${title}</h2><div class="cs-block__body">${body}</div></section>`
    : '';

const paragraphs = (text) => `<p>${esc(text).replace(/\n{2,}/g, '</p><p>')}</p>`;
const bullets = (items) => `<ul class="cs-list">${list(items, (d) => `<li>${esc(d)}</li>`)}</ul>`;

const screenshotsHtml = (shots) =>
  shots?.length
    ? `<ul class="shots">${list(shots, (s) => {
        const src = rootPath(s.url);
        return `<li><figure class="shots__item"><a href="${esc(optimizeImage(src, { width: SHOT_WIDTHS.full }))}" target="_blank" rel="noopener noreferrer"><img src="${esc(optimizeImage(src, { width: SHOT_WIDTHS.thumb }))}" alt="${esc(s.alt)}" width="960" height="600" loading="lazy" decoding="async"><span class="sr-only"> (open the full-size image in a new tab)</span></a><figcaption>${esc(s.alt)}</figcaption></figure></li>`;
      })}</ul>`
    : '';

// "Challenges and lessons": the problems I hit with how I solved them, then a short list of what I learned.
const challengesHtml = (p) => {
  const challenges = p.challenges?.length
    ? `<dl class="challenges">${list(p.challenges, (c, i) => `<div class="challenges__item"><dt><span class="label">Problem ${String(i + 1).padStart(2, '0')}</span>${esc(c.challenge)}</dt><dd><span class="label">Solution</span>${esc(c.solution)}</dd></div>`)}</dl>`
    : '';
  const lessons = p.lessons?.length ? `<h3 class="cs-h3">What I learned</h3>${bullets(p.lessons)}` : '';
  return challenges + lessons;
};

const relatedCard = (o) => {
  const img = o.imageUrl || o.screenshots?.[0]?.url || '';
  return `<li><a class="rel-card" href="${esc(projectPath(o.slug))}">${img ? `<span class="rel-card__media"><img src="${esc(rootPath(img))}" alt="" width="640" height="400" loading="lazy" decoding="async"></span>` : ''}<span class="label">${esc(o.kind || o.category || '')}</span><span class="rel-card__title">${esc(o.title)} ${arrow('right')}</span></a></li>`;
};

/** @param {object} p a project (static data or a Firestore document); @param {object[]} others projects to link to */
export function projectPageHtml(p, { others = [] } = {}) {
  const live = p.liveUrl ? demoHref(p.liveUrl) : '';
  const repo = repoUrl(p.githubUrl);
  const heroSrc = p.imageUrl || '';
  const sketch = p.visual && figures[p.visual] ? `<figure class="cs-sketch"><div class="cs-sketch__stage">${figures[p.visual]()}</div><figcaption class="label">${esc(SKETCH_NOTES[p.visual] || '')}</figcaption></figure>` : '';
  const demo = p.demoVideo ? videoGuidesHtml([{ url: p.demoVideo, title: `${p.title} — demo video` }], { title: 'Demo video', lead: 'A walkthrough of the project. It opens in a new tab, or plays here when you click the thumbnail.' }) : '';
  const hasVideo = normalizeVideos([{ url: p.demoVideo }]).length > 0;

  let n = 0;
  const next = () => String(++n).padStart(2, '0');
  const blocks = [
    ['cs-overview', 'Overview', p.summary ? `<p class="cs-lede">${esc(p.summary)}</p>` : ''],
    ['cs-problem', 'The problem', p.problem ? `<p>${esc(p.problem)}</p>` : ''],
    ['cs-contribution', 'My contribution', p.contribution ? `<p>${esc(p.contribution)}</p>` : ''],
    ['cs-features', 'Key features', p.features?.length ? bullets(p.features) : ''],
    ['cs-architecture', 'How it is built', p.details?.length ? bullets(p.details) : ''],
    ['cs-sketch', 'Try the idea', sketch],
    ['cs-shots', 'Screenshots', screenshotsHtml(p.screenshots)],
    ['cs-process', 'Development process', p.process ? paragraphs(p.process) : ''],
    ['cs-challenges', 'Challenges and lessons', challengesHtml(p)],
    ['cs-testing', 'Testing', p.testing ? `<p>${esc(p.testing)}</p>` : ''],
    ['cs-outcome', 'Outcome', p.outcome ? `<p>${esc(p.outcome)}</p>` : ''],
    ['cs-tech', 'Technologies', p.techStack?.length ? `<ul class="chips" aria-label="Technologies">${list(p.techStack, (t) => `<li class="chip">${esc(t)}</li>`)}</ul>` : ''],
  ]
    .filter(([, , body]) => body)
    .map(([id, title, body]) => ({ id, title, html: block(id, next(), title, body, id === 'cs-sketch' ? ' cs-block--wide' : '') }));

  return `
<article class="case" aria-labelledby="project-title" data-case>
  <header class="case__hero">
    <div class="container">
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/projects/">Projects</a><span aria-hidden="true">/</span><span aria-current="page">${esc(p.title)}</span></nav>
      <p class="eyebrow"><span class="eyebrow__index">(Case study)</span> ${esc(p.category || p.kind || '')}</p>
      <h1 id="project-title" class="case__title" data-lines><span class="line"><span class="line__inner" data-hero-line>${esc(p.title)}</span></span></h1>
      <dl class="case__meta" data-hero-fade>
        ${p.kind ? `<div><dt class="label">Stack</dt><dd>${esc(p.kind)}</dd></div>` : ''}
        ${p.status ? `<div><dt class="label">Status</dt><dd>${esc(p.status)}</dd></div>` : ''}
        ${p.testing ? `<div><dt class="label">Tested</dt><dd>Yes — see Testing</dd></div>` : ''}
      </dl>
      <p class="case__links" data-hero-fade>
        ${live ? external(live, `${isLocalDemo(p.liveUrl) ? 'Open the demo' : 'Visit the live site'} <span class="btn__disc">${arrow('ne')}</span>`, 'btn btn--ink') : ''}
        ${repo ? external(repo, `View source on GitHub ${arrow('ne')}`, 'btn btn--line') : ''}
        ${!live ? '<span class="case__na label">Live demo not published</span>' : ''}
      </p>
    </div>
    ${heroSrc ? `<figure class="case__cover container"><img src="${esc(optimizeImage(rootPath(heroSrc), { width: 1600 }))}" width="1200" height="750" alt="${esc(`Screenshot of the ${p.title} project`)}" fetchpriority="high" decoding="async"></figure>` : ''}
  </header>
  <div class="container case__body">
    <nav class="case__index" aria-label="On this page">
      <p class="label">On this page</p>
      <ol>${list(blocks, (b, i) => `<li><a href="#${b.id}" data-toc-link><span>${String(i + 1).padStart(2, '0')}</span>${esc(b.title)}</a></li>`)}</ol>
    </nav>
    <div class="case__content">${blocks.map((b) => b.html).join('')}</div>
  </div>
</article>
${hasVideo ? demo : ''}
${others.length ? `<section class="container related related--work" aria-labelledby="more-projects-title">
  <p class="eyebrow"><span class="eyebrow__index">(Next)</span> Keep exploring</p>
  <h2 id="more-projects-title" class="related__title">More projects</h2>
  <ul class="rel-grid">${list(others, relatedCard)}</ul>
  <p><a class="link-arrow" href="/projects/">All projects ${arrow('right')}</a></p>
</section>` : ''}
<section class="cta-band cta-band--slim inverse" aria-labelledby="pp-cta">
  <div class="container cta-band__grid">
    <h2 id="pp-cta" class="cta-band__title cta-band__title--sm">Want to talk about this project?</h2>
    <div class="cta-band__foot">
      <p class="cta-band__text">I am happy to explain how it works or what I would do differently.</p>
      <div class="cta-band__actions"><a class="btn btn--paper" href="/contact/">Get in touch <span class="btn__disc">${arrow('ne')}</span></a><a class="link-arrow" href="/blog/">Read the blog ${arrow('right')}</a></div>
    </div>
  </div>
</section>`;
}
