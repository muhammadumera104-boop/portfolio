// Motion system for the content pages. GSAP owns: the first-visit intro, the hero entrance, scroll reveals, the statement
// that fills in as you read, the stacking project cards and a few slow parallax layers.
// CSS owns: hover states, the word cycle and page-to-page transitions (styles/system.css).
// Rule: the rest state is always visible. If anything here fails, every element is shown as it is in the HTML.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { paperBurn, printText } from './paper-burn.js';

gsap.registerPlugin(ScrollTrigger);

// Mirrors --ease-out / --dur-* in tokens.css.
const EASE = 'expo.out';
const EASE_IN_OUT = 'expo.inOut';
const DUR = { base: 0.42, slow: 0.8, long: 1.1 };

const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const ready = () => root.classList.add('motion-ready');

function shouldPlayIntro() {
  if (!document.querySelector('.hero')) return false; // only the home page gets the intro
  try {
    if (sessionStorage.getItem('umer-intro')) return false;
    sessionStorage.setItem('umer-intro', '1');
  } catch {
    return false;
  }
  return scrollY < 40 && !location.hash;
}

function buildIntro() {
  const el = document.createElement('div');
  el.className = 'intro';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <div class="intro__cols"><span></span><span></span><span></span><span></span></div>
    <p class="intro__mark"><span>Umer Rizwan</span></p>
    <p class="intro__meta label"><span>Software, from the ground up</span></p>
    <p class="intro__count label"><span data-intro-count>00</span></p>`;
  document.body.append(el);
  return el;
}

function heroEntrance() {
  const intro = shouldPlayIntro() ? buildIntro() : null;
  const tl = gsap.timeline({ defaults: { ease: EASE } });

  if (intro) {
    const count = intro.querySelector('[data-intro-count]');
    const counter = { v: 0 };
    tl.from(intro.querySelectorAll('.intro__mark span, .intro__meta span, .intro__count span'), { yPercent: 110, duration: DUR.slow, stagger: 0.08 })
      .to(counter, { v: 100, duration: 0.9, ease: 'power2.inOut', onUpdate: () => (count.textContent = String(Math.round(counter.v)).padStart(2, '0')) }, '<')
      // The sheet, text and all, burns away from the corner to reveal the hero (scripts/paper-burn.js).
      .add(() => {
        const cols = intro.querySelector('.intro__cols');
        const texts = [...intro.querySelectorAll('.intro__mark span, .intro__meta span, .intro__count span')];
        const paper = getComputedStyle(cols.firstElementChild).backgroundColor;
        const paint = (ctx, scale, w, h) => {
          ctx.fillStyle = paper;
          ctx.fillRect(0, 0, w, h);
          // A little grain, so it reads as paper rather than a flat panel.
          const grain = ctx.getImageData(0, 0, w, h);
          for (let i = 0; i < grain.data.length; i += 4) {
            const n = (Math.random() - 0.5) * 10;
            grain.data[i] += n; grain.data[i + 1] += n; grain.data[i + 2] += n;
          }
          ctx.putImageData(grain, 0, 0);
          texts.forEach((el) => printText(ctx, el, scale));
        };
        paperBurn(intro, { paint, duration: 2300 }).then(() => intro.remove());
        requestAnimationFrame(() => {
          cols.style.visibility = 'hidden';
          texts.forEach((el) => (el.style.visibility = 'hidden'));
        });
      }, '+=0.35')
      .to({}, { duration: 1.1 });

    // Any interaction skips straight to the hero.
    const skip = () => {
      if (tl.time() < tl.labels.hero) tl.seek('hero');
      intro.remove();
      ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((t) => removeEventListener(t, skip));
    };
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((t) => addEventListener(t, skip, { passive: true }));
  }

  tl.addLabel('hero', intro ? '-=0.55' : 0)
    .from('.site-header', { yPercent: -100, autoAlpha: 0, duration: DUR.slow, clearProps: 'transform,opacity,visibility' }, 'hero')
    .from('[data-hero-line]', { yPercent: 110, duration: DUR.long, stagger: 0.09 }, 'hero')
    .from('.hero__portrait img, .p-hero__portrait img', { scale: 1.12, autoAlpha: 0, filter: 'blur(10px)', duration: 1.4, clearProps: 'filter' }, 'hero+=0.1')
    .from('[data-hero-fade]', { autoAlpha: 0, y: 16, duration: DUR.slow, stagger: 0.06 }, 'hero+=0.25')
    .from('.hero__rules span', { scaleY: 0, transformOrigin: 'top', duration: 1.2, stagger: 0.08, ease: EASE_IN_OUT }, 'hero');

  ready();
}

function reveals() {
  // Section headings: each line slides up out of its mask (hero titles are handled by the entrance).
  gsap.utils.toArray('[data-lines]').forEach((title) => {
    if (title.querySelector('[data-hero-line]')) return;
    gsap.from(title.querySelectorAll('.line__inner'), {
      yPercent: 108,
      duration: DUR.long,
      ease: EASE,
      stagger: 0.08,
      scrollTrigger: { trigger: title, start: 'top 88%', once: true },
    });
  });

  // Blocks fade up in small batches as they enter.
  gsap.set('[data-reveal]', { autoAlpha: 0, y: 28 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 92%',
    once: true,
    onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: DUR.slow, ease: EASE, stagger: 0.08, overwrite: true }),
  });

  // Pictures are unveiled by a mask that wipes upward.
  gsap.utils.toArray('.stack-card__shot, .work-card__media, .case__cover, .shots__item a').forEach((el) => {
    gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: 1.2,
      ease: EASE_IN_OUT,
      clearProps: 'clipPath',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
  });
}

/**
 * The statement under the hero: words go from grey to full colour in reading order as the section scrolls past, with a
 * soft three-word edge. Without JavaScript (or with reduced motion) every word is simply shown in full colour.
 */
function statementFill() {
  const text = document.querySelector('[data-fill]');
  if (!text) return;
  const words = [...text.querySelectorAll('.w')];
  const EDGE = 3;
  text.classList.add('is-filling');
  const paint = (progress) => {
    const head = progress * (words.length + EDGE);
    words.forEach((word, i) => word.style.setProperty('--f', Math.min(1, Math.max(0, (head - i) / EDGE)).toFixed(3)));
  };
  paint(0);
  ScrollTrigger.create({ trigger: text, start: 'top 82%', end: 'bottom 38%', scrub: 0.3, onUpdate: (self) => paint(self.progress) });
}

/** Each featured project card shrinks and dims a little as the next one slides over it. */
function stackCards() {
  const cards = gsap.utils.toArray('.stack-card');
  cards.forEach((card, i) => {
    const nextCard = cards[i + 1];
    if (!nextCard) return;
    gsap.to(card.querySelector('.stack-card__inner'), {
      scale: 0.94,
      opacity: 0.55,
      ease: 'none',
      scrollTrigger: { trigger: nextCard, start: 'top bottom', end: 'top 20%', scrub: true },
    });
  });
}

function scrollEffects() {
  const mm = gsap.matchMedia();
  mm.add('(min-width: 961px)', () => {
    // The portrait drifts a little slower than the page, so it sits behind the type.
    gsap.to('.hero__portrait', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.mega__row--2', { xPercent: 4, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.utils.toArray('[data-parallax]').forEach((el) => {
      gsap.fromTo(el, { y: 40 }, { y: -40, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    stackCards();
  });

  gsap.from('.site-footer__wordmark', {
    yPercent: 40,
    ease: 'none',
    scrollTrigger: { trigger: '.site-footer', start: 'top bottom', end: 'bottom bottom', scrub: true },
  });
}

// "Currently exploring" words rotate in the hero.
function wordCycle() {
  const cycle = document.querySelector('[data-cycle]');
  if (!cycle) return;
  const words = [...cycle.children];
  let index = 0;
  setInterval(() => {
    if (document.hidden) return;
    const current = words[index];
    index = (index + 1) % words.length;
    current.classList.replace('is-active', 'is-leaving');
    words[index].classList.remove('is-leaving');
    words[index].classList.add('is-active');
    setTimeout(() => current.classList.remove('is-leaving'), 900);
  }, 2800);
}

export function initMotion() {
  if (reducedMotion.matches) {
    ready();
    return;
  }
  try {
    heroEntrance();
    reveals();
    statementFill();
    scrollEffects();
    wordCycle();
    // Fonts change line heights; recalculate trigger positions once they are in.
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  } catch (error) {
    // Never leave content hidden if an animation fails.
    document.querySelector('.intro')?.remove();
    gsap.set('[data-reveal], [data-hero-line], [data-hero-fade], .line__inner, .site-header', { clearProps: 'all' });
    document.querySelectorAll('[data-fill] .w').forEach((w) => w.style.removeProperty('--f'));
    ready();
    console.error(error);
  }
}
