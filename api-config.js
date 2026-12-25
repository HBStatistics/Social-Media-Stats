// Local pages use the local API; hosted pages use their own origin by default.
// A deployment may set either value before loading this script.
(() => {
  const origin = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
    ? 'http://127.0.0.1:8000' : location.origin;
  window.SOCIAL_STATS_API_BASE = window.SOCIAL_STATS_API_BASE ||
    (window.SOCIAL_STATS_API_ORIGIN || origin).replace(/\/$/, '') + '/api/youtube';
  window.SOCIAL_STATS_API_ORIGIN = window.SOCIAL_STATS_API_ORIGIN ||
    window.SOCIAL_STATS_API_BASE.replace(/\/api\/youtube\/?$/, '');
})();
