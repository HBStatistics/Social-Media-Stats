(() => {
  const origin = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
    ? 'http://127.0.0.1:8000' : location.origin;
  const api = (window.SOCIAL_STATS_API_BASE || origin + '/api/youtube')
    .replace(/\/api\/youtube\/?$/, '/api/v1');
  let previous, previousTracked;
  const cacheKey = 'sms:tracked:' + api;
  let timer, failures = 0;
  const counter = document.getElementById('yt');
  const odometer = counter && window.Odometer
    ? counter.odometer || new window.Odometer({ el: counter, value: 0 })
    : null;
  function displayTracked(total) {
    if (total === previousTracked) return;
    previousTracked = total;
    if (odometer) odometer.update(total);
    else if (counter) counter.innerHTML = total;
    document.querySelectorAll('[data-tracked-total]').forEach(el => el.textContent = total.toLocaleString());
  }
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey));
    if (Number.isSafeInteger(cached?.total) && cached.total >= 0 && Date.now() - cached.at < 86400000) {
      displayTracked(cached.total);
    }
  } catch { /* Storage is optional. */ }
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
    clearTimeout(timer);
    pending = true;
    try {
      const response = await fetch(api + '/meta', {cache:'no-store', signal:AbortSignal.timeout(8000)});
      if (!response.ok) throw new Error('Catalog HTTP ' + response.status);
      const {catalog_channels: count, tracked_channels: tracked = count} = await response.json();
      if (!Number.isSafeInteger(count) || count < 0 || !Number.isSafeInteger(tracked) || tracked < count) {
        throw new Error('Invalid catalog totals');
      }
      failures = 0;
      displayTracked(tracked);
      try {
        localStorage.setItem(cacheKey, JSON.stringify({total: tracked, at: Date.now()}));
      } catch { /* Continue live updates when storage is disabled. */ }
      if (count === previous) return;
      previous = count;
      const all = document.getElementById('allChannels');
      if (all && Number(all.value) !== count) {
        all.value = String(count);
        all.textContent = 'All ' + count.toLocaleString();
        window.dispatchEvent(new Event('catalogchange'));
      }
    } catch (error) {
      failures++;
      if (previousTracked === undefined) {
        document.querySelectorAll('[data-tracked-total]').forEach(el => el.textContent = '…');
      }
      if (failures === 3) console.warn('Catalog refresh failed repeatedly. Retrying.', error);
    } finally {
      pending = false;
      if (queued) {
        queued = false;
        refresh();
      } else {
        const delay = failures ? Math.min(30000, 1500 * 2 ** (failures - 1)) : 5000;
        timer = setTimeout(() => { if (!document.hidden) refresh(); }, delay);
      }
    }
  }
  refresh();
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', requestRefresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) requestRefresh(); });
  window.addEventListener('online', requestRefresh);
})();
