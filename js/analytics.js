// Google Tag Manager bootstrap, externalized for the site's strict CSP.
(function () {
  'use strict';
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-KV4C7MHR';
  document.head.appendChild(script);
}());

// Queue GA4 events through the Google tag installed by GTM. Never forward
// arbitrary configuration values (e.g. URL parameters, answers or scores).
window.trackPractice = function (event, type, mode, section) {
  const fields = { send_to: 'G-194WWZH8T0' };
  if (['diagnostic','apt','quick','full','single','custom','afqt'].includes(type)) {
    fields.test_type = type === 'quick' ? 'afqt' : type;
  }
  if (['timed','tutor'].includes(mode)) fields.practice_mode = mode;
  if (['GS','AR','WK','PC','MK','AS','MC','EI'].includes(section)) fields.practice_section = section;
  function enqueue() { window.dataLayer.push(arguments); }
  try { enqueue('event', event, fields); } catch (_) { /* Optional analytics */ }
};
