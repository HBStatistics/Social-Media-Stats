(() => {
  const origin = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
    ? 'http://127.0.0.1:8000' : location.origin;
  const api = (window.SOCIAL_STATS_API_BASE || origin + '/api/youtube')
    .replace(/\/api\/youtube\/?$/, '/api/v1');
  let previous;
  let pending = false;
  async function refresh() {
    if (pending) return;
    pending = true;
    try {
      const response = await fetch(api + '/meta', {cache:'no-store', signal:AbortSignal.timeout(8000)});
      if (!response.ok) return;
      const count = (await response.json()).catalog_channels;
      if (!Number.isSafeInteger(count) || count < 0 || count === previous) return;
      previous = count;
      document.querySelectorAll('[data-catalog-total]').forEach(el => el.textContent = count.toLocaleString());
      const counter = document.getElementById('yt');
      if (counter) counter.innerHTML = count;
      const all = document.getElementById('allChannels');
      if (all && Number(all.value) !== count) {
        all.value = String(count);
        all.textContent = 'All ' + count.toLocaleString();
        window.dispatchEvent(new Event('catalogchange'));
      }
    } catch (error) {
      console.warn('Catalog total unavailable', error);
    } finally {
      pending = false;
    }
  }
  refresh();
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  setInterval(() => { if (!document.hidden) refresh(); }, 30000);
})();
