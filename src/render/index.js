// Builds each page body from src/data/content.js. Called by the Vite plugin in vite.config.js, which replaces the
// <!--app--> (home) or <!--app:name--> placeholder of every page, so the HTML is static and readable without JavaScript.
import { header } from './sections/header.js';
import { footer } from './sections/closing.js';
import { renderHome } from './pages/home.js';
import { renderAbout, renderSkills, renderJourney, renderProjects, renderExperience, renderContact } from './pages/inner.js';

const PAGES = {
  home: { path: '/', body: renderHome },
  about: { path: '/about/', body: renderAbout },
  skills: { path: '/skills/', body: renderSkills },
  journey: { path: '/journey/', body: renderJourney },
  projects: { path: '/projects/', body: renderProjects },
  experience: { path: '/experience/', body: renderExperience },
  contact: { path: '/contact/', body: renderContact },
};

export const pageNames = Object.keys(PAGES);

/** The full body of one page: header, <main> and footer. */
export function renderPage(name = 'home') {
  const page = PAGES[name];
  if (!page) throw new Error(`Unknown page "${name}"`);
  return `
${header(page.path)}
<main id="main" class="page page--${name}" data-page="${name}">
${page.body()}
</main>
${footer()}`;
}

/** The home page (kept for older callers and tests). */
export const render = () => renderPage('home');

/** Every page of the site in one string: lets checks ask "is this anywhere on the site?" now that sections live on their own pages. */
export const renderSite = () => pageNames.map((name) => renderPage(name)).join('\n');
