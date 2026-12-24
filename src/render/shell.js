// The page frame (header + <main> + footer) shared by the blog, case-study and 404 pages. Plain strings, no CSS imports,
// so the build can prerender it and the browser can reuse it.
import { header } from './sections/header.js';
import { footer } from './sections/closing.js';
import { renderNotFound } from './pages/inner.js';

export const BLOG_PATH = '/blog/';

/** `current` is the navigation item to mark: '/blog/' for posts, '/projects/' for case studies. */
export const shellHtml = ({ current = '', inner = '' } = {}) =>
  `${header(current)}<main id="main" class="page">${inner}</main>${footer()}`;

/** Body of the 404 page: a clear message and the ways back. */
export const notFoundHtml = () => renderNotFound();
