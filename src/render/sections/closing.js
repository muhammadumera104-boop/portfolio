import { approach, education, recognition, contact, profile, links, nav, cv } from '../../data/content.js';
import { esc, list, arrow, heading, external } from '../util.js';

export const approachSection = () => `
<section class="section approach" id="approach" aria-labelledby="approach-title">
  <div class="container approach__grid">
    <div class="approach__intro">
      ${heading({ index: '04', label: 'How I work', id: 'approach-title', lines: ['Small steps,', '<em>steady</em> progress.'] })}
      <p class="approach__text" data-reveal>Every project above followed the same loop. It is simple on purpose — it keeps the work honest and the code understandable.</p>
    </div>
    <ol class="steps">
      ${list(approach.steps, (s, i) => `
      <li class="step step--${i + 1}" style="--i:${i}">
        <span class="step__num">${s.number}</span>
        <h3 class="step__title">${esc(s.title)}</h3>
        <p class="step__text">${esc(s.text)}</p>
      </li>`)}
    </ol>
  </div>
  <div class="container">
    <ul class="habits">
      ${list(approach.habits, (h, i) => `
      <li class="habit" data-reveal>
        <span class="label">${String(i + 1).padStart(2, '0')}</span>
        <h3 class="habit__title">${esc(h.title)}</h3>
        <p>${esc(h.text)}</p>
      </li>`)}
    </ul>
  </div>
</section>`;

// Shared by the build-time render and the Firestore hydration (reveal=false after load).
export const timelineRows = (items, reveal = true) => list(items, (e) => `
      <li class="timeline__row"${reveal ? ' data-reveal' : ''}>
        <p class="timeline__period label">${esc(e.period)}${e.note ? ` <span class="timeline__note">${esc(e.note)}</span>` : ''}</p>
        <h3 class="timeline__title">${esc(e.title)}</h3>
        <p class="timeline__place">${esc(e.place)}</p>
        <p class="timeline__text">${esc(e.text)}</p>
      </li>`);

export const recognitionItems = (items, reveal = true) => list(items, (r) => `
      <div class="recognition__item"${reveal ? ' data-reveal' : ''}>
        <p class="label">${esc(r.label)}</p>
        <h3 class="recognition__title">${esc(r.title)}</h3>
        <p class="recognition__place">${esc(r.place)}</p>
        <p>${esc(r.text)}</p>
      </div>`);

export const educationSection = () => `
<section class="section education" id="education" aria-labelledby="education-title">
  <div class="container">
    ${heading({ index: '05', label: 'Education & recognition', id: 'education-title', lines: ['Learning', '<em>with</em> purpose.'] })}
    <ol class="timeline" data-timeline>
      ${timelineRows(education)}
    </ol>
    <div class="recognition" data-recognition>
      ${recognitionItems(recognition)}
      <div class="recognition__item recognition__cv" data-reveal>
        <p class="label">Résumé</p>
        <p>A one-page CV, made from this site's content, ready to send with an application.</p>
        <a class="btn btn--ink" href="${cv.path}" download="${cv.file}">Download CV (PDF) ${arrow('down')}</a>
        <button class="btn btn--line" type="button" data-print>Print this page</button>
      </div>
    </div>
  </div>
</section>`;

export const contactSection = () => `
<section class="section contact" id="contact" aria-labelledby="contact-title">
  <div class="container contact__grid">
    <div class="contact__lead">
      <p class="eyebrow"><span class="eyebrow__index">(Write)</span> Contact</p>
      <h2 class="contact__title" id="contact-title">The fastest way is <em>email.</em></h2>
      <a class="contact__email" href="mailto:${esc(profile.email)}">${esc(profile.email)}</a>
      <ul class="contact__social">${list(links, (l) => `<li>${external(l.href, `${esc(l.label)} ${arrow('ne')}`, 'link-arrow')}</li>`)}<li><a class="link-arrow" href="${cv.path}" download="${cv.file}">CV (PDF) ${arrow('down')}</a></li></ul>
      <div class="contact__audiences">
        ${list(contact.audiences, (a) => `<div><h3 class="label">${esc(a.title)}</h3><p>${esc(a.text)}</p></div>`)}
      </div>
      <p class="contact__where label">${esc(profile.location)} · PKT (UTC+5)</p>
    </div>
    <form class="contact-form" data-contact-form novalidate>
      <h3 class="contact-form__title">Write a message</h3>
      <p class="contact-form__note">Your message goes straight to my inbox and I reply by email. If sending fails, the form falls back to opening your email app.</p>
      <div class="field">
        <label for="c-name">Your name</label>
        <input id="c-name" name="name" autocomplete="name" minlength="2" maxlength="80" required aria-describedby="c-name-err">
        <p class="field__error" id="c-name-err"></p>
      </div>
      <div class="field">
        <label for="c-email">Email address</label>
        <input id="c-email" name="email" type="email" autocomplete="email" maxlength="120" required aria-describedby="c-email-err">
        <p class="field__error" id="c-email-err"></p>
      </div>
      <div class="field field--trap" aria-hidden="true">
        <label for="c-website">Leave this empty</label>
        <input id="c-website" name="website" tabindex="-1" autocomplete="off">
      </div>
      <div class="field">
        <label for="c-message">Message</label>
        <textarea id="c-message" name="message" rows="6" minlength="10" maxlength="4000" required aria-describedby="c-message-err"></textarea>
        <p class="field__error" id="c-message-err"></p>
      </div>
      <button class="btn btn--ink" type="submit">Send message <span class="btn__disc">${arrow('ne')}</span></button>
      <p class="contact-form__status" data-form-status role="status" aria-live="polite"></p>
    </form>
  </div>
</section>`;

export const footer = () => `
<footer class="site-footer inverse">
  <div class="container site-footer__grid">
    <div class="site-footer__lead">
      <p class="site-footer__statement">Thanks for scrolling this far. The best way to reach me is email.</p>
      <a class="site-footer__email" href="mailto:${esc(profile.email)}">${esc(profile.email)}</a>
    </div>
    <nav aria-label="Footer"><p class="label">Pages</p><ul class="site-footer__list"><li><a href="/">Home</a></li>${list(nav, (n) => `<li><a href="${esc(n.href)}">${esc(n.label)}</a></li>`)}</ul></nav>
    <div><p class="label">Elsewhere</p><ul class="site-footer__list">
      ${list(links, (l) => `<li>${external(l.href, esc(l.label))}</li>`)}
      <li><a href="${cv.path}" download="${cv.file}">CV (PDF)</a></li>
      <li><a href="/rss.xml">RSS feed</a></li>
    </ul></div>
    <div class="site-footer__meta">
      <p>© <span data-year>${new Date().getFullYear()}</span> ${esc(profile.name)}</p>
      <p>${esc(profile.location)}</p>
      <a class="link-arrow" href="#main">Back to top ${arrow('up')}</a>
    </div>
  </div>
  <p class="site-footer__wordmark" aria-hidden="true">Umer Rizwan</p>
</footer>`;
