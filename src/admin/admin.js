// Admin dashboard. Plain DOM + event delegation; no framework.
// Authorisation is enforced by firestore.rules / storage.rules — the client checks only improve the UX.
import '@fontsource-variable/inter-tight/index.css';
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/components.css';
import '../styles/app.css';
import '../styles/admin.css';
import * as api from '../firebase/admin-api.js';
import { createEditor } from './editor.js';
import { toast } from '../shared/toast.js';
import {
  postSchema, projectSchema, seoSchema, skillSchema, experienceSchema, nowSchema, availabilitySchema, fieldErrors,
} from '../shared/schemas.js';
import { slugify, readingTime, makeExcerpt, formatDate, toDate, parseCsv, parseLines } from '../shared/utils.js';
import { esc, list } from '../render/util.js';
import { NOW_DOC_ID, cleanNow } from '../shared/now.js';
import { now as nowDefault, availability as availabilityDefault } from '../data/content.js';
import { AVAILABILITY_DOC_ID, cleanAvailability, availabilityLabel } from '../shared/availability.js';
import { SEO_DOC_ID, HOME_SEO, TITLE_MAX, DESCRIPTION_MAX, cleanSeo, resolveSeo } from '../shared/seo-settings.js';
import { suggestEmail } from '../shared/email-check.js';
import {
  parseVideoLines, formatVideoLines, parseResourceLines, formatResourceLines, parseScreenshotLines, formatScreenshotLines,
  parseChallengeLines, formatChallengeLines, thumbnail,
} from '../shared/media.js';

const root = document.getElementById('admin-root');
const state = { user: null, tab: 'overview', editor: null };

const TABS = [
  ['overview', 'Overview'], ['blog', 'Blog'], ['projects', 'Projects'], ['skills', 'Skills'],
  ['experiences', 'Education'], ['now', 'Now'], ['availability', 'Availability'], ['seo', 'SEO'], ['messages', 'Messages'], ['comments', 'Comments'],
];

// ── helpers ─────────────────────────────────────────────────
const explain = (error) => {
  const code = error?.code || '';
  if (code.includes('permission-denied')) return 'Permission denied. Deploy firestore.rules and sign in with the admin account.';
  if (code.includes('unauthenticated')) return 'Please sign in again.';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return 'Wrong email or password.';
  if (code.includes('popup-closed')) return 'Sign-in was cancelled.';
  if (code.includes('unauthorized-domain')) return 'This domain is not authorised in Firebase Auth settings.';
  if (code.includes('operation-not-allowed')) return 'This sign-in method is not enabled in the Firebase console.';
  if (code.includes('storage/unauthorized')) return 'Upload blocked. Check storage.rules and that Storage is enabled.';
  return error?.message || 'Something went wrong.';
};

/** Runs an async action with a spinner-less guard, a success toast and an error toast. */
async function act(fn, success) {
  try {
    const result = await fn();
    if (success) toast(success, 'success');
    return result;
  } catch (error) {
    console.error(error);
    toast(explain(error), 'error', 7000);
    return undefined;
  }
}

const showErrors = (form, errors) => {
  form.querySelectorAll('[data-err]').forEach((el) => (el.textContent = errors[el.dataset.err] || ''));
  form.querySelectorAll('[name]').forEach((el) => el.setAttribute('aria-invalid', String(Boolean(errors[el.name]))));
};

const when = (value) => formatDate(value) || '—';

// ── login ───────────────────────────────────────────────────
function viewLogin(message = '') {
  root.innerHTML = `
  <main class="login">
    <form class="login__card" data-login novalidate>
      <p class="label">Private area</p>
      <h1 class="login__title">Admin sign in</h1>
      ${message ? `<p class="login__msg" role="alert">${message}</p>` : ''}
      <div class="field"><label for="l-email">Email</label><input id="l-email" name="email" type="email" autocomplete="username" required></div>
      <div class="field"><label for="l-pass">Password</label><input id="l-pass" name="password" type="password" autocomplete="current-password" required></div>
      <button class="btn btn--ink" type="submit">Sign in</button>
      <button class="btn btn--line" type="button" data-google>Continue with Google</button>
      <p class="login__hint">Only the site owner can use this area. <a href="index.html">Back to site</a></p>
    </form>
  </main>`;
}

function viewDenied(user) {
  const wrongAccount = !user.email || user.email.toLowerCase() !== api.adminEmail;
  root.innerHTML = `
  <main class="login"><div class="login__card">
    <p class="label">Not authorised</p>
    <h1 class="login__title">${wrongAccount ? 'This account is not the site owner' : 'Verify your email first'}</h1>
    <p>${wrongAccount
      ? `You are signed in as <strong>${esc(user.email || 'unknown')}</strong>. Sign in with the owner account instead.`
      : 'The security rules only trust verified email addresses. Verify this one, or sign in with Google (which is verified automatically).'}</p>
    ${wrongAccount ? '' : '<button class="btn btn--ink" type="button" data-verify>Send verification email</button>'}
    <button class="btn btn--line" type="button" data-logout>Sign out</button>
  </div></main>`;
}

// ── shell ───────────────────────────────────────────────────
function viewShell() {
  root.innerHTML = `
  <div class="admin">
    <aside class="admin__side">
      <a class="logo" href="index.html">M<span class="logo__dot">.</span>Umer</a>
      <nav aria-label="Admin">${TABS.map(([key, label]) => `<button type="button" class="admin__tab" data-tab="${key}">${label}</button>`).join('')}</nav>
      <div class="admin__foot">
        <p class="label">${esc(state.user.email)}</p>
        <a class="link-arrow" href="index.html">View site</a>
        <button type="button" class="btn btn--line btn--sm" data-logout>Sign out</button>
      </div>
    </aside>
    <main class="admin__main" id="admin-main" tabindex="-1"></main>
  </div>`;
  go(state.tab);
}

function go(tab) {
  state.tab = tab;
  state.editor?.destroy();
  state.editor = null;
  root.querySelectorAll('[data-tab]').forEach((b) => {
    const on = b.dataset.tab === tab;
    b.classList.toggle('is-active', on);
    if (on) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  const main = document.getElementById('admin-main');
  main.innerHTML = '<p class="admin__loading">Loading…</p>';
  const views = {
    overview: viewOverview, blog: viewBlog, projects: () => viewCrud('projects'), skills: () => viewCrud('skills'),
    experiences: () => viewCrud('experiences'), now: viewNow, availability: viewAvailability, seo: viewSeo, messages: viewMessages, comments: viewComments,
  };
  Promise.resolve(views[tab](main)).catch((error) => {
    console.error(error);
    main.innerHTML = `<p class="admin__error" role="alert">${esc(explain(error))}</p>`;
  });
}

// ── overview ────────────────────────────────────────────────
async function viewOverview(main) {
  const [posts, projects, skills, messages] = await Promise.all([
    api.listAll('blog_posts'), api.listAll('projects'), api.listAll('skills'), api.listAll('contact_messages'),
  ]);
  const published = posts.filter((p) => p.published).length;
  const unread = messages.filter((m) => !m.read).length;
  const stats = [
    ['Posts', posts.length, `${published} published · ${posts.length - published} drafts`],
    ['Projects', projects.length, 'in the database'],
    ['Skill groups', skills.length, 'in the database'],
    ['Messages', messages.length, `${unread} unread`],
  ];
  main.innerHTML = `
    <header class="admin__head"><h1>Overview</h1></header>
    <div class="stats">${list(stats, ([label, n, note]) => `<div class="stat"><p class="label">${label}</p><p class="stat__n">${n}</p><p class="stat__note">${esc(note)}</p></div>`)}</div>
    <section class="panel">
      <h2>Fill the database from your portfolio</h2>
      <p>Writes your projects, skill groups, education and the built-in blog posts (from <code>src/data/content.js</code> and <code>src/data/posts.js</code>) into Firestore. Existing documents with the same ids are overwritten, so run it once on a fresh database.</p>
      <button type="button" class="btn btn--ink" data-seed>Seed database</button>
    </section>`;
}

// ── blog ────────────────────────────────────────────────────
async function viewBlog(main) {
  const posts = (await api.listAll('blog_posts')).sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0));
  main.innerHTML = `
    <header class="admin__head"><h1>Blog</h1><button type="button" class="btn btn--ink btn--sm" data-new-post>New post</button></header>
    ${posts.length ? `<div class="table-wrap"><table class="table">
      <thead><tr><th>Title</th><th>Status</th><th>Views</th><th>Created</th><th><span class="sr-only">Actions</span></th></tr></thead>
      <tbody>${list(posts, (p) => `<tr>
        <td><strong>${esc(p.title)}</strong><br><span class="label">/${esc(p.slug)}</span></td>
        <td><span class="pill ${p.published ? 'pill--on' : ''}">${p.published ? 'Published' : 'Draft'}</span></td>
        <td>${p.views ?? 0}</td><td>${esc(when(p.createdAt))}</td>
        <td class="table__actions">
          <button type="button" class="link-btn" data-edit-post="${esc(p.id)}">Edit</button>
          <button type="button" class="link-btn" data-toggle-post="${esc(p.id)}" data-to="${p.published ? 'draft' : 'publish'}">${p.published ? 'Unpublish' : 'Publish'}</button>
          <button type="button" class="link-btn link-btn--danger" data-delete-post="${esc(p.id)}">Delete</button>
        </td></tr>`)}</tbody></table></div>` : '<p class="panel">No posts yet. Create the first one.</p>'}`;
  state.posts = posts;
}

function viewPostForm(post = null) {
  const main = document.getElementById('admin-main');
  state.editor?.destroy();
  main.innerHTML = `
  <header class="admin__head"><h1>${post ? 'Edit post' : 'New post'}</h1><button type="button" class="btn btn--line btn--sm" data-tab="blog">Back to posts</button></header>
  <form class="form" data-post-form="${post ? esc(post.id) : ''}" novalidate>
    <div class="field"><label for="p-title">Title</label><input id="p-title" name="title" maxlength="140" value="${esc(post?.title || '')}" required><p class="field__error" data-err="title"></p></div>
    <div class="field"><label for="p-subtitle">Subtitle (one line under the title)</label><input id="p-subtitle" name="subtitle" maxlength="200" value="${esc(post?.subtitle || '')}"><p class="field__error" data-err="subtitle"></p></div>
    <div class="field"><label for="p-slug">Slug (the address of the post)</label><input id="p-slug" name="slug" maxlength="80" value="${esc(post?.slug || '')}" required><p class="field__error" data-err="slug"></p></div>
    <div class="field"><label for="p-excerpt">Excerpt (leave empty to generate one)</label><textarea id="p-excerpt" name="excerpt" rows="2" maxlength="300">${esc(post?.excerpt || '')}</textarea><p class="field__error" data-err="excerpt"></p></div>
    <div class="field"><label for="p-category">Category (one per post; used for the blog filter)</label><input id="p-category" name="category" maxlength="40" list="p-category-list" value="${esc(post?.category || '')}"><datalist id="p-category-list">${list([...new Set((state.posts || []).map((p) => p.category).filter(Boolean))], (c) => `<option value="${esc(c)}">`)}</datalist><p class="field__error" data-err="category"></p></div>
    <div class="field"><label for="p-tags">Tags (comma separated)</label><input id="p-tags" name="tags" value="${esc((post?.tags || []).join(', '))}"><p class="field__error" data-err="tags"></p></div>
    <div class="field">
      <label for="p-cover">Thumbnail (cover image) URL</label>
      <div class="inline"><input id="p-cover" name="coverImage" value="${esc(post?.coverImage || '')}" placeholder="https://… or upload →"><button type="button" class="btn btn--line btn--sm" data-upload-cover>Upload</button></div>
      <input type="file" accept="image/*" hidden data-cover-file>
      <p class="field__error" data-err="coverImage"></p>
      <p class="field__hint">Shown on the blog card and at the top of the post. Use a 1200×630 image. If you leave it empty, the first video's thumbnail is used.</p>
      ${post?.coverImage ? `<img class="cover-preview" src="${esc(thumbnail(post.coverImage.startsWith('http') ? post.coverImage : `/${post.coverImage}`, { width: 480, height: 252 }))}" alt="Current thumbnail">` : ''}
    </div>
    <div class="field">
      <label for="p-videos">Video guides (one per line: a link, or link | title)</label>
      <div class="inline"><textarea id="p-videos" name="videos" rows="3" placeholder="https://www.youtube.com/watch?v=… | What this video explains">${esc(formatVideoLines(post?.videos))}</textarea><button type="button" class="btn btn--line btn--sm" data-upload-video>Upload video</button></div>
      <input type="file" accept="video/*" hidden data-video-file>
      <p class="field__error" data-err="videos"></p>
    </div>
    <div class="field">
      <label for="p-resources">Further reading: external references (one per line: https link | title)</label>
      <textarea id="p-resources" name="resources" rows="3" placeholder="https://developer.mozilla.org/… | MDN: the topic">${esc(formatResourceLines(post?.resources))}</textarea>
      <p class="field__error" data-err="resources"></p>
    </div>
    <div class="field"><span class="field__label">Content</span><div class="editor" data-editor></div><p class="field__error" data-err="content"></p></div>
    <label class="check"><input type="checkbox" name="published"${post?.published ? ' checked' : ''}> Published (visible on the public blog)</label>
    <div class="form__actions"><button class="btn btn--ink" type="submit">Save post</button></div>
  </form>`;
  state.editor = createEditor(main.querySelector('[data-editor]'), {
    content: post?.content || '',
    upload: (file) => api.uploadImage(file, 'blog'),
    onError: (message) => toast(message, 'error', 6000),
  });
}

async function submitPost(form) {
  const id = form.dataset.postForm || null;
  const raw = Object.fromEntries(new FormData(form));
  const content = state.editor.isEmpty() ? '' : state.editor.getHTML();
  const data = {
    title: raw.title, subtitle: raw.subtitle || '', category: raw.category || '', slug: raw.slug || slugify(raw.title), excerpt: raw.excerpt || makeExcerpt(content),
    content, coverImage: raw.coverImage || '', videos: parseVideoLines(raw.videos), resources: parseResourceLines(raw.resources), tags: parseCsv(raw.tags || ''), published: form.elements.published.checked,
  };
  const result = postSchema.safeParse(data);
  if (!result.success) {
    showErrors(form, fieldErrors(result.error));
    return toast('Please fix the highlighted fields.', 'error');
  }
  showErrors(form, {});
  const saved = await act(() => api.savePost(id, { ...result.data, readingTime: readingTime(content) }), 'Post saved.');
  if (saved) go('blog');
}

// ── generic CRUD (projects, skills, education) ─────────────
const CRUD = {
  projects: {
    title: 'Projects', schema: projectSchema, item: (d) => d.title, sub: (d) => `${d.kind || d.category || ''} · order ${d.displayOrder ?? 0}`,
    fields: [
      ['title', 'Title', 'text'], ['slug', 'Slug (built-in projects use edutrack, algovisualizer, allocator)', 'text'],
      ['category', 'Category (used for filters, e.g. C++)', 'text'], ['kind', 'Kind (e.g. C++ · OOP)', 'text'], ['status', 'Status', 'text'],
      ['summary', 'Summary', 'textarea'], ['problem', 'Problem', 'textarea'], ['details', 'Implementation details (one per line)', 'lines'],
      ['features', 'Key features (one per line)', 'lines'], ['process', 'Development process', 'textarea'],
      ['challenges', 'Challenges and solutions (one per line: challenge | solution)', 'pairs'],
      ['lessons', 'What I learned (one lesson per line)', 'lines'],
      ['outcome', 'Outcome', 'textarea'], ['techStack', 'Tech stack (comma separated)', 'csv'], ['imageUrl', 'Thumbnail image URL', 'text'],
      ['screenshots', 'Screenshots (one per line: image link | alt text describing it)', 'shots'], ['demoVideo', 'Demo video link (YouTube, Vimeo or an https video file)', 'text'],
      ['liveUrl', 'Live URL', 'text'], ['githubUrl', 'GitHub URL', 'text'], ['featured', 'Featured', 'check'], ['displayOrder', 'Display order', 'number'],
    ],
    blank: { status: 'Concept project', displayOrder: 10 },
  },
  skills: {
    title: 'Skills', schema: skillSchema, item: (d) => d.group, sub: (d) => `${d.level} · ${(d.items || []).join(', ')}`,
    fields: [
      ['group', 'Group name', 'text'], ['level', 'Level', ['practiced', 'learning', 'exploring']], ['note', 'Short note', 'text'],
      ['items', 'Items (comma separated)', 'csv'], ['displayOrder', 'Display order', 'number'],
    ],
    blank: { level: 'learning', displayOrder: 10 },
  },
  experiences: {
    title: 'Education & recognition', schema: experienceSchema, item: (d) => d.title, sub: (d) => `${d.kind} · ${d.place || ''}`,
    fields: [
      ['kind', 'Kind', ['education', 'recognition']], ['title', 'Title', 'text'], ['place', 'Place', 'text'],
      ['period', 'Period (e.g. 2026 — 2030)', 'text'], ['note', 'Note / label (e.g. Expected, Distinction)', 'text'],
      ['text', 'Description', 'textarea'], ['displayOrder', 'Display order', 'number'],
    ],
    blank: { kind: 'education', displayOrder: 10 },
  },
};

async function viewCrud(name) {
  const cfg = CRUD[name];
  const items = (await api.listAll(name)).filter((d) => !['now', 'availability', 'seo'].includes(d.kind)).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  state.items = items;
  document.getElementById('admin-main').innerHTML = `
    <header class="admin__head"><h1>${cfg.title}</h1><button type="button" class="btn btn--ink btn--sm" data-new-item="${name}">Add new</button></header>
    ${items.length ? `<ul class="rows">${list(items, (d) => `<li class="rows__item">
      <div><strong>${esc(cfg.item(d))}</strong><p class="rows__sub">${esc(cfg.sub(d))}</p></div>
      <div class="table__actions">
        <button type="button" class="link-btn" data-edit-item="${name}" data-id="${esc(d.id)}">Edit</button>
        <button type="button" class="link-btn link-btn--danger" data-delete-item="${name}" data-id="${esc(d.id)}">Delete</button>
      </div></li>`)}</ul>` : '<p class="panel">Nothing here yet. Use “Add new”, or seed the database from the Overview tab.</p>'}`;
}

const toFieldValue = (type, value) => {
  if (type === 'shots') return formatScreenshotLines(value);
  if (type === 'pairs') return formatChallengeLines(value);
  if (type === 'csv') return (value || []).join(', ');
  if (type === 'lines') return (value || []).join('\n');
  return value ?? '';
};

function viewCrudForm(name, doc = null) {
  const cfg = CRUD[name];
  const values = { ...cfg.blank, ...(doc || {}) };
  const input = ([key, label, type]) => {
    const v = toFieldValue(type, values[key]);
    const id = `f-${key}`;
    let control;
    if (type === 'shots') control = `<div class="inline"><textarea id="${id}" name="${key}" rows="4" placeholder="https://… | Home screen of the app">${esc(v)}</textarea><button type="button" class="btn btn--line btn--sm" data-upload-shot>Upload image</button></div><input type="file" accept="image/*" hidden data-shot-file>`;
    else if (type === 'textarea' || type === 'lines' || type === 'pairs') control = `<textarea id="${id}" name="${key}" rows="${type === 'lines' || type === 'pairs' ? 5 : 3}">${esc(v)}</textarea>`;
    else if (Array.isArray(type)) control = `<select id="${id}" name="${key}">${type.map((o) => `<option${o === v ? ' selected' : ''}>${o}</option>`).join('')}</select>`;
    else if (type === 'check') return `<label class="check"><input type="checkbox" name="${key}"${values[key] ? ' checked' : ''}> ${label}</label>`;
    else control = `<input id="${id}" name="${key}" type="${type === 'number' ? 'number' : 'text'}" value="${esc(v)}">`;
    return `<div class="field"><label for="${id}">${label}</label>${control}<p class="field__error" data-err="${key}"></p></div>`;
  };
  document.getElementById('admin-main').innerHTML = `
    <header class="admin__head"><h1>${doc ? 'Edit' : 'Add'} — ${cfg.title}</h1><button type="button" class="btn btn--line btn--sm" data-tab="${name}">Back</button></header>
    <form class="form" data-crud-form="${name}" data-id="${doc ? esc(doc.id) : ''}" novalidate>
      ${cfg.fields.map(input).join('')}
      <div class="form__actions"><button class="btn btn--ink" type="submit">Save</button></div>
    </form>`;
}

async function submitCrud(form) {
  const name = form.dataset.crudForm;
  const cfg = CRUD[name];
  const raw = Object.fromEntries(new FormData(form));
  const data = {};
  cfg.fields.forEach(([key, , type]) => {
    if (type === 'shots') data[key] = parseScreenshotLines(raw[key] || '');
    else if (type === 'pairs') data[key] = parseChallengeLines(raw[key] || '');
    else if (type === 'csv') data[key] = parseCsv(raw[key] || '');
    else if (type === 'lines') data[key] = parseLines(raw[key] || '');
    else if (type === 'check') data[key] = form.elements[key].checked;
    else data[key] = raw[key] ?? '';
  });
  if (name === 'projects' && !data.slug) data.slug = slugify(data.title);
  const result = cfg.schema.safeParse(data);
  if (!result.success) {
    showErrors(form, fieldErrors(result.error));
    return toast('Please fix the highlighted fields.', 'error');
  }
  showErrors(form, {});
  const id = form.dataset.id || null;
  const saved = await act(() => api.saveDoc(name, id, result.data), 'Saved.');
  if (saved) go(name);
}

// ── "Now" section ───────────────────────────────────────────
// One document (experiences/now). The security rules already let only the owner write to `experiences`.
async function viewNow(main) {
  const saved = (await api.listAll('experiences')).find((d) => d.id === NOW_DOC_ID);
  const current = cleanNow(saved || nowDefault);
  main.innerHTML = `
    <header class="admin__head"><h1>Now</h1></header>
    <p class="panel">What you are building and learning this month. It shows in the “Now” section of the home page. Visitors see a change as soon as you save; search engines see it after the next deploy. Leave both lists empty to hide the section.${saved ? '' : ' You have not saved anything yet, so the built-in text is shown below.'}</p>
    <form class="form" data-now-form novalidate>
      <div class="field"><label for="n-month">Month this was last updated</label><input id="n-month" name="month" type="month" value="${esc(current.month)}" placeholder="2026-11"><p class="field__error" data-err="month"></p></div>
      <div class="field"><label for="n-building">Building (one per line, at most 5)</label><textarea id="n-building" name="building" rows="5">${esc(current.building.join('\n'))}</textarea><p class="field__error" data-err="building"></p></div>
      <div class="field"><label for="n-learning">Learning (one per line, at most 5)</label><textarea id="n-learning" name="learning" rows="5">${esc(current.learning.join('\n'))}</textarea><p class="field__error" data-err="learning"></p></div>
      <div class="field"><label for="n-note">Short note (optional)</label><input id="n-note" name="note" maxlength="200" value="${esc(current.note)}"><p class="field__error" data-err="note"></p></div>
      <div class="form__actions"><button class="btn btn--ink" type="submit">Save</button></div>
    </form>`;
}

async function submitNow(form) {
  const raw = Object.fromEntries(new FormData(form));
  const data = { month: raw.month || '', building: parseLines(raw.building || ''), learning: parseLines(raw.learning || ''), note: raw.note || '' };
  const result = nowSchema.safeParse(data);
  if (!result.success) {
    showErrors(form, fieldErrors(result.error));
    return toast('Please fix the highlighted fields.', 'error');
  }
  showErrors(form, {});
  await act(() => api.saveDoc('experiences', NOW_DOC_ID, { kind: 'now', ...result.data }), 'Saved. Visitors see it now; search engines see it after the next deploy.');
}

// ── SEO: the home page's search-result title and description ──
// One document (experiences/seo). The security rules already let only the owner write to `experiences`.
// Visitors' browsers pick it up at once; search engines read it from the page HTML, so it needs a new deploy.
const seoPreview = (title, description) => `
  <p class="rows__sub">How it can look in Google (the real result may differ):</p>
  <div class="panel" data-seo-preview aria-live="polite">
    <p style="color:var(--accent-text);font-size:1.15rem;margin:0">${esc(title)}</p>
    <p style="color:var(--fg-muted);font-size:.85rem;margin:.1rem 0 .4rem">your-site.com</p>
    <p style="margin:0;font-size:.9rem">${esc(description)}</p>
  </div>`;

async function viewSeo(main) {
  const saved = (await api.listAll('experiences')).find((d) => d.id === SEO_DOC_ID);
  const own = cleanSeo(saved);
  const shown = resolveSeo(saved, HOME_SEO);
  main.innerHTML = `
    <header class="admin__head"><h1>SEO</h1></header>
    <p class="panel">The title and description Google shows for your home page. Put your full name near the start of the title (for example “Muhammad Umer Rizwan — Software Developer in Karachi”) and write the description for a person, not a robot. Leave a box empty to use the built-in text. Search engines see a change after the next deploy.${saved ? '' : ' You have not saved anything yet, so the built-in text is shown below.'}</p>
    <form class="form" data-seo-form novalidate>
      <div class="field"><label for="s-title">Page title (up to ${TITLE_MAX} characters)</label><input id="s-title" name="title" maxlength="${TITLE_MAX}" value="${esc(own.title)}" placeholder="${esc(HOME_SEO.title)}"><p class="rows__sub" data-count="title">${shown.title.length}/${TITLE_MAX}</p><p class="field__error" data-err="title"></p></div>
      <div class="field"><label for="s-desc">Description (up to ${DESCRIPTION_MAX} characters)</label><textarea id="s-desc" name="description" rows="3" maxlength="${DESCRIPTION_MAX}" placeholder="${esc(HOME_SEO.description)}">${esc(own.description)}</textarea><p class="rows__sub" data-count="description">${shown.description.length}/${DESCRIPTION_MAX}</p><p class="field__error" data-err="description"></p></div>
      <div data-seo-slot>${seoPreview(shown.title, shown.description)}</div>
      <div class="form__actions"><button class="btn btn--ink" type="submit">Save</button></div>
    </form>`;
  // Update the counters and the preview while typing.
  const form = main.querySelector('[data-seo-form]');
  form.addEventListener('input', () => {
    const now = resolveSeo({ title: form.elements.title.value, description: form.elements.description.value }, HOME_SEO);
    form.querySelector('[data-count="title"]').textContent = `${form.elements.title.value.trim().length || now.title.length}/${TITLE_MAX}`;
    form.querySelector('[data-count="description"]').textContent = `${form.elements.description.value.trim().length || now.description.length}/${DESCRIPTION_MAX}`;
    form.querySelector('[data-seo-slot]').innerHTML = seoPreview(now.title, now.description);
  });
}

async function submitSeo(form) {
  const result = seoSchema.safeParse({ title: form.elements.title.value, description: form.elements.description.value });
  if (!result.success) {
    showErrors(form, fieldErrors(result.error));
    return toast('Please fix the highlighted fields.', 'error');
  }
  showErrors(form, {});
  await act(() => api.saveDoc('experiences', SEO_DOC_ID, { kind: 'seo', ...result.data }), 'Saved. Search engines see it after the next deploy.');
}

// ── Availability badge ──────────────────────────────────────
// One document (experiences/availability). The security rules already let only the owner write to `experiences`.
async function viewAvailability(main) {
  const saved = (await api.listAll('experiences')).find((d) => d.id === AVAILABILITY_DOC_ID);
  const current = cleanAvailability(saved || availabilityDefault);
  main.innerHTML = `
    <header class="admin__head"><h1>Availability</h1></header>
    <p class="panel">The badge at the top of your home page. Switch it off when you are no longer looking (for example after you accept an internship). Visitors see a change as soon as you save.${saved ? '' : ' You have not saved anything yet, so the built-in setting is shown below.'}</p>
    <form class="form" data-availability-form novalidate>
      <label class="check"><input type="checkbox" name="open"${current.open ? ' checked' : ''}> Open to internships (show the green badge)</label>
      <div class="field"><label for="a-text">Your own words (optional, 40 characters at most)</label><input id="a-text" name="text" maxlength="40" value="${esc(current.text)}" placeholder="Leave empty for the standard words"><p class="field__error" data-err="text"></p></div>
      <p class="rows__sub">Standard words: “Open to internships” when it is on, “Not taking internships right now” when it is off.</p>
      <p class="rows__sub" data-availability-preview>Badge now reads: <strong>${esc(availabilityLabel(current))}</strong></p>
      <div class="form__actions"><button class="btn btn--ink" type="submit">Save</button></div>
    </form>`;
}

async function submitAvailability(form) {
  const data = { open: form.elements.open.checked, text: form.elements.text.value };
  const result = availabilitySchema.safeParse(data);
  if (!result.success) {
    showErrors(form, fieldErrors(result.error));
    return toast('Please fix the highlighted fields.', 'error');
  }
  showErrors(form, {});
  const saved = await act(() => api.saveDoc('experiences', AVAILABILITY_DOC_ID, { kind: 'availability', ...result.data }), 'Saved. Visitors see the new badge now.');
  if (saved) form.querySelector('[data-availability-preview]').innerHTML = `Badge now reads: <strong>${esc(availabilityLabel(result.data))}</strong>`;
}

// ── messages & comments ─────────────────────────────────────
async function viewMessages(main) {
  const msgs = (await api.listAll('contact_messages')).sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0));
  state.messages = msgs;
  main.innerHTML = `<header class="admin__head"><h1>Messages</h1></header>
  ${msgs.length ? `<ul class="rows">${list(msgs, (m) => `<li class="rows__item rows__item--col${m.read ? '' : ' is-unread'}" data-msg="${esc(m.id)}">
    <div class="msg__top"><strong>${esc(m.name)}</strong> <a href="mailto:${esc(m.email)}">${esc(m.email)}</a>${suggestEmail(m.email) ? ` <span class="pill" title="This address may be mistyped">Check address</span>` : ''} <span class="label">${esc(when(m.createdAt))}</span>${m.read ? '' : ' <span class="pill pill--on">New</span>'}${m.replies?.length ? ' <span class="pill">Replied</span>' : ''}</div>
    ${m.subject ? `<p class="rows__sub">${esc(m.subject)}</p>` : ''}
    ${suggestEmail(m.email) ? `<p class="rows__sub" role="note">This address may be mistyped. Did you mean <strong>${esc(suggestEmail(m.email))}</strong>? A reply to a wrong address will bounce into your Gmail inbox.</p>` : ''}
    <p class="msg__body">${esc(m.message)}</p>
    ${list(m.replies || [], (r) => `<blockquote class="msg__reply"><span class="label">You replied ${esc(formatDate(r.sentAt))}</span><br>${esc(r.text)}</blockquote>`)}
    <div class="table__actions">
      <button type="button" class="link-btn" data-reply-open="${esc(m.id)}">Reply</button>
      <button type="button" class="link-btn" data-read="${esc(m.id)}" data-to="${m.read ? 'unread' : 'read'}">Mark ${m.read ? 'unread' : 'read'}</button>
      <button type="button" class="link-btn link-btn--danger" data-delete-msg="${esc(m.id)}">Delete</button>
    </div></li>`)}</ul>` : '<p class="panel">No messages yet.</p>'}`;
}

function openReplyForm(id) {
  const item = document.querySelector(`[data-msg="${CSS.escape(id)}"]`);
  if (!item || item.querySelector('[data-reply-form]')) return item?.querySelector('[data-reply-form] textarea')?.focus();
  const m = state.messages.find((x) => x.id === id);
  item.insertAdjacentHTML('beforeend', `
    <form class="form reply" data-reply-form="${esc(id)}" novalidate>
      <label for="r-${esc(id)}">Reply to ${esc(m.name)} &lt;${esc(m.email)}&gt;</label>
      <textarea id="r-${esc(id)}" name="text" rows="5" maxlength="5000" required placeholder="Write your reply. It is sent by email from the site."></textarea>
      <div class="form__actions"><button class="btn btn--ink btn--sm" type="submit">Send reply</button><button class="btn btn--line btn--sm" type="button" data-reply-cancel>Cancel</button></div>
    </form>`);
  item.querySelector('textarea').focus();
}

async function viewComments(main) {
  const comments = (await api.listComments()).sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0));
  state.comments = comments;
  main.innerHTML = `<header class="admin__head"><h1>Comments</h1></header>
  ${comments.length ? `<ul class="rows">${list(comments, (c, i) => `<li class="rows__item">
    <div><strong>${esc(c.name)}</strong> <span class="label">${esc(when(c.createdAt))} · post ${esc(c._path.split('/')[1])}</span><p class="msg__body">${esc(c.content)}</p></div>
    <button type="button" class="link-btn link-btn--danger" data-delete-comment="${i}">Delete</button></li>`)}</ul>` : '<p class="panel">No comments yet.</p>'}`;
}

// ── events ──────────────────────────────────────────────────
root.addEventListener('click', async (event) => {
  const t = event.target.closest('button, a');
  if (!t) return;
  const d = t.dataset;
  const confirmed = (text) => window.confirm(text);

  if (d.tab) return go(d.tab);
  if ('logout' in d) return act(() => api.logout());
  if ('verify' in d) return act(() => api.sendVerification(), 'Verification email sent. Open it, then reload this page.');
  if ('google' in d) return act(() => api.loginWithGoogle());
  if ('seed' in d) {
    if (!confirmed('Write the portfolio content into Firestore? Documents with the same ids will be overwritten.')) return;
    t.disabled = true;
    const count = await act(() => api.seedDatabase(), 'Database seeded.');
    t.disabled = false;
    if (count) toast(`${count} documents written.`, 'info');
    return go('overview');
  }
  if ('newPost' in d) return viewPostForm();
  if (d.editPost) return viewPostForm(state.posts.find((p) => p.id === d.editPost));
  if (d.togglePost) {
    await act(() => api.setPublished(d.togglePost, d.to === 'publish'), d.to === 'publish' ? 'Post published.' : 'Post moved to drafts.');
    return go('blog');
  }
  if (d.deletePost) {
    if (!confirmed('Delete this post permanently?')) return;
    await act(() => api.removeDoc('blog_posts', d.deletePost), 'Post deleted.');
    return go('blog');
  }
  if ('uploadCover' in d) return document.querySelector('[data-cover-file]').click();
  if ('newItem' in d) return viewCrudForm(d.newItem);
  if (d.editItem) return viewCrudForm(d.editItem, state.items.find((i) => i.id === d.id));
  if (d.deleteItem) {
    if (!confirmed('Delete this entry permanently?')) return;
    await act(() => api.removeDoc(d.deleteItem, d.id), 'Deleted.');
    return go(d.deleteItem);
  }
  if (d.replyOpen) return openReplyForm(d.replyOpen);
  if ('replyCancel' in d) return t.closest('[data-reply-form]').remove();
  if ('uploadVideo' in d) return document.querySelector('[data-video-file]').click();
  if ('uploadShot' in d) return document.querySelector('[data-shot-file]').click();
  if (d.read) {
    await act(() => api.setMessageRead(d.read, d.to === 'read'));
    return go('messages');
  }
  if (d.deleteMsg) {
    if (!confirmed('Delete this message permanently?')) return;
    await act(() => api.removeDoc('contact_messages', d.deleteMsg), 'Message deleted.');
    return go('messages');
  }
  if (d.deleteComment) {
    if (!confirmed('Delete this comment permanently?')) return;
    await act(() => api.removeComment(state.comments[Number(d.deleteComment)]._path), 'Comment deleted.');
    return go('comments');
  }
});

root.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    if (form.matches('[data-login]')) {
      const { email, password } = Object.fromEntries(new FormData(form));
      const ok = await act(() => api.loginWithEmail(email, password));
      if (ok === undefined) viewLogin('Sign in failed. Check your details and try again.');
    } else if (form.matches('[data-reply-form]')) {
      const text = form.elements.text.value.trim();
      if (text.length < 2) return toast('Write a reply first.', 'error');
      const message = state.messages.find((m) => m.id === form.dataset.replyForm);
      const sent = await act(async () => { await api.replyToMessage(message, text); return true; }, 'Reply sent by email.');
      if (sent) go('messages');
    } else if (form.matches('[data-post-form]')) await submitPost(form);
    else if (form.matches('[data-crud-form]')) await submitCrud(form);
    else if (form.matches('[data-now-form]')) await submitNow(form);
    else if (form.matches('[data-availability-form]')) await submitAvailability(form);
    else if (form.matches('[data-seo-form]')) await submitSeo(form);
  } finally {
    button.disabled = false;
  }
});

root.addEventListener('change', async (event) => {
  if (event.target.matches('[data-shot-file]')) {
    const [image] = event.target.files;
    event.target.value = '';
    if (!image) return;
    toast('Uploading image…', 'info');
    const link = await act(() => api.uploadImage(image, 'projects'), 'Image uploaded. Add a short description after the | so it has alt text.');
    if (link) {
      const box = document.getElementById('f-screenshots');
      box.value = [box.value.trim(), `${link} | `].filter(Boolean).join('\n');
      box.focus();
    }
    return;
  }
  if (event.target.matches('[data-video-file]')) {
    const [video] = event.target.files;
    event.target.value = '';
    if (!video) return;
    toast('Uploading video…', 'info');
    const link = await act(() => api.uploadVideo(video), 'Video uploaded and added to the list.');
    if (link) {
      const box = document.getElementById('p-videos');
      box.value = [box.value.trim(), `${link} | `].filter(Boolean).join('\n');
      box.focus(); // the title after the | is optional: type one, or delete the bar
    }
    return;
  }
  if (!event.target.matches('[data-cover-file]')) return;
  const [file] = event.target.files;
  event.target.value = '';
  if (!file) return;
  const url = await act(() => api.uploadImage(file, 'blog'), 'Image uploaded.');
  if (url) document.getElementById('p-cover').value = url;
});

root.addEventListener('input', (event) => {
  // Suggest a slug from the title until the owner edits the slug by hand.
  const form = event.target.closest('[data-post-form]');
  if (!form || event.target.name !== 'title') return;
  const slug = form.elements.slug;
  if (!slug.dataset.touched && !form.dataset.postForm) slug.value = slugify(event.target.value);
});
root.addEventListener('input', (event) => {
  if (event.target.name === 'slug') event.target.dataset.touched = '1';
});

// ── start ───────────────────────────────────────────────────
if (!api.firebaseReady) {
  root.innerHTML = '<main class="login"><div class="login__card"><h1 class="login__title">Firebase is not configured</h1><p>Add the VITE_FIREBASE_* values to <code>.env</code> and restart the dev server.</p></div></main>';
} else {
  viewLogin();
  api.watchAuth((user) => {
    state.user = user;
    if (!user) return viewLogin();
    if (!api.isAdminUser(user)) return viewDenied(user);
    viewShell();
  });
}
