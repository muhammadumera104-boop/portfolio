// The home page: a mega-type hero with the portrait, a statement read at scroll pace, selected work as stacking cards,
// and short previews of every other page (skills, journey, education, blog, GitHub) that link through to them.
import { profile, manifesto, skills, journey, education, webProjects, projects as caseStudies } from '../../data/content.js';
import { esc, list, arrow } from '../util.js';
import { availabilityBadge } from '../sections/availability.js';
import { onlineSection } from '../sections/online.js';
import { projectPath, rootPath } from '../../shared/seo.js';
import { repoUrl } from '../../shared/utils.js';
import { eyebrow, sectionHead, portrait, ctaBand } from './parts.js';

const levels = { practiced: 'Practiced', learning: 'Learning now', exploring: 'Exploring' };

const hero = () => `
<section class="hero" id="home" aria-labelledby="hero-title">
  <div class="hero__rules" aria-hidden="true"><span></span><span></span><span></span></div>
  <div class="container hero__inner">
    <div class="hero__meta" data-hero-fade>
      <p class="label">(Portfolio) <span class="hero__year">’26</span></p>
      <p class="label">BSCS · GU TECH</p>
      <p class="label">${esc(profile.location)} · <time class="hero__clock" data-clock>—</time></p>
      <!--availability:start-->${availabilityBadge()}<!--availability:end-->
    </div>

    <h1 class="hero__title" id="hero-title">
      <span class="sr-only">${esc(profile.name)}, also known as ${esc(profile.alsoKnownAs)}: computer science student and developer in Karachi</span>
      <span class="mega" aria-hidden="true">
        <span class="mega__row"><span class="line"><span class="line__inner" data-hero-line>Muhammad</span></span><span class="line"><span class="line__inner" data-hero-line>Umer</span></span></span>
        <span class="mega__row mega__row--2"><span class="line"><span class="line__inner" data-hero-line>Rizwan</span></span><span class="mega__aka label" data-hero-fade>Also known as<br> ${esc(profile.alsoKnownAs)}</span></span>
      </span>
    </h1>

    ${portrait({ cls: 'hero__portrait', eager: true, caption: '<span class="label">Software,</span><span class="portrait__plate-big">from the ground up.</span>' })}

    <div class="hero__foot">
      <p class="hero__intro" data-hero-fade>Computer science student building strong foundations — from C and C++ to Python, and now the web. Open to software engineering and frontend internships.</p>
      <div class="hero__cta" data-hero-fade>
        <a class="btn btn--ink" href="/projects/">See the work <span class="btn__disc">${arrow('right')}</span></a>
        <a class="btn btn--line" href="/contact/">Get in touch ${arrow('ne')}</a>
      </div>
      <p class="hero__exploring" data-hero-fade>
        <span class="label">Currently exploring</span>
        <span class="cycle" data-cycle aria-hidden="true">${list(profile.exploring, (word, i) => `<span class="cycle__word${i === 0 ? ' is-active' : ''}">${esc(word)}</span>`)}</span>
        <span class="sr-only">${esc(profile.exploring.join(', '))}</span>
      </p>
    </div>
  </div>
</section>
<div class="bar inverse" aria-hidden="true">
  <div class="container bar__inner">
    <span>Since 2019 <b>— first line of C</b></span>
    <span class="bar__scroll">Scroll <span class="bar__disc">${arrow('down')}</span></span>
    <span><b>Now —</b> the web</span>
  </div>
</div>`;

// What the flashlight finds under the statement: the same path the text describes, in code. C, then C++, then
// Python, then the web.
const TORCH_LINES = [
  '#include <stdio.h>', 'int main(void) {', '    printf("hello, world\\n");', '    return 0;', '}',
  'class Shape {', '  public:', '    virtual double area() const = 0;', '};',
  'void *block = malloc(64);', 'free(block);  /* coalesce neighbours */',
  'def bfs(grid, start):', '    queue = deque([start])', '    while queue:', '        node = queue.popleft()',
  'heapq.heappush(frontier, (cost + h(n), n))',
  "const res = await fetch('/api/contact', { method: 'POST' });", 'export const initTheme = () => { /* … */ };',
  'SELECT * FROM courses WHERE teacher_id = auth.uid();',
];
const torchCode = Array.from({ length: 4 }, () => TORCH_LINES.map((l) => `<span>${esc(l)}</span>`).join('')).join('');

/** The statement. Every word is its own span; scripts/motion.js fills them in reading order as the section scrolls. */
const statement = () => `
<section class="statement inverse" aria-labelledby="statement-title" data-torch>
  <div class="statement__torch" aria-hidden="true">${torchCode}</div>
  <div class="container statement__inner">
    <h2 class="sr-only" id="statement-title">How I learn</h2>
    <p class="statement__text" data-fill>${manifesto.text.split(' ').map((w) => `<span class="w">${esc(w)}</span>`).join(' ')}</p>
    <p class="statement__sub">${esc(manifesto.sub)} <span>${esc(manifesto.subMuted)}</span></p>
  </div>
</section>`;

// Four projects with real screenshots, shown as cards that stack while scrolling.
const FEATURED = ['gu-tech-lms', 'souqly', 'siteforge', 'algovisualizer'];
const featuredItems = () =>
  FEATURED.map((slug) => {
    const web = webProjects.find((p) => p.slug === slug);
    if (web) return { slug, title: web.title, kind: web.kind, status: web.status, summary: web.summary, tech: web.techStack, image: web.imageUrl, live: web.liveUrl, repo: web.githubUrl };
    const cs = caseStudies.find((p) => p.id === slug);
    return cs && { slug, title: cs.title, kind: cs.kind, status: cs.status, summary: cs.summary, tech: cs.tech, image: cs.screenshots?.[1]?.url || cs.screenshots?.[0]?.url, live: '', repo: cs.repo };
  }).filter(Boolean);

const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

// The four featured projects in a browser window. On wide screens the window is pinned and changes project as you
// scroll (scripts/effects.js); everywhere else, and without JavaScript, they are simply listed one after another.
const work = () => {
  const items = featuredItems();
  const total = String(items.length).padStart(2, '0');
  return `
<section class="section work" id="projects" aria-labelledby="work-title">
  <div class="container">
    ${sectionHead({ index: '01', label: 'Selected work', id: 'work-title', lines: ['Learning', '<em>by building.</em>'], lead: 'Full-stack platforms, browser apps and small systems written to understand how things work underneath. Every project has its own case study.', aside: `<a class="link-arrow" href="/projects/">All ${caseStudies.length + webProjects.length} projects ${arrow('right')}</a>` })}
  </div>
  <div class="showcase" data-showcase>
    <div class="showcase__stage container">
      <ol class="showcase__list">
        ${list(items, (p, i) => `
        <li class="showcase__slide" data-slide>
          <article class="showcase__copy" aria-labelledby="feat-${esc(p.slug)}">
            <p class="label showcase__meta"><span>${String(i + 1).padStart(2, '0')} / ${total}</span><span>${esc(p.kind)}</span></p>
            <h3 class="showcase__title" id="feat-${esc(p.slug)}">${esc(p.title)}</h3>
            <p class="showcase__summary">${esc(p.summary)}</p>
            <ul class="chips" aria-label="Technologies">${list((p.tech || []).slice(0, 5), (t) => `<li class="chip">${esc(t)}</li>`)}</ul>
            <p class="showcase__links">
              <a class="btn btn--ink btn--sm" href="${esc(projectPath(p.slug))}">Read the case study <span class="btn__disc">${arrow('right')}</span></a>
              ${p.live ? `<a class="link-arrow" href="${esc(p.live)}" target="_blank" rel="noopener noreferrer">Live site ${arrow('ne')}<span class="sr-only"> (opens in a new tab)</span></a>` : ''}
              ${repoUrl(p.repo) ? `<a class="link-arrow" href="${esc(repoUrl(p.repo))}" target="_blank" rel="noopener noreferrer">Source ${arrow('ne')}<span class="sr-only"> (opens in a new tab)</span></a>` : ''}
            </p>
          </article>
          <a class="showcase__window" href="${esc(projectPath(p.slug))}" tabindex="-1" aria-hidden="true">
            <span class="showcase__bar"><i></i><i></i><i></i><span>${esc(hostOf(p.live) || (repoUrl(p.repo) ? 'github.com' : 'localhost'))}</span></span>
            <span class="showcase__shot"><img src="${esc(rootPath(p.image))}" alt="" width="960" height="600" loading="lazy" decoding="async"></span>
          </a>
        </li>`)}
      </ol>
      <p class="showcase__rail" aria-hidden="true"><span data-showcase-num>01</span> / ${total} <span class="showcase__progress"><i data-showcase-bar></i></span></p>
    </div>
  </div>
</section>`;
};

const skillsPreview = () => {
  const byLevel = Object.keys(levels).map((level) => ({ level, items: skills.filter((s) => s.level === level).flatMap((s) => s.items) }));
  return `
<section class="section skills-peek" aria-labelledby="skills-peek-title">
  <div class="container">
    ${sectionHead({ index: '02', label: 'Skills', id: 'skills-peek-title', lines: ['Foundations first.', '<em>The web,</em> next.'], aside: `<a class="link-arrow" href="/skills/">Every skill, honestly labelled ${arrow('right')}</a>` })}
    <div class="levels">
      ${list(byLevel, (col) => `
      <div class="levels__col levels__col--${col.level}" data-reveal>
        <p class="levels__name"><span class="level-dot level-dot--${col.level}" aria-hidden="true"></span>${esc(levels[col.level])}</p>
        <ul class="levels__list">${list(col.items.slice(0, 8), (item) => `<li>${esc(item)}</li>`)}</ul>
      </div>`)}
    </div>
  </div>
</section>`;
};

const journeyPreview = () => `
<section class="section path-peek inverse" aria-labelledby="path-peek-title">
  <div class="container">
    ${sectionHead({ index: '03', label: 'Learning journey', id: 'path-peek-title', lines: ['From C to the web,', '<em>one step at a time.</em>'], aside: `<a class="link-arrow" href="/journey/">Walk the whole path ${arrow('right')}</a>` })}
    <ol class="path-rail">
      ${list(journey, (s, i) => `
      <li class="path-rail__step${s.current ? ' is-current' : ''}" data-reveal>
        <span class="path-rail__num">${String(i + 1).padStart(2, '0')}</span>
        <p class="label">${esc(s.when)}</p>
        <h3 class="path-rail__title">${esc(s.title)}</h3>
        <p class="path-rail__place">${esc(s.place)}</p>
        ${s.current ? '<p class="path-rail__now label">Learning now</p>' : ''}
      </li>`)}
    </ol>
  </div>
</section>`;

const educationPreview = () => `
<section class="section edu-peek" aria-labelledby="edu-peek-title">
  <div class="container edu-peek__grid">
    ${sectionHead({ index: '04', label: 'Education', id: 'edu-peek-title', lines: ['Learning', '<em>with</em> purpose.'], aside: `<a class="link-arrow" href="/experience/">Experience & education ${arrow('right')}</a>` })}
    <ol class="edu-list">
      ${list(education, (e) => `
      <li class="edu-list__row" data-reveal>
        <p class="label">${esc(e.period)}${e.note ? ` · ${esc(e.note)}` : ''}</p>
        <h3 class="edu-list__title">${esc(e.title)}</h3>
        <p class="edu-list__place">${esc(e.place)}</p>
      </li>`)}
    </ol>
  </div>
</section>`;

export const renderHome = () => `
${hero()}
${statement()}
${work()}
${skillsPreview()}
${journeyPreview()}
${educationPreview()}
<!--latest-posts-->
${onlineSection()}
${ctaBand()}`;

export { eyebrow };
