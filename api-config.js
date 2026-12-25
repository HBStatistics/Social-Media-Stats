// Local pages use the local API; GitHub Pages uses the public API tunnel.
// Quick Tunnel URLs change on restart; keep this address in sync with the tunnel.
// A deployment may set either value before loading this script.
(() => {
  const origin = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
    ? 'http://127.0.0.1:8000'
    : location.hostname === 'hbstatistics.github.io'
      ? 'https://ann-administrative-powerseller-primarily.trycloudflare.com'
      : location.origin;
  window.SOCIAL_STATS_API_BASE = window.SOCIAL_STATS_API_BASE ||
    (window.SOCIAL_STATS_API_ORIGIN || origin).replace(/\/$/, '') + '/api/youtube';
  window.SOCIAL_STATS_API_ORIGIN = window.SOCIAL_STATS_API_ORIGIN ||
    window.SOCIAL_STATS_API_BASE.replace(/\/api\/youtube\/?$/, '');
})();
