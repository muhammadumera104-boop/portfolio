// Built-in blog posts. They show on /blog.html while Firestore is empty or unreachable, and the admin
// "Seed database" button copies them into Firestore so they can be edited there. Once Firestore has
// published posts, those take over and these are no longer shown.
//
// They are explainers based on the projects on this site. Edit the wording so it sounds like you.
//
// gallery holds real screenshots shown under the post, each with a caption. coverImage is the post thumbnail (a file in public/images/blog/ or a Cloudinary URL). videos are the
// "Watch & learn" guides shown under the post and as the card badge; each link was checked to exist.

const AUTHOR = 'Muhammad Umer Rizwan';
const DATE = '2026-11-07';

export const builtInPosts = [
  {
    slug: 'how-a-free-list-allocator-works',
    gallery: [
      { src: 'images/projects/allocator-fragmentation.webp', caption: 'Fragmentation: 34304 bytes are free in three holes, but the largest is 16000 bytes, so a 20000-byte request returns NULL.' },
      { src: 'images/projects/allocator-coalescing.webp', caption: 'Coalescing: freeing the middle block merges three holes into 26064 bytes, and the 20000-byte request succeeds.' },
    ],

    subtitle: 'Blocks, a free list, and the merge step that stops memory from fragmenting.',
    category: 'Systems',
    resources: [
      { url: 'https://en.wikipedia.org/wiki/C_dynamic_memory_allocation', title: 'C dynamic memory allocation (Wikipedia)' },
      { url: 'https://en.wikipedia.org/wiki/Fragmentation_(computing)', title: 'Fragmentation in computing (Wikipedia)' },
    ],
    coverImage: 'images/blog/free-list-allocator.jpg',
    videos: [
      { url: 'https://www.youtube.com/watch?v=HPDBOhiKaD8', title: 'The Heap: what does malloc() do? (LiveOverflow)' },
    ],
    title: 'How a free-list allocator works, and why coalescing matters',
    excerpt: 'What happens behind malloc() and free(): blocks, a free list, splitting, and the merge step that stops memory from fragmenting.',
    tags: ['C', 'Systems', 'Memory'],
    content: `
<p>Every time a C program calls <code>malloc()</code>, something has to decide which bytes to hand back. A simple allocator does that with three ideas: a region of memory, a list of free blocks, and a rule for merging them again.</p>
<h2>One region, many blocks</h2>
<p>The allocator starts with one large region and divides it into blocks. Each block begins with a small header that records its size and whether it is free. The memory the program receives is the part right after the header.</p>
<pre><code>struct block {
    size_t size;
    int free;
    struct block *next;
};</code></pre>
<h2>The free list</h2>
<p>Free blocks are linked together in a list. When a program asks for <em>n</em> bytes, the allocator walks the list and takes a block that is big enough. <strong>First fit</strong> takes the first one that works; <strong>best fit</strong> takes the smallest one that works. If the chosen block is much larger than needed, it is split in two: one part is returned and the remainder stays on the list.</p>
<h2>Why coalescing matters</h2>
<p>When a block is freed it goes back on the list. If its neighbours are free too, they should be merged into one larger block. Without that step, memory slowly turns into many tiny free pieces: plenty of free bytes in total, but no single piece big enough for the next request. That is called external fragmentation.</p>
<h2>An experiment to try</h2>
<ul>
  <li>Allocate several small blocks, then free every other one. Ask for a large block. It fails, even though enough memory is free in total.</li>
  <li>Now free the blocks in between. With coalescing, the neighbours merge and the large request succeeds.</li>
</ul>
<p>The <a href="/projects/allocator/">allocator case study</a> has an interactive sketch of exactly this, written in JavaScript, with a choice between first fit and best fit. The original study project is in C.</p>`,
  },
  {
    slug: 'dijkstra-vs-a-star',
    gallery: [
      { src: 'images/projects/algovisualizer-race.gif', caption: 'Dijkstra and A* spreading across the same grid. A* explores 115 cells, Dijkstra 127; both find a path of cost 24.' },
      { src: 'images/projects/algovisualizer-compare.webp', caption: 'BFS goes straight through the mud (18 steps, cost 30); Dijkstra goes around it (24 steps, cost 24).' },
    ],

    subtitle: 'Both find a shortest path. One explores by cost so far, the other adds a guess about the goal.',
    category: 'Algorithms',
    resources: [
      { url: 'https://en.wikipedia.org/wiki/Dijkstra%27s_algorithm', title: 'Dijkstra’s algorithm (Wikipedia)' },
      { url: 'https://en.wikipedia.org/wiki/A*_search_algorithm', title: 'A* search algorithm (Wikipedia)' },
    ],
    coverImage: 'images/blog/dijkstra-vs-a-star.jpg',
    videos: [
      { url: 'https://www.youtube.com/watch?v=ySN5Wnu88nE', title: 'A* (A Star) Search Algorithm (Computerphile)' },
      { url: 'https://www.youtube.com/watch?v=-L-WgKMFuhE', title: 'A* Pathfinding, algorithm explanation (Sebastian Lague)' },
    ],
    title: 'Dijkstra vs A*: seeing what a heuristic saves',
    excerpt: 'Both find a shortest path. The difference is how they choose what to explore next, and how much work the guess saves.',
    tags: ['Python', 'Algorithms', 'Graphs'],
    content: `
<p>Dijkstra's algorithm and A* both find a shortest path on a graph. The difference is how they decide what to explore next.</p>
<h2>Dijkstra: explore by cost so far</h2>
<p>Dijkstra always expands the node with the smallest distance from the start, written <em>g(n)</em>. On an open grid that makes it spread out in every direction like a ripple, including directions that lead away from the goal.</p>
<h2>A*: add a guess about the future</h2>
<p>A* expands the node with the smallest <em>f(n) = g(n) + h(n)</em>, where <em>h(n)</em> estimates the remaining distance to the goal. On a grid where you can move up, down, left and right, a good estimate is the Manhattan distance:</p>
<pre><code>def h(a, b):
    return abs(a[0] - b[0]) + abs(a[1] - b[1])</code></pre>
<h2>When the answer stays correct</h2>
<p>A* still returns a shortest path as long as <em>h</em> never overestimates the true remaining cost. Such a heuristic is called admissible, and Manhattan distance is admissible on a four-direction grid. If <em>h</em> is always 0, A* behaves exactly like Dijkstra.</p>
<h2>What you see when you watch them</h2>
<ul>
  <li>Both return a path of the same length.</li>
  <li>A* usually visits far fewer cells when there is a fairly direct route to the goal.</li>
  <li>Walls that force a long detour shrink the advantage, because the heuristic knows nothing about walls.</li>
</ul>
<p>The pathfinding sketch on the <a href="/projects/algovisualizer/">AlgoVisualizer case study</a> lets you run BFS, Dijkstra and A* on the same maze and compare how many cells each one visits.</p>`,
  },
  {
    slug: 'what-the-database-should-enforce-in-a-role-based-lms',
    gallery: [
      { src: 'images/projects/gu-tech-lms.webp', caption: 'The GU TECH LMS sign-up page: an administrator reviews every registration before a student gets access.' },
      { src: 'images/repos/university-portal.webp', caption: 'The university portal repository that the LMS grew from.' },
    ],

    subtitle: 'Why roles, row-level security and server-side scoring belong in the backend, not the browser.',
    category: 'Security',
    resources: [
      { url: 'https://supabase.com/docs/guides/database/postgres/row-level-security', title: 'Row Level Security (Supabase docs)' },
      { url: 'https://owasp.org/Top10/A01_2021-Broken_Access_Control/', title: 'Broken Access Control (OWASP Top 10)' },
    ],
    coverImage: 'images/blog/role-based-lms.jpg',
    videos: [
      { url: 'https://www.youtube.com/watch?v=sfzubTrNiiU', title: 'How to create RLS policies in Supabase, step by step' },
    ],
    title: 'What the database should enforce in a role-based LMS',
    excerpt: 'Lessons from the GU TECH LMS: roles, row-level security, server-scored quizzes and private files, so the browser is never trusted.',
    tags: ['Supabase', 'Security', 'Full-stack'],
    content: `
<p>A learning management system has three kinds of people with very different powers: admins, teachers and students. The main design question is where those rules live. In the GU TECH LMS the answer is: not in the browser.</p>
<h2>Roles are checked on the server and in the database</h2>
<p>The Express API checks the caller's role on every request. Underneath, Supabase PostgreSQL has row-level security switched on for every table, so even a mistake in the API cannot read rows a user should not see. Two layers means one bug is not enough.</p>
<h2>Quizzes are scored on the server</h2>
<p>If the answers are sent to the browser, they can be read. So the quiz answer keys are kept in a separate private table, and the server marks the attempt. A student gets a score back, never the key.</p>
<h2>Files stay private</h2>
<p>Course materials live in private storage buckets. Downloads use short-lived signed links (60 seconds), and the file type is checked by content rather than by the extension in its name.</p>
<h2>Accounts are not open to the public</h2>
<ul>
  <li>No public sign-up: a student requests an account and stays inactive until an admin approves it.</li>
  <li>Sign-in errors are generic, and repeated failures are rate-limited per address and email.</li>
  <li>Deactivated accounts are rejected on every request, even with a valid token.</li>
</ul>
<h2>Tests protect the rules</h2>
<p>The project has 59 automated API tests that run against an in-memory stand-in for Supabase, so permission rules can be checked on every change.</p>
<p>The project was built with AI assistance. The live site needs an account to sign in, so the walkthrough is in the project's documentation rather than on the public page.</p>`,
  },
  {
    slug: 'building-this-portfolio-static-first-firebase-second',
    subtitle: 'A page that works without a database, with Firestore, rules and an admin dashboard layered on top.',
    category: 'Web Development',
    resources: [
      { url: 'https://firebase.google.com/docs/firestore/security/get-started', title: 'Get started with Firestore Security Rules (Firebase docs)' },
      { url: 'https://vite.dev/guide/', title: 'Getting started (Vite docs)' },
    ],
    coverImage: 'images/blog/static-first-firebase.jpg',
    videos: [
      { url: 'https://www.youtube.com/watch?v=b7PUm7LmAOw', title: 'Firestore Security Rules: how to hack a Firebase app (Fireship)' },
    ],
    title: 'Building this portfolio: static first, Firebase second',
    excerpt: 'Why the site is rendered from one data file at build time, and how Firestore, rules and an admin dashboard were added on top.',
    tags: ['Web', 'Firebase', 'Vite'],
    content: `
<p>This portfolio started as a plain Vite site. All the text, skills and projects live in one file, and a small build step turns that file into HTML. That means the page works without JavaScript and can be read by search engines.</p>
<h2>Adding a database without a rewrite</h2>
<p>I wanted a blog, a contact inbox and an admin page, but I did not want the whole site to depend on a database. So Firebase was added second. When the page loads, it asks Firestore for projects, skills and education. If it gets data, it swaps it in. If it gets nothing, or fails, the visitor still sees the built-in content.</p>
<h2>The rules are the real security</h2>
<p>A Firebase web config is not a secret: it ships in every browser bundle. What protects the data is the rules file.</p>
<ul>
  <li>Visitors can read portfolio content and published posts.</li>
  <li>Visitors can send a contact message or a comment, and the rules check the size of every field.</li>
  <li>A visitor may add exactly one to a post's view counter, and nothing else.</li>
  <li>Everything else needs the owner's verified account.</li>
</ul>
<h2>Small decisions that mattered</h2>
<ul>
  <li>Comments store a name and text only, not an email address, because comments are public.</li>
  <li>Every request has a timeout, because Firestore quietly keeps retrying when it cannot connect.</li>
  <li>Image uploads are optional. Firebase Storage needs a paid plan, so cover images can be pasted as URLs instead.</li>
</ul>
<h2>Tests and checks</h2>
<p>The form rules are written once with Zod and used both in the browser and in the unit tests. A GitHub Actions workflow runs lint, the tests and a build on every push.</p>`,
  },
  {
    slug: 'small-browser-apps-without-a-framework',
    gallery: [
      { src: 'images/projects/attendance.jpg', caption: 'The attendance and timetable app: sign in as a student, teacher or admin.' },
      { src: 'images/projects/taskflow.jpg', caption: 'TaskFlow, a kanban board whose tasks live in IndexedDB.' },
      { src: 'images/projects/calculator.jpg', caption: 'A small calculator, the first of these single-file apps.' },
    ],

    subtitle: 'Plain objects, optional storage, escaped output and accessibility habits from small single-file apps.',
    category: 'Web Development',
    resources: [
      { url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage', title: 'Window.localStorage (MDN)' },
      { url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog', title: 'The dialog element (MDN)' },
      { url: 'https://www.w3.org/WAI/fundamentals/accessibility-intro/', title: 'Introduction to web accessibility (W3C WAI)' },
    ],
    coverImage: 'images/blog/small-browser-apps.jpg',
    videos: [
      { url: 'https://www.youtube.com/watch?v=y51Cv4wnsPw', title: 'Web app tutorial: JavaScript, mobile first, accessibility, persistent data (freeCodeCamp)' },
    ],
    title: 'Notes on building small browser apps without a framework',
    excerpt: 'What building small single-file apps, such as a calculator, an attendance tool and a kanban board, taught me about state, storage and accessibility.',
    tags: ['JavaScript', 'Web', 'Accessibility'],
    content: `
<p>My calculator, the GU TECH attendance page and TaskFlow are each built with plain HTML, CSS and JavaScript, with no framework. Working at that size makes a few habits very visible.</p>
<h2>Keep state in plain objects and render from it</h2>
<p>Each app holds its data in ordinary objects and has one function that draws the screen from them. When something changes, update the object and call the function. It is easier to reason about than patching the page in many places.</p>
<h2>Treat storage as optional</h2>
<p>Most of these apps save progress with <code>localStorage</code> (TaskFlow uses IndexedDB), and every read and write is wrapped in <code>try/catch</code>. Private windows and full storage can make it throw, and the app should keep working anyway.</p>
<pre><code>const save = () => {
  try { localStorage.setItem('key', JSON.stringify(data)); }
  catch (e) { /* storage unavailable: carry on without saving */ }
};</code></pre>
<h2>Escape anything that becomes HTML</h2>
<p>If text from a form or a saved note is inserted with <code>innerHTML</code>, it has to be escaped first.</p>
<h2>Accessibility is mostly small details</h2>
<ul>
  <li>Use real buttons and labels, and keep a visible focus outline.</li>
  <li>Announce changes with <code>role="status"</code> or <code>aria-live</code>, so toasts and form errors are read out.</li>
  <li>Use the native <code>&lt;dialog&gt;</code> element for modals.</li>
  <li>Respect <code>prefers-reduced-motion</code> and <code>prefers-color-scheme</code>.</li>
</ul>
<h2>Be honest about demo data</h2>
<p>The attendance page uses built-in demo accounts and keeps its data in the browser. Saying so on the page, and in the project description, is better than letting a demo pass for a finished product.</p>`,
  },
  {
    slug: 'roles-shops-and-a-khata-ledger-in-shopsphere',
    fromCode: true,
    subtitle: 'One account that can buy and sell, five roles, and a credit ledger for shopkeepers.',
    category: 'Full-stack',
    resources: [
      { url: 'https://github.com/muhammadumera104-boop/shop-sphere', title: 'ShopSphere source code (GitHub)' },
      { url: 'https://www.prisma.io/docs/orm/prisma-schema/data-model/relations', title: 'Relations in Prisma (Prisma docs)' },
      { url: 'https://nextjs.org/docs/app', title: 'The Next.js App Router (Next.js docs)' },
    ],
    coverImage: 'images/blog/shopsphere-marketplace.jpg',
    videos: [
      { url: 'https://www.youtube.com/watch?v=lZPyX0RvKrc', title: 'Build & deploy a production-ready full-stack e-commerce website: Next.js, Stripe, PostgreSQL (EgbonTech)' },
    ],
    title: 'Roles, shops and a khata ledger: lessons from ShopSphere',
    excerpt: 'How I modelled buyers, sellers, delivery partners and admins in one marketplace, and why the rules live on the server.',
    tags: ['Next.js', 'Prisma', 'Full-stack'],
    content: `
<p>ShopSphere is my web technologies final project: a Daraz-style marketplace where many shops sell in one place, with a small credit ledger (a <em>khata</em>) for shopkeepers. It uses Next.js, TypeScript, Prisma and PostgreSQL. This note covers the design decisions that taught me the most.</p>
<h2>One account, two modes</h2>
<p>Instead of separate buyer and seller sign-ups, a single account can buy, and after opening a shop it can also sell. The shop starts as <strong>pending</strong>; an admin approves it before it appears in the marketplace. The roles are guest, buyer, seller, delivery partner and admin.</p>
<h2>Rules belong on the server</h2>
<p>Hiding a button in the page does not stop anyone from sending a request by hand. So the rules about who may edit a product, see an order or approve a shop are checked on the server, and the input is validated with Zod. A smoke script requests every page as every role and checks the status codes, which catches a page that is open to the wrong person.</p>
<h2>A ledger is just careful bookkeeping</h2>
<p>The khata records what a customer owes a shop: an entry when goods are given on credit, and an entry when money is received. The balance is the sum of the entries, never a number that is edited directly, so the history always explains the total.</p>
<h2>What I would do differently</h2>
<ul>
  <li>Write the permission rules down as a table before writing any page.</li>
  <li>Add automated end-to-end tests earlier. The Playwright tests found mistakes that I had not noticed by clicking around.</li>
  <li>Payments are cash on delivery only. Card payments are a separate, larger job.</li>
</ul>
<p>I built this project with AI assistance and then read, ran and tested the code. The source is on GitHub.</p>`,
  },
  {
    slug: 'one-codebase-many-stores-tenant-isolation-in-siteforge',
    fromCode: true,
    subtitle: 'How SiteForge keeps each business’s data apart while serving every store from the same code.',
    category: 'Full-stack',
    resources: [
      { url: 'https://github.com/muhammadumera104-boop/sitekit', title: 'SiteForge source code (GitHub)' },
      { url: 'https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/overview', title: 'Architect multitenant solutions on Azure (Microsoft Learn)' },
      { url: 'https://owasp.org/Top10/A01_2021-Broken_Access_Control/', title: 'Broken Access Control (OWASP Top 10)' },
    ],
    coverImage: 'images/blog/siteforge-multi-tenant.jpg',
    videos: [
      { url: 'https://www.youtube.com/watch?v=7MRugm27CJo', title: 'Tenant isolation and data partitioning (AWS Partner Network)' },
      { url: 'https://www.youtube.com/watch?v=A8_FLPHc4KU', title: 'Designing scalable multi-tenant architectures with PostgreSQL (Postgres Conference)' },
    ],
    title: 'One codebase, many stores: tenant isolation in SiteForge',
    excerpt: 'SiteForge serves many customer websites from one codebase. The hard part is making sure one store can never see another store’s data.',
    tags: ['Multi-tenant', 'MongoDB', 'Security'],
    content: `
<p>SiteForge is a platform where one codebase serves many customer websites, such as restaurants and shops. Each customer is a <strong>tenant</strong> with its own public site, dashboard and staff. Building it made multi-tenancy very concrete for me.</p>
<h2>Shared collections, a tenantId on every record</h2>
<p>All tenants share the same database collections, and every tenant-owned document carries a <code>tenantId</code>. That keeps one codebase and one set of indexes to maintain. The price is that every query must be scoped, so forgetting a filter would leak data.</p>
<h2>Never trust the request for the tenant</h2>
<p>For a logged-in store user, the tenant id comes from the account, not from the request body. A user cannot ask for another store by editing a field. Platform staff can act on a store through a header, and each of those actions is written to an audit log.</p>
<h2>Roles inside a tenant</h2>
<p>One permission matrix decides what each role can do: owner and manager, editor, cashier and vendor. A cashier sees only their branch; a vendor manages only the stock of their own branch. The page receives the user’s permission list from the server and shows only what is allowed, but the server checks again on every request.</p>
<h2>Tests for the dangerous parts</h2>
<p>The automated tests focus on tenant isolation, the permission matrix, reserved addresses and suspended stores. A mistake in those areas would be serious, so they are checked every time.</p>
<h2>What is not built</h2>
<p>Online card payments are not built; checkout is cash on delivery, and a custom role editor is left for later. I built this with AI assistance and I am still learning the architecture behind it.</p>`,
  },
  {
    slug: 'a-phone-companion-that-keeps-your-data-on-the-phone',
    fromCode: true,
    subtitle: 'Privacy rules for MindBridge that a unit test can check, and an app that still works offline.',
    category: 'Web Development',
    resources: [
      { url: 'https://github.com/muhammadumera104-boop/digital-well-being', title: 'MindBridge source code (GitHub)' },
      { url: 'https://web.dev/learn/pwa', title: 'Learn Progressive Web Apps (web.dev)' },
      { url: 'https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API', title: 'Service Worker API (MDN)' },
    ],
    coverImage: 'images/blog/mindbridge-private-by-design.jpg',
    videos: [
      { url: 'https://www.youtube.com/watch?v=sFsRylCQblw', title: 'Progressive Web Apps in 100 seconds: build a PWA from scratch (Fireship)' },
    ],
    title: 'A phone companion that keeps your data on the phone',
    excerpt: 'MindBridge helps students use their phones on purpose. Its privacy promises are rules that the tests enforce.',
    tags: ['PWA', 'Privacy', 'JavaScript'],
    content: `
<p>MindBridge started as a Design Thinking assignment: interviews with students, a ranked list of problems, and ideas to solve them. The prototype turns the ten ideas we kept into one small app: decide how long before you open the phone, get a gentle warning before time is up, wind down at night, and always know where a real person is.</p>
<h2>Privacy as a rule, not a promise</h2>
<p>There is no account, no analytics and no server that could receive anything. Everything is kept in <code>localStorage</code>, and nothing is saved until the student accepts the privacy note. A unit test fails if a network call or a third-party link is added, so the promise cannot quietly break later.</p>
<h2>Honest about what a website cannot do</h2>
<p>A web page cannot read real screen time or silence other apps. So sessions are planned and logged by the student, and the app explains how to turn on the phone’s own Do Not Disturb. The five-minute warning needs the page open or installed. Saying this plainly is better than pretending.</p>
<h2>Works offline, installs like an app</h2>
<p>A web manifest and a service worker make it installable and usable without a connection. The whole app is one HTML file, so there is nothing to build and little to go wrong.</p>
<h2>Design choices that matter</h2>
<ul>
  <li>No streaks, scores or red warnings, because shame is a poor way to change a habit.</li>
  <li>One optional five-minute extension with no penalty.</li>
  <li>A real person is always one tap away; MindBridge is not a counsellor.</li>
</ul>`,
  },
  {
    slug: 'a-kanban-board-with-a-database-inside-the-browser',
    fromCode: true,
    subtitle: 'Create, read, update and delete with IndexedDB, and a board that works without drag and drop.',
    category: 'Web Development',
    resources: [
      { url: 'https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB', title: 'Using IndexedDB (MDN)' },
      { url: 'https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API', title: 'HTML Drag and Drop API (MDN)' },
    ],
    coverImage: 'images/blog/taskflow-indexeddb.jpg',
    videos: [
      { url: 'https://www.youtube.com/watch?v=z-Lc2Og5AxQ', title: 'IndexedDB full CRUD operations in simple JavaScript (Code 180)' },
    ],
    title: 'A kanban board with a database inside the browser',
    excerpt: 'TaskFlow keeps its tasks in IndexedDB, so they survive a reload with no server. Here is how the pieces fit.',
    tags: ['JavaScript', 'IndexedDB', 'Web'],
    content: `
<p>TaskFlow is a kanban board with three columns: To do, In progress and Done. Unlike my other small apps it does not use <code>localStorage</code>; the tasks live in <strong>IndexedDB</strong>, the browser’s built-in database. It was my way of learning how a database-backed app is structured before writing a server.</p>
<h2>A small wrapper around a clumsy API</h2>
<p>IndexedDB is powerful but callback-heavy. I wrapped it in a few promise-based functions: open, get all, put, delete and clear, each inside its own transaction. The rest of the app never touches the raw API.</p>
<h2>Write first, then draw</h2>
<p>The screen is drawn from an in-memory copy of the tasks. Every change is written to the database first; only when that succeeds does the copy change and the board redraw. If a write fails, the screen never shows something that was not saved.</p>
<h2>Do not trust a title</h2>
<p>Task titles are inserted as text, never as HTML, so a title cannot inject markup into the page.</p>
<h2>Drag and drop is not enough</h2>
<p>Dragging cards is nice with a mouse, but it does not work well on phones or with a keyboard. So every card also has move buttons, and the controls are large enough to tap. Search, a priority filter and overdue highlighting make the board useful, and a JSON export keeps the data portable.</p>
<h2>Next steps</h2>
<p>Sorting inside a column, undo for deletes and automated tests for the database layer. A server version would replace the wrapper with API calls and keep the rest.</p>`,
  },
].map((post) => ({
  authorName: AUTHOR, coverImage: '', subtitle: '', category: '', videos: [], resources: [], gallery: [], published: true, createdAt: DATE, ...post,
}));

/**
 * Posts seeded into Firestore before thumbnails, videos, subtitles, categories and reference links existed lack
 * those fields. For a post that matches a built-in one by slug, an empty cover/subtitle/category or a missing
 * `videos`/`resources` list falls back to the built-in value. Anything set in the admin dashboard wins (an
 * explicit empty list means "none").
 */
export function withBuiltInDefaults(post) {
  const builtIn = builtInPosts.find((p) => p.slug === post.slug);
  if (!builtIn) return post;
  return {
    ...post,
    coverImage: post.coverImage || builtIn.coverImage,
    subtitle: post.subtitle || builtIn.subtitle,
    category: post.category || builtIn.category,
    videos: Array.isArray(post.videos) ? post.videos : builtIn.videos,
    resources: Array.isArray(post.resources) ? post.resources : builtIn.resources,
    gallery: Array.isArray(post.gallery) && post.gallery.length ? post.gallery : builtIn.gallery,
  };
}

/**
 * Live posts from Firestore (with built-in defaults filled in) plus the posts written in this file that were
 * added after the database was filled (marked fromCode), so they show up without re-seeding.
 */
export function mergeBuiltInPosts(livePosts) {
  const live = livePosts.map(withBuiltInDefaults);
  const have = new Set(live.map((p) => p.slug));
  const extra = builtInPosts.filter((p) => p.fromCode && !have.has(p.slug)).map((p) => ({ ...p, id: `built-in:${p.slug}` }));
  return [...live, ...extra];
}
