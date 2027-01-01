// Vite plugin that makes the site readable by search engines without running JavaScript:
//  * fills each page's <head> (title, description, canonical, Open Graph, Twitter, JSON-LD, verification tags, analytics)
//  * prerenders the blog list, every published post and every project into /blog/, /blog/<slug>/, /projects/<slug>/
//  * puts the latest posts on the home page, and builds the 404 page
//  * writes sitemap.xml and robots.txt
// Posts and projects come from Firestore at build time (public REST, no credentials); if that is unreachable the
// content bundled with the site is used, so the build never fails because of the network.
import { basename, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { loadEnv } from 'vite';
import { DEFAULT_IMAGE, headBlock, isOn, resolveSiteUrl, robotsTxt, rssXml, sitemapXml, swap } from './seo.js';
import { fetchCollection, fetchProjects, fetchPublishedPosts } from './firestore-rest.js';
import { NOW_DOC_ID } from '../src/shared/now.js';
import { AVAILABILITY_DOC_ID } from '../src/shared/availability.js';
import { HOME_SEO, SEO_DOC_ID, resolveSeo } from '../src/shared/seo-settings.js';
import { searchIndex } from '../src/shared/palette.js';
import { SITE, absoluteUrl, blogJsonLd, homeJsonLd, pageJsonLd, postJsonLd, postPath, projectJsonLd, projectPath, snippet, socialImage } from '../src/shared/seo.js';
import { isCloudinaryUrl } from '../src/shared/cloudinary.js';
import { builtInPosts, mergeBuiltInPosts } from '../src/data/posts.js';
import { UNLISTED } from '../src/render/pages/parts.js';
import { projects as builtInProjects, webProjects, withBuiltInProjectDefaults, introVideo } from '../src/data/content.js';
import { buildSeed } from '../src/data/seed.js';
import { makeExcerpt, newestFirst, relatedPosts, toDate } from '../src/shared/utils.js';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HOME = HOME_SEO; // the owner can override both in the dashboard's SEO tab (see collectSeo)
const BLOG = {
  title: 'Blog — Muhammad Umer Rizwan',
  description: 'Notes on programming, algorithms and building for the web by Muhammad Umer Rizwan, with thumbnails and video guides on every post.',
};

// Titles and descriptions of the inner pages: unique per page, written for people first. `type` is the schema.org type.
export const PAGE_SEO = {
  'about/index.html': {
    path: '/about/',
    type: 'ProfilePage',
    title: 'About — Muhammad Umer Rizwan (Umer Lakhani), CS Student in Karachi',
    description: 'Muhammad Umer Rizwan, also known as Umer Lakhani, is a BSCS student at GU TECH in Karachi who learned to program from C to C++, Python and the web.',
  },
  'skills/index.html': {
    path: '/skills/',
    title: 'Skills & Technologies — Muhammad Umer Rizwan',
    description: 'C, C++, Python, data structures, algorithms and DBMS practised; HTML, CSS and JavaScript being learned; every skill linked to the projects that use it.',
  },
  'journey/index.html': {
    path: '/journey/',
    title: 'Learning Journey: From C to the Web — Muhammad Umer Rizwan',
    description: 'From matriculation and C, through intermediate computer science and C++, to Python, algorithms and a BSCS at GU TECH (2026–2030): the learning path of Umer Rizwan.',
  },
  'projects/index.html': {
    path: '/projects/',
    type: 'CollectionPage',
    title: 'Projects & Case Studies — Muhammad Umer Rizwan',
    description: 'A learning management system, a multi-vendor marketplace, a multi-tenant platform, algorithm visualisers and systems work in C and C++, each with a case study.',
  },
  'experience/index.html': {
    path: '/experience/',
    title: 'Experience & Education — Muhammad Umer Rizwan, GU TECH Karachi',
    description: 'Education, tested project experience and recognition of Muhammad Umer Rizwan, a BSCS student at GU TECH looking for a software engineering internship.',
  },
  'contact/index.html': {
    path: '/contact/',
    type: 'ContactPage',
    title: 'Contact Muhammad Umer Rizwan — Internships & Collaboration',
    description: 'Get in touch with Muhammad Umer Rizwan (Umer Lakhani) about software engineering or frontend internships and collaboration. Messages go straight to his inbox.',
  },
};

// Projects taken off the list (parts.js UNLISTED) keep their pages for old links, but stay out of search.
const listed = (p) => !UNLISTED.has(p.slug);

/** Up to three other projects for a case study: the same category first, then the next ones in order. */
export function relatedProjects(project, all, count = 3) {
  const others = all.filter((p) => p.slug !== project.slug);
  const same = others.filter((p) => p.category && p.category === project.category);
  return [...same, ...others.filter((p) => !same.includes(p))].slice(0, count);
}

/** The project list for the gallery: the same fields for case studies and web projects. */
const galleryItem = (p) => ({ ...p, category: p.category || 'Web', imageUrl: p.imageUrl || p.screenshots?.[0]?.url || '' });

export function seoPlugin() {
  let config;
  let env = {};
  let server;
  let buildFailed = false;
  let postsOnce;
  let projectsOnce;
  let experiencesOnce;

  const site = () => resolveSiteUrl(env);

  /** The owner's small documents in the `experiences` collection ("Now", availability), read once per build. */
  const collectExperienceDocs = () =>
    (experiencesOnce ||= (async () => {
      const projectId = env.VITE_FIREBASE_PROJECT_ID;
      if (!projectId) return [];
      try {
        const docs = await fetchCollection(projectId, 'experiences');
        const from = (id) => (docs.some((doc) => doc.id === id) ? 'Firestore' : 'the built-in content');
        console.log(`[seo] "Now" section from ${from(NOW_DOC_ID)}; availability badge from ${from(AVAILABILITY_DOC_ID)}.`);
        return docs;
      } catch (error) {
        console.warn(`[seo] could not read the "Now" section and badge from Firestore (${error.message}); using the built-in content.`);
        return [];
      }
    })());
  const collectNow = async () => (await collectExperienceDocs()).find((doc) => doc.id === NOW_DOC_ID) || null;
  const collectSeo = async () => (await collectExperienceDocs()).find((doc) => doc.id === SEO_DOC_ID) || null;
  const collectAvailability = async () => (await collectExperienceDocs()).find((doc) => doc.id === AVAILABILITY_DOC_ID) || null;
  /** Search-console verification tags and the analytics id, all optional and read from the environment. */
  const tracking = () => ({
    verification: env.VITE_GOOGLE_SITE_VERIFICATION || '',
    bing: env.VITE_BING_SITE_VERIFICATION || '',
    analyticsId: env.VITE_GA_MEASUREMENT_ID || '',
    vercelAnalytics: isOn(env.VITE_VERCEL_ANALYTICS),
  });
  const load = (path) => (server ? server.ssrLoadModule(path) : import(/* @vite-ignore */ pathToFileURL(resolve(config.root, `.${path}`)).href));

  /** Head block for the pages that are not prerendered per post or project. */
  const pageHead = (name, { projects = [], seo = null, key = name } = {}) => {
    const siteUrl = site();
    const image = absoluteUrl(siteUrl, DEFAULT_IMAGE.path);
    const common = { siteUrl, image, imageAlt: DEFAULT_IMAGE.alt, imageSize: DEFAULT_IMAGE, ...tracking() };
    const page = PAGE_SEO[key];
    if (page) {
      const items = page.path === '/projects/' ? projects.filter(listed).map((p) => ({ name: p.title, url: projectPath(p.slug) })) : [];
      return headBlock({ ...common, title: page.title, description: page.description, path: page.path, jsonLd: pageJsonLd(siteUrl, { path: page.path, name: page.title, description: page.description, type: page.type, items }) });
    }
    if (name === 'index.html') {
      const items = projects.filter(listed).map((p) => ({ name: p.title, url: projectPath(p.slug) }));
      return headBlock({ ...common, ...resolveSeo(seo, HOME), path: '/', jsonLd: homeJsonLd(siteUrl, { projects: items, video: introVideo }) });
    }
    if (name === 'blog.html') return headBlock({ ...common, ...BLOG, path: '/blog/', jsonLd: blogJsonLd(siteUrl, []) });
    if (name === '404.html') {
      return headBlock({ ...common, title: 'Page not found — Muhammad Umer Rizwan', description: 'This page does not exist. Find your way back to the projects, the blog or the contact page.', path: '/404', robots: 'noindex, follow' });
    }
    // post.html / project.html are the shells served for pages published after the last deploy; their scripts fill in the real tags.
    const what = name === 'project.html' ? 'project' : 'post';
    return headBlock({ ...common, title: `${what === 'post' ? 'Blog post' : 'Project'} — Muhammad Umer Rizwan`, description: `A ${what} by Muhammad Umer Rizwan.`, path: '/', type: 'article' });
  };

  function collectPosts() {
    postsOnce ||= (async () => {
      const projectId = env.VITE_FIREBASE_PROJECT_ID;
      let live = [];
      if (projectId) {
        try {
          live = await fetchPublishedPosts(projectId);
        } catch (error) {
          console.warn(`[seo] could not read posts from Firestore (${error.message}); using the built-in posts.`);
        }
      }
      const source = live.length ? mergeBuiltInPosts(live) : builtInPosts.map((p) => ({ ...p, id: `built-in:${p.slug}` }));
      const valid = source.filter((p) => {
        const ok = SLUG.test(String(p.slug || '')) && p.title && p.content;
        if (!ok) console.warn(`[seo] skipping a post without a valid slug/title/content: ${p.slug}`);
        return ok;
      });
      console.log(`[seo] ${valid.length} post(s) from ${live.length ? 'Firestore' : 'the built-in posts'}.`);
      return valid.sort(newestFirst);
    })();
    return postsOnce;
  }

  function collectProjects() {
    projectsOnce ||= (async () => {
      const projectId = env.VITE_FIREBASE_PROJECT_ID;
      const known = new Set(builtInProjects.map((b) => b.id));
      // The three case studies also get their own page. Like on the home page, their content comes from
      // src/data/content.js (the code is the source of truth); Firestore only adds fields the built-in data does not
      // have, such as updatedAt for the sitemap.
      const caseStudies = buildSeed().projects.filter((p) => known.has(p.id)).map((p) => ({ ...p.data, id: p.id }));
      let live = [];
      let fromDb = [];
      if (projectId) {
        try {
          fromDb = await fetchProjects(projectId);
          live = fromDb.filter((p) => !known.has(p.slug)).map(withBuiltInProjectDefaults);
        } catch (error) {
          console.warn(`[seo] could not read projects from Firestore (${error.message}); using the built-in projects.`);
        }
      }
      const mergedCaseStudies = caseStudies.map((c) => ({ ...(fromDb.find((p) => p.slug === c.slug) || {}), ...c }));
      // Projects that exist in the code but not yet in Firestore are added, so a new built-in project is never left out.
      const liveSlugs = new Set(live.map((p) => p.slug));
      const codeOnly = webProjects.filter((p) => !liveSlugs.has(p.slug)).map((p) => ({ ...p, id: p.slug }));
      const source = [...mergedCaseStudies, ...live, ...codeOnly];
      const valid = source.filter((p) => {
        const ok = SLUG.test(String(p.slug || '')) && p.title && p.summary;
        if (!ok) console.warn(`[seo] skipping a project without a valid slug/title/summary: ${p.slug}`);
        return ok;
      });
      console.log(`[seo] ${valid.length} project(s) from ${live.length ? 'Firestore' : 'the built-in projects'}.`);
      return valid.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
    })();
    return projectsOnce;
  }

  return {
    name: 'seo',

    configResolved(resolved) {
      config = resolved;
      env = { ...loadEnv(resolved.mode, resolved.envDir || resolved.root, ''), ...process.env };
    },

    configureServer(s) {
      server = s;
      // Dev only: serve the clean URLs the production host provides.
      s.middlewares.use((req, _res, next) => {
        const [path, query] = (req.url || '').split('?');
        if (/^\/blog\/?$/.test(path)) req.url = `/blog.html${query ? `?${query}` : ''}`;
        else if (/^\/blog\/[^/]+\/?$/.test(path)) req.url = '/post.html';
        else if (/^\/projects\/[^/]+\/?$/.test(path) && !path.endsWith('/index.html')) req.url = '/project.html';
        next();
      });
    },

    // Fills the <!--seo-->, <!--shell--> and <!--latest-posts--> placeholders of the source pages.
    async transformIndexHtml(html, ctx) {
      const name = basename(ctx.filename || ctx.path || '');
      if (name === 'admin.html') return html;
      // Pages in sub-folders are all called index.html, so they are told apart by their path ('about/index.html').
      const key = ctx.filename ? relative(config.root, ctx.filename).replaceAll('\\', '/') : String(ctx.path || '').replace(/^\//, '');
      const isHome = key === 'index.html';
      const needsProjects = isHome || key === 'projects/index.html';
      const projects = needsProjects ? await collectProjects() : [];
      const seo = isHome ? await collectSeo() : null;
      let out = html.replace('<!--seo-->', () => `<!--seo:start-->${pageHead(name, { projects, seo, key })}<!--seo:end-->`);
      if (key === 'projects/index.html' && out.includes('<!--projects:start-->')) {
        const { projectGrid, listedProjects } = await load('/src/render/pages/parts.js');
        out = swap(out, 'projects', projectGrid(listedProjects(projects.map(galleryItem))));
      }
      if (out.includes('<!--shell-->')) {
        const { shellHtml, notFoundHtml } = await load('/src/render/shell.js');
        const inner = name === '404.html' ? notFoundHtml() : '';
        out = out.replace('<!--shell-->', () => `<!--shell:start-->${shellHtml({ current: name === '404.html' ? '' : '/blog/', inner })}<!--shell:end-->`);
      }
      if (out.includes('<!--latest-posts-->')) {
        const { latestPostsHtml } = await load('/src/render/blog.js');
        const posts = await collectPosts();
        out = out.replace('<!--latest-posts-->', () => latestPostsHtml(posts.slice(0, 3)));
      }
      if (out.includes('<!--now:start-->')) {
        const { nowSlot } = await load('/src/render/sections/now.js');
        out = swap(out, 'now', nowSlot(await collectNow()));
      }
      if (out.includes('<!--availability:start-->')) {
        const { availabilityBadge } = await load('/src/render/sections/availability.js');
        out = swap(out, 'availability', availabilityBadge(await collectAvailability()));
      }
      return out;
    },

    buildStart() {
      postsOnce = undefined;
      projectsOnce = undefined;
      experiencesOnce = undefined;
    },

    buildEnd(error) {
      buildFailed = Boolean(error);
    },

    async writeBundle() {
      if (config.command !== 'build' || buildFailed) return;
      const outDir = resolve(config.root, config.build.outDir);
      const siteUrl = site();
      const [{ JSDOM }, { default: createPurify }, { cleanPostHtml }, { articleHtml, blogPageHtml }, { shellHtml }, { projectPageHtml }] = await Promise.all([
        import('jsdom'),
        import('dompurify'),
        import('../src/shared/sanitize.js'),
        import('../src/render/blog.js'),
        import('../src/render/shell.js'),
        import('../src/render/project.js'),
      ]);
      const purify = createPurify(new JSDOM('').window);
      const posts = await collectPosts();
      const projects = await collectProjects();

      const blogTemplate = await readFile(resolve(outDir, 'blog.html'), 'utf8');
      const postTemplate = await readFile(resolve(outDir, 'post.html'), 'utf8');
      const projectTemplate = await readFile(resolve(outDir, 'project.html'), 'utf8');
      const image = absoluteUrl(siteUrl, DEFAULT_IMAGE.path);

      // /blog/ — every post card in the HTML.
      let blogPage = swap(
        blogTemplate,
        'seo',
        headBlock({ siteUrl, ...BLOG, path: '/blog/', image, imageAlt: DEFAULT_IMAGE.alt, imageSize: DEFAULT_IMAGE, jsonLd: blogJsonLd(siteUrl, posts), ...tracking() }),
      );
      blogPage = swap(blogPage, 'shell', shellHtml({ current: '/blog/', inner: blogPageHtml(posts) }));
      await mkdir(resolve(outDir, 'blog'), { recursive: true });
      await writeFile(resolve(outDir, 'blog/index.html'), blogPage);

      // /blog/<slug>/ — one prerendered page per post.
      for (const post of posts) {
        const url = absoluteUrl(siteUrl, postPath(post.slug));
        const description = snippet(post.excerpt || makeExcerpt(post.content));
        const cover = post.coverImage ? socialImage(siteUrl, post.coverImage) : image;
        const sized = !post.coverImage || isCloudinaryUrl(post.coverImage) || post.coverImage.startsWith('images/blog/');
        const published = toDate(post.createdAt);
        const modified = toDate(post.updatedAt) || published;
        let page = swap(
          postTemplate,
          'seo',
          headBlock({
            siteUrl,
            title: `${post.title} — ${SITE.name}`,
            description,
            path: postPath(post.slug),
            image: cover,
            imageAlt: post.coverImage ? `Thumbnail for ${post.title}` : DEFAULT_IMAGE.alt,
            imageSize: sized ? DEFAULT_IMAGE : undefined,
            type: 'article',
            tags: post.tags || [],
            published: published?.toISOString(),
            modified: modified?.toISOString(),
            jsonLd: postJsonLd({ siteUrl, post, description, published, modified }),
            ...tracking(),
          }),
        );
        const inner = articleHtml(post, {
          url,
          bodyHtml: cleanPostHtml(post.content, purify),
          related: relatedPosts(post, posts, 3, { fill: true }),
        });
        page = swap(page, 'shell', shellHtml({ current: '/blog/', inner }));
        await mkdir(resolve(outDir, 'blog', post.slug), { recursive: true });
        await writeFile(resolve(outDir, 'blog', post.slug, 'index.html'), page);
      }

      // /projects/<slug>/ — one prerendered page per project.
      for (const project of projects) {
        const description = snippet(project.summary);
        const cover = project.imageUrl ? socialImage(siteUrl, project.imageUrl) : image;
        let page = swap(
          projectTemplate,
          'seo',
          headBlock({
            siteUrl,
            title: `${project.title} — ${SITE.name}`,
            description,
            path: projectPath(project.slug),
            image: cover,
            imageAlt: project.imageUrl ? `Preview of the ${project.title} project` : DEFAULT_IMAGE.alt,
            imageSize: !project.imageUrl || project.imageUrl.startsWith('images/projects/') || isCloudinaryUrl(project.imageUrl) ? DEFAULT_IMAGE : undefined,
            type: 'website',
            ...(listed(project) ? {} : { robots: 'noindex, follow' }),
            jsonLd: projectJsonLd({ siteUrl, project, description }),
            ...tracking(),
          }),
        );
        page = swap(page, 'shell', shellHtml({ current: '/projects/', inner: projectPageHtml(project, { others: relatedProjects(project, projects.filter(listed).map(galleryItem)) }) }));
        await mkdir(resolve(outDir, 'projects', project.slug), { recursive: true });
        await writeFile(resolve(outDir, 'projects', project.slug, 'index.html'), page);
      }

      const now = new Date();
      const entries = [
        { path: '/', lastmod: now },
        ...Object.values(PAGE_SEO).map((p) => ({ path: p.path, lastmod: now })),
        { path: '/blog/', lastmod: posts[0] ? toDate(posts[0].updatedAt) || toDate(posts[0].createdAt) : now },
        ...posts.map((p) => ({ path: postPath(p.slug), lastmod: toDate(p.updatedAt) || toDate(p.createdAt) })),
        ...projects.filter(listed).map((p) => ({ path: projectPath(p.slug), lastmod: toDate(p.updatedAt) || now })),
      ];
      await writeFile(resolve(outDir, 'sitemap.xml'), sitemapXml(siteUrl, entries));
      await writeFile(resolve(outDir, 'robots.txt'), robotsTxt(siteUrl));
      await writeFile(resolve(outDir, 'rss.xml'), rssXml(siteUrl, posts));
      // The Ctrl/Cmd+K palette downloads this small file the first time it opens (see scripts/palette.js).
      await writeFile(resolve(outDir, 'search-index.json'), JSON.stringify(searchIndex({ projects: projects.filter(listed), posts })));
      console.log(`[seo] wrote ${posts.length + projects.length + 1} prerendered pages, sitemap.xml, robots.txt, rss.xml and search-index.json for ${siteUrl}`);
    },
  };
}
