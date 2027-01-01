/* global document, localStorage, matchMedia */
// Apply the saved or system theme before first paint to avoid a flash.
(function () {
  var root = document.documentElement, saved = null;
  root.classList.add('js');
  try { saved = localStorage.getItem('umer-theme'); } catch { /* storage blocked: follow the system */ }
  var dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'dark' : 'light';
})();
