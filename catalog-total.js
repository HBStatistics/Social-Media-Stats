(() => {
  const origin = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
    ? 'http://127.0.0.1:8000' : location.origin;
  const api = (window.SOCIAL_STATS_API_BASE || origin + '/api/youtube')
    .replace(/\/api\/youtube\/?$/, '/api/v1');
  let previous, previousTracked;
  let pending = false;
  let queued = false;
  function requestRefresh() {
    if (pending) queued = true;
    else refresh();
  }
  if ('BroadcastChannel' in window) {
    const updates = new BroadcastChannel('sms-catalog');
    updates.onmessage = event => {
      if (event.data !== 'registered') return;
      requestRefresh();
    };
  }
  async function refresh() {
    if (pending) return;
    pending = true;
    try {
      const response = await fetch(api + '/meta', {cache:'no-store', signal:AbortSignal.timeout(8000)});
      if (!response.ok) return;
      const {catalog_channels: count, tracked_channels: tracked = count} = await response.json();
      const counter = document.getElementById('yt');
      if (Number.isSafeInteger(tracked) && tracked >= 0 && tracked !== previousTracked) {
        previousTracked = tracked;
        if (counter) counter.innerHTML = tracked;
        document.querySelectorAll('[data-tracked-total]').forEach(el => el.textContent = tracked.toLocaleString());
      }
      if (!Number.isSafeInteger(count) || count < 0 || count === previous) return;
      previous = count;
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
      if (queued) {
        queued = false;
        refresh();
      }
    }
  }
  refresh();
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', requestRefresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) requestRefresh(); });
  setInterval(() => { if (!document.hidden) refresh(); }, 5000);
})();
