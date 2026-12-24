/* Channel images load independently of live counters and channel history. */
window.SMSArtwork = (() => {
  const moviesId = 'UClgRkhTL3_hImCAmdLfDE4g';
  const moviesAvatar = new URL('youtube-movies.jpg', document.currentScript.src).href;
  const localMoviesAvatar = new URL('assets/youtube-movies.jpg', document.currentScript.src).href;
  const identities = new Map();
  const normalizeHandle = value => {
    if (typeof value !== 'string') return null;
    const handle = value.trim().replace(/^https?:\/\/(?:www\.)?youtube\.com\//i, '').replace(/\/$/, '');
    return /^@[^\s/?#]+$/.test(handle) ? handle : null;
  };
  async function identity(id, base) {
    if (!valid(id)) throw new Error('Invalid channel ID');
    const key = `${base}:${id}`;
    if (identities.has(key)) return identities.get(key);
    const request = (async () => {
      for (const endpoint of [url(id, base, 'identity'), `https://www.banner.yt/api/channel/${id}`]) {
        try {
          const response = await fetch(endpoint, {signal: AbortSignal.timeout(12000)});
          if (!response.ok) continue;
          const data = await response.json();
          if ((data.channel_id || data.channelId) !== id) continue;
          const handle = [data.handle, data.customUrl, data.vanityUrl].map(normalizeHandle).find(Boolean);
          if (handle) return {...data, handle};
        } catch (_) {}
      }
      throw new Error('Channel handle is temporarily unavailable');
    })();
    identities.set(key, request);
    try { return await request; }
    catch (error) { identities.delete(key); throw error; }
  }
  const valid = id => /^UC[A-Za-z0-9_-]{22}$/.test(id || '');
  const url = (id, base, kind = 'avatar') => valid(id)
    ? (id === moviesId && kind === 'avatar' ? moviesAvatar
      : `${base.replace(/\/$/, '')}/channels/${encodeURIComponent(id)}/${kind}`) : '';
  const direct = (id, kind) => `https://www.banner.yt/${encodeURIComponent(id)}/${kind === 'banner' ? 'desktop.webp?w=1600' : 'avatar.webp?w=192'}`;
  function failed(img, fallback = '') {
    const id = img.dataset.artworkId;
    if (!valid(id)) return;
    if (id === moviesId && img.dataset.artworkKind !== 'banner') {
      if (img.dataset.moviesFallback !== '1') {
        img.dataset.moviesFallback = '1';
        img.src = localMoviesAvatar;
        return;
      }
      img.onerror = null;
      img.style.visibility = 'hidden';
      return;
    }
    const step = Number(img.dataset.artworkStep || 0);
    img.dataset.artworkStep = String(step + 1);
    if (step === 0) img.src = direct(id, img.dataset.artworkKind);
    else if (step === 1 && fallback) img.src = fallback;
    else { img.onerror = null; img.style.visibility = 'hidden'; }
  }
  function bind(img, id, base, kind = 'avatar', fallback = '') {
    if (!valid(id) || (img.dataset.artworkId === id && img.dataset.artworkBase === base)) return;
    img.dataset.artworkId = id;
    img.dataset.artworkBase = base;
    img.dataset.artworkKind = kind;
    img.dataset.artworkStep = '0';
    img.dataset.moviesFallback = '0';
    img.style.visibility = '';
    img.onerror = () => failed(img, fallback);
    img.onload = () => { img.style.visibility = ''; };
    img.src = url(id, base, kind);
  }
  function banner(element, id, base) {
    if (!valid(id) || element.dataset.artworkId === id) return;
    element.dataset.artworkId = id;
    element.style.backgroundImage = '';
    element.classList.remove('has-image');
    const img = new Image();
    bind(img, id, base, 'banner');
    img.onload = () => {
      if (element.dataset.artworkId !== id) return;
      element.style.backgroundImage = `url("${img.src}")`;
      element.style.backgroundSize = 'cover';
      element.style.backgroundPosition = 'center';
      element.style.backgroundRepeat = 'no-repeat';
      element.classList.add('has-image');
    };
  }
  return { url, bind, banner, failed, identity };
})();
