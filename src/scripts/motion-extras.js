// Motion layer 2 (see styles/motion-extras.css). Same GSAP instance as motion.js; nothing here runs for
// visitors who prefer reduced motion.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;



// Skill chips pop in one after another, and timeline rules draw themselves.
function listReveals() {
  gsap.utils.toArray('.skill-row').forEach((row) => {
    gsap.from(row.querySelectorAll('.chip'), {
      autoAlpha: 0,
      scale: 0.8,
      y: 10,
      duration: 0.6,
      ease: 'back.out(1.6)',
      stagger: 0.05,
      clearProps: 'opacity,visibility,transform',
      scrollTrigger: { trigger: row, start: 'top 88%', once: true },
    });
  });
  ScrollTrigger.batch('.timeline__row', {
    start: 'top 88%',
    once: true,
    onEnter: (rows) => rows.forEach((row, i) => setTimeout(() => row.classList.add('is-drawn'), i * 150)),
  });
}


export function initMotionExtras() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('fx');
  listReveals();
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}
