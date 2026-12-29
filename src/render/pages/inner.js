// The inner pages: About, Skills, Journey, Projects, Experience and Contact. Each has its own composition, but they share
// the page head, the eyebrow labels and the closing call to action from parts.js.
import { about, profile, journey, approach, skills, education, recognition, contact, cv, now as builtInNow, webProjects, projects as caseStudies } from '../../data/content.js';
import { esc, list, arrow } from '../util.js';
import { aboutSection, skillRows } from '../sections/about.js';
import { journeySection } from '../sections/journey.js';
import { introSection } from '../sections/intro.js';
import { nowSlot } from '../sections/now.js';
import { certificatesSection } from '../sections/certificates.js';
import { testimonialsSection } from '../sections/testimonials.js';
import { contactSection, timelineRows, recognitionItems } from '../sections/closing.js';
import { projectPath, rootPath } from '../../shared/seo.js';
import { pageHero, sectionHead, portrait, ctaBand, listedProjects, projectGrid, eyebrow, showcaseHtml, featuredProjectSlides } from './parts.js';

// ── About ───────────────────────────────────────────────────────────────────────────────────────────────────────

// The story is told in chapters, each one taken from the learning journey (src/data/content.js), so nothing is invented.
const chapters = () => {
  const [matric, inter, python, web, bscs, next] = journey;
  return [
    { k: 'Where it started', when: matric.when, title: 'The first lines of C', text: `${matric.text} It is where I learned that a computer does exactly what it is told, and that the hard part is telling it the right thing.` },
    { k: 'Objects and data', when: inter.when, title: 'C++, classes and databases', text: `${inter.text} Modelling real things as classes, and keeping records consistent, changed how I think about programs.` },
    { k: 'On my own', when: python.when, title: 'Python and algorithms', text: python.text },
    { k: 'Into the web', when: web.when, title: 'Building for the browser', text: web.text },
    { k: 'Next', when: bscs.when, title: `${bscs.title}, and beyond`, text: `${bscs.text} ${next.text}` },
  ];
};

const story = () => `
<section class="section story" aria-labelledby="story-title">
  <div class="container story__grid">
    <div class="story__side">
      ${sectionHead({ index: '01', label: 'The story', id: 'story-title', lines: ['How I got', '<em>here.</em>'] })}
      <p class="story__lead" data-reveal>${esc(about.lead)}</p>
    </div>
    <ol class="chapters">
      ${list(chapters(), (c, i) => `
      <li class="chapter" data-reveal>
        <p class="chapter__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</p>
        <div>
          <p class="label">${esc(c.k)} · ${esc(c.when)}</p>
          <h3 class="chapter__title">${esc(c.title)}</h3>
          <p class="chapter__text">${esc(c.text)}</p>
        </div>
      </li>`)}
    </ol>
  </div>
</section>`;

const philosophy = () => `
<section class="section philosophy inverse" aria-labelledby="philosophy-title">
  <div class="container">
    ${sectionHead({ index: '02', label: 'How I work', id: 'philosophy-title', lines: ['Small steps,', '<em>steady</em> progress.'], lead: 'Every project on this site followed the same loop. It is simple on purpose: it keeps the work honest and the code understandable.' })}
    <ol class="loop">
      ${list(approach.steps, (s) => `
      <li class="loop__step" data-reveal>
        <span class="loop__num">${esc(s.number)}</span>
        <h3 class="loop__title">${esc(s.title)}</h3>
        <p>${esc(s.text)}</p>
      </li>`)}
    </ol>
    <ul class="traits">
      ${list(approach.habits, (h) => `<li class="traits__item" data-reveal><h3 class="traits__title">${esc(h.title)}</h3><p>${esc(h.text)}</p></li>`)}
    </ul>
  </div>
</section>`;

const interests = () => `
<section class="section interests" aria-labelledby="interests-title">
  <div class="container interests__grid">
    ${sectionHead({ index: '03', label: 'Interests', id: 'interests-title', lines: ['What I am', '<em>curious</em> about.'], lead: 'Beyond the syllabus. These are areas I am exploring, not skills I claim yet.' })}
    <ul class="interests__list">${list(profile.exploring, (w, i) => `<li data-reveal><span class="label">${String(i + 1).padStart(2, '0')}</span>${esc(w)}</li>`)}</ul>
  </div>
</section>`;

const aboutFacts = () => `<dl class="facts" data-hero-fade>${list(about.facts, (f) => `<div class="facts__row"><dt class="label">${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`)}</dl>`;

export const renderAbout = () => `
${pageHero({
  index: 'About',
  label: 'About',
  lines: ['Curiosity,', 'backed by', '<em>foundations.</em>'],
  lead: about.paragraphs.map(esc).join(' '),
  figure: portrait({ cls: 'p-hero__portrait', eager: true, caption: `<span class="label">${esc(profile.name)}</span><span class="label">Also known as ${esc(profile.alsoKnownAs)}</span>` }),
  meta: aboutFacts(),
})}
${story()}
${philosophy()}
${interests()}
${aboutSection()}
${introSection()}
<section class="section recognition-band" aria-labelledby="recognition-title">
  <div class="container">
    ${sectionHead({ index: '05', label: 'Recognition', id: 'recognition-title', lines: ['Beyond', '<em>the code.</em>'] })}
    <div class="recognition" data-recognition>${recognitionItems(recognition)}</div>
  </div>
</section>
${ctaBand()}`;

// ── Skills ──────────────────────────────────────────────────────────────────────────────────────────────────────

const LEVELS = [
  ['practiced', 'Practiced', 'Used in coursework and my own programs, again and again.'],
  ['learning', 'Learning now', 'What I am studying and building with at the moment.'],
  ['exploring', 'Exploring', 'Met while building projects, several with AI assistance. Not claimed as expertise.'],
];

/** Which projects use each technology: real evidence instead of percentages. */
export const techEvidence = () => {
  const map = new Map();
  const add = (tech, p) => {
    const key = tech.trim();
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(p);
  };
  caseStudies.forEach((p) => p.tech.forEach((t) => add(t, { slug: p.id, title: p.title })));
  webProjects.forEach((p) => (p.techStack || []).forEach((t) => add(t, { slug: p.slug, title: p.title })));
  return [...map.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
};

export const renderSkills = () => `
${pageHero({
  index: 'Skills',
  label: 'Skills',
  lines: ['Foundations', 'first. <em>The web,</em>', 'next.'],
  lead: 'Every skill here is labelled by how well I really know it. There are no percentage bars: a number like “80% JavaScript” means nothing, so the evidence is the projects instead.',
  meta: `<ul class="legend" data-hero-fade>${list(LEVELS, ([k, name, text]) => `<li><span class="level-dot level-dot--${k}" aria-hidden="true"></span><b>${name}</b><span>${esc(text)}</span></li>`)}</ul>`,
})}
<section class="section skills" id="skills" aria-labelledby="skills-title">
  <div class="container">
    ${sectionHead({ index: '01', label: 'By area', id: 'skills-title', lines: ['Seven areas,', '<em>three honest</em> levels.'] })}
    <ol class="skills__list" data-skills-list>${skillRows(skills)}</ol>
  </div>
</section>
<section class="section evidence inverse" aria-labelledby="evidence-title">
  <div class="container">
    ${sectionHead({ index: '02', label: 'Evidence', id: 'evidence-title', lines: ['Where each tool', '<em>was used.</em>'], lead: 'Pick a technology to see the projects it appears in. Tools from the full-stack projects were learned while building them, with AI assistance.' })}
    <div class="evidence__grid" data-evidence>
      <ul class="evidence__tools" role="list">
        ${list(techEvidence(), ([tech, ps], i) => `<li><button type="button" class="evidence__tool${i === 0 ? ' is-active' : ''}" aria-pressed="${i === 0}" data-tech="${esc(tech)}">${esc(tech)} <span class="evidence__count">${ps.length}</span></button></li>`)}
      </ul>
      <div class="evidence__panel" aria-live="polite">
        ${list(techEvidence(), ([tech, ps], i) => `
        <div class="evidence__set" data-tech-set="${esc(tech)}"${i === 0 ? '' : ' hidden'}>
          <p class="label">${esc(tech)} · used in ${ps.length} project${ps.length === 1 ? '' : 's'}</p>
          <ul>${list(ps, (p) => `<li><a href="${esc(projectPath(p.slug))}">${esc(p.title)} ${arrow('right')}</a></li>`)}</ul>
        </div>`)}
      </div>
    </div>
  </div>
</section>
${ctaBand({ lines: ['Want to see', '<em>the code?</em>'], text: 'Every project links to its source and a case study that explains how it was built and tested.' })}`;

// ── Journey ─────────────────────────────────────────────────────────────────────────────────────────────────────

export const renderJourney = () => `
${pageHero({
  index: 'Path',
  label: 'Journey',
  lines: ['From C', 'to the web,', '<em>step by step.</em>'],
  lead: 'Matriculation, intermediate, independent study and now a BSCS at GU TECH. Scroll down: the light follows the path and stops at each step.',
  meta: `<p class="p-hero__stat label" data-hero-fade>${journey.length} steps · 2019 → 2030</p>`,
})}
${journeySection()}
<!--now:start-->${nowSlot()}<!--now:end-->
${ctaBand({ lines: ['The next step', '<em>is an internship.</em>'], text: 'I am looking for a software engineering or frontend internship where I can contribute and learn from experienced teammates.' })}`;

// ── Projects ────────────────────────────────────────────────────────────────────────────────────────────────────

/** `items` is the full, ordered project list (built-in plus anything added in the dashboard). */
/** Every project's name running across the screen; it leans with the speed of the scroll (scripts/page-fx.js). */
const nameMarquee = (items) => {
  const names = list(items, (p) => `<span>${esc(p.title.split(' — ')[0])}</span><i aria-hidden="true">✦</i>`);
  return `<div class="name-marquee" aria-hidden="true" data-marquee><div class="name-marquee__track">${names}${names}</div></div>`;
};

/** Every project as a strip of its cover; the strip under the pointer opens wide (scripts/reel-fx.js). */
const accordionHtml = (items) => `
<section class="section glance" aria-labelledby="glance-title">
  <div class="container">
    ${sectionHead({ index: '00', label: 'At a glance', id: 'glance-title', lines: ['Every project,', '<em>one strip each.</em>'] })}
    <div class="accordion" data-accordion>
      ${list(items, (p, i) => `
      <a class="accordion__item${i === 0 ? ' is-open' : ''}" href="${esc(projectPath(p.slug))}">
        ${p.imageUrl ? `<img src="${esc(rootPath(p.imageUrl))}" alt="" width="1600" height="1000" loading="lazy" decoding="async">` : ''}
        <span class="accordion__num label">${String(i + 1).padStart(2, '0')}</span>
        <span class="accordion__side" aria-hidden="true">${esc(p.title.split(' — ')[0])}</span>
        <span class="accordion__body">
          <span class="label">${esc(p.kind || p.category || '')}</span>
          <span class="accordion__title">${esc(p.title.split(' — ')[0])}</span>
          <span class="accordion__go">Open the case study ${arrow('ne')}</span>
        </span>
      </a>`)}
    </div>
  </div>
</section>`;

/** Four plain numbers that count up when they come into view. */
const workStats = (items) => {
  const tech = new Set(items.flatMap((p) => p.techStack || []).map((t) => t.toLowerCase()));
  const stats = [
    [items.length, 'finished projects'],
    [items.filter((p) => /^https?:/.test(p.liveUrl || '')).length, 'live on the web'],
    [items.filter((p) => p.githubUrl).length, 'with open source'],
    [tech.size, 'tools and technologies'],
  ];
  return `<section class="work-stats container" aria-label="In numbers">${list(stats, ([n, label]) => `<p class="work-stats__item"><b data-count="${n}">${n}</b><span class="label">${esc(label)}</span></p>`)}</section>`;
};

export const renderProjects = (items = listedProjects()) => {
  const cats = [...new Set(items.map((p) => p.category).filter(Boolean))];
  return `
${pageHero({
  index: 'Work',
  label: 'Projects',
  lines: ['Learning', '<em>through</em>', 'building.'],
  lead: 'Full-stack platforms, browser apps and small systems in C, C++ and Python. Each has a case study: the problem, how it is built, what went wrong and how it was tested.',
  meta: `<p class="p-hero__stat label" data-hero-fade><span data-work-count>${items.length}</span> projects · ${cats.length} categories</p>`,
})}
${nameMarquee(items)}
${workStats(items)}
${accordionHtml(items)}
<section class="section featured-work" aria-labelledby="featured-title">
  <div class="container">
    ${sectionHead({ index: '01', label: 'Featured', id: 'featured-title', lines: ['Four to', '<em>start with.</em>'], lead: 'Keep scrolling: the window changes project. Each one opens its case study, live site and source.' })}
  </div>
  ${showcaseHtml(featuredProjectSlides(), { label: 'Featured projects' })}
</section>
<section class="section gallery" aria-labelledby="all-work-title" data-gallery>
  <div class="container">
    ${sectionHead({ index: '02', label: 'Everything', id: 'all-work-title', lines: [`All ${items.length}`, '<em>projects.</em>'] })}
    <div class="gallery__tools">
      <div class="gallery__filters" role="group" aria-label="Filter by category">
        <button type="button" class="filter is-active" data-filter="" aria-pressed="true">All</button>
        ${list(cats, (c) => `<button type="button" class="filter" data-filter="${esc(c)}" aria-pressed="false">${esc(c)}</button>`)}
      </div>
      <label class="sr-only" for="work-search">Search projects</label>
      <input id="work-search" class="gallery__search" type="search" placeholder="Search by name or technology…" autocomplete="off" maxlength="60" data-work-search>
    </div>
    <div class="work-grid" data-project-grid><!--projects:start-->${projectGrid(items)}<!--projects:end--></div>
    <p class="gallery__empty" data-work-empty hidden>No project matches. Try another word or category.</p>
  </div>
</section>
${ctaBand({ lines: ['Have a project', '<em>to talk about?</em>'] })}`;
};

// ── Experience ──────────────────────────────────────────────────────────────────────────────────────────────────

export const renderExperience = () => {
  const testedCount = [...caseStudies, ...webProjects].filter((p) => p.testing).length;
  return `
${pageHero({
  index: 'Record',
  label: 'Experience',
  lines: ['Experience', '<em>&amp;</em> education.'],
  lead: 'I have not held a job in software yet, and I will not pretend otherwise. What I do have is a steady record of study and a body of tested projects, and I am looking for my first internship.',
  meta: `<p class="p-hero__actions" data-hero-fade><a class="btn btn--ink" href="${cv.path}" download="${cv.file}">Download CV (PDF) <span class="btn__disc">${arrow('down')}</span></a><button class="btn btn--line" type="button" data-print>Print this page</button></p>`,
})}
<section class="section education" id="education" aria-labelledby="education-title">
  <div class="container edu-grid">
    ${sectionHead({ index: '01', label: 'Education', id: 'education-title', lines: ['Learning', '<em>with</em> purpose.'] })}
    <ol class="timeline" data-timeline>${timelineRows(education)}</ol>
  </div>
</section>
<section class="section record inverse" aria-labelledby="record-title">
  <div class="container">
    ${sectionHead({ index: '02', label: 'Project experience', id: 'record-title', lines: ['What I have', '<em>actually built.</em>'] })}
    <dl class="record__stats">
      <div data-reveal><dt class="label">Projects with a case study</dt><dd>${caseStudies.length + webProjects.length}</dd></div>
      <div data-reveal><dt class="label">With automated tests</dt><dd>${testedCount}</dd></div>
      <div data-reveal><dt class="label">Languages practised</dt><dd>${skills.find((s) => s.group === 'Programming languages')?.items.length || 3}</dd></div>
    </dl>
    <ul class="record__list">
      ${list([...caseStudies.map((p) => ({ slug: p.id, title: p.title, kind: p.kind, testing: p.testing })), ...webProjects.map((p) => ({ slug: p.slug, title: p.title, kind: p.kind, testing: p.testing }))], (p) => `
      <li data-reveal><a href="${esc(projectPath(p.slug))}"><span class="record__title">${esc(p.title)}</span><span class="label">${esc(p.kind)}</span>${p.testing ? `<span class="record__test">${esc(p.testing)}</span>` : ''}</a></li>`)}
    </ul>
  </div>
</section>
<section class="section seeking" aria-labelledby="seeking-title">
  <div class="container seeking__grid">
    ${sectionHead({ index: '03', label: 'Looking for', id: 'seeking-title', lines: ['My first', '<em>internship.</em>'] })}
    <div class="seeking__cols">${list(contact.audiences, (a) => `<div data-reveal><h3 class="seeking__title">${esc(a.title)}</h3><p>${esc(a.text)}</p></div>`)}</div>
  </div>
</section>
${certificatesSection()}
${testimonialsSection()}
<section class="section recognition-band" aria-labelledby="recognition-title">
  <div class="container">
    ${sectionHead({ index: '04', label: 'Recognition', id: 'recognition-title', lines: ['Beyond', '<em>the code.</em>'] })}
    <div class="recognition" data-recognition>${recognitionItems(recognition)}</div>
  </div>
</section>
${ctaBand()}`;
};

// ── Contact ─────────────────────────────────────────────────────────────────────────────────────────────────────

export const renderContact = () => `
${pageHero({
  index: 'Contact',
  label: 'Contact',
  lines: ['Let’s', '<em>talk.</em>'],
  lead: esc(contact.intro),
  meta: `<p class="p-hero__stat label" data-hero-fade>I reply by email · usually within a few days</p>`,
})}
${contactSection()}`;

// ── 404 ─────────────────────────────────────────────────────────────────────────────────────────────────────────

export const renderNotFound = () => `
<section class="lost" aria-labelledby="lost-title">
  <div class="container lost__inner">
    ${eyebrow('Error', '404')}
    <p class="lost__code" aria-hidden="true">404</p>
    <h1 class="lost__title" id="lost-title">This page <em>does not exist.</em></h1>
    <p class="lost__lead">The address may be mistyped, or the page has moved. These links will get you back on track.</p>
    <ul class="lost__links">
      ${list([['/', 'Home'], ['/projects/', 'Projects'], ['/blog/', 'Blog'], ['/about/', 'About'], ['/contact/', 'Contact']], ([href, text]) => `<li><a href="${href}">${text} ${arrow('right')}</a></li>`)}
    </ul>
  </div>
</section>`;

export { builtInNow };
