import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { seoPlugin } from './build/seo-plugin.js';

// Renders each page body from src/data/content.js into its HTML file at build time (and on every request in dev),
// replacing the <!--app--> (home) or <!--app:name--> placeholder.
function renderContent() {
  let server;
  return {
    name: 'render-content',
    configureServer(s) {
      server = s;
    },
    async transformIndexHtml(html) {
      const match = /<!--app(?::([a-z]+))?-->/.exec(html);
      if (!match) return html; // blog, post, project, 404 and admin pages build their own DOM
      const mod = server
        ? await server.ssrLoadModule('/src/render/index.js')
        : await import('./src/render/index.js');
      return html.replace(match[0], () => mod.renderPage(match[1] || 'home'));
    },
    handleHotUpdate({ file, server: s }) {
      if (/[\\/]src[\\/](data|render)[\\/]/.test(file)) s.ws.send({ type: 'full-reload' });
    },
  };
}

export default defineConfig({
  // Absolute asset paths: pages such as /blog/<slug>/ sit in sub-folders and must find /assets/... too.
  base: '/',
  plugins: [renderContent(), seoPlugin()],
  build: {
    // Content pages (rendered at build time from content.js), the blog list, single post, project and 404 shells, and
    // the admin dashboard. The SEO plugin then prerenders /blog/, /blog/<slug>/ and /projects/<slug>/ from the shells.
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        about: resolve(import.meta.dirname, 'about/index.html'),
        skills: resolve(import.meta.dirname, 'skills/index.html'),
        journey: resolve(import.meta.dirname, 'journey/index.html'),
        projects: resolve(import.meta.dirname, 'projects/index.html'),
        experience: resolve(import.meta.dirname, 'experience/index.html'),
        contact: resolve(import.meta.dirname, 'contact/index.html'),
        blog: resolve(import.meta.dirname, 'blog.html'),
        post: resolve(import.meta.dirname, 'post.html'),
        project: resolve(import.meta.dirname, 'project.html'),
        notfound: resolve(import.meta.dirname, '404.html'),
        admin: resolve(import.meta.dirname, 'admin.html'),
      },
    },
  },
  test: { include: ['tests/**/*.test.js'], environment: 'node' },
});
