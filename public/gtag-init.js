/* global document, window */
// Google Analytics 4 setup, kept out of the page so the content security policy needs no inline scripts.
// The measurement id comes from this tag's data-id (build/seo.js only adds it for a valid G-XXXXXXXX id).
(function () {
  var id = document.currentScript && document.currentScript.dataset.id;
  if (!id) return;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', id, { anonymize_ip: true });
})();
