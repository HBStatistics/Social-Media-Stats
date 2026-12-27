(() => {
  if (document.querySelector('.sms-site-search')) return;
  const scriptRoot = new URL('.', document.currentScript?.src || location.href);
  const youtubeIcon = '<svg viewBox="0 0 30 22" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M5 1h20a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4Zm7 5v10l9-5Z"/></svg>';
  const bar = document.createElement('div');
  bar.className = 'sms-site-search';
  bar.innerHTML = `
    <form class="sms-site-search__form" role="search" aria-label="Creator search" action="youtube.html" method="get">
      <button class="sms-site-search__platform" type="button" aria-label="Choose platform, YouTube selected" aria-haspopup="menu" aria-expanded="false" aria-controls="sms-platform-menu">${youtubeIcon}</button>
      <input class="sms-site-search__input" type="text" name="q" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sms-profile-results" aria-label="Search for your favorite creator" placeholder="Search for your favorite creator" required maxlength="100" autocomplete="off">
      <button class="sms-site-search__submit" type="submit" aria-label="Search YouTube creators"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/></svg></button>
      <div class="sms-site-search__menu" id="sms-platform-menu" role="menu" aria-label="Search platform" hidden>
        <button class="sms-site-search__option" type="button" role="menuitemradio" aria-checked="true">${youtubeIcon}<span>YouTube</span></button>
        ${[['Twitch', 'twitch'], ['Instagram', 'instagram'], ['Facebook', 'facebook'], ['TikTok', 'tiktok'], ['X (Twitter)', 'x'], ['Bluesky', 'bluesky'], ['Kick', 'kick'], ['Rumble', 'rumble'], ['Threads', 'threads'], ['LinkedIn', 'linkedin'], ['Snapchat', 'snapchat']].map(([name, icon]) => `
          <button class="sms-site-search__option" type="button" role="menuitemradio" aria-checked="false" aria-disabled="true" disabled>${icon === 'linkedin'
            ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286ZM5.337 7.433a2.063 2.063 0 1 1 0-4.126 2.063 2.063 0 0 1 0 4.126ZM7.119 20.452H3.555V9h3.564v11.452ZM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0Z"/></svg>'
            : `<img src="https://cdn.simpleicons.org/${icon}/FFFFFF" alt="" width="24" height="24">`}<span>${name}<small>Unavailable</small></span></button>
        `).join('')}
      </div>
      <div class="sms-site-search__results" hidden>
        <div class="sms-site-search__status" role="status"></div>
        <div id="sms-profile-results" role="listbox" aria-label="YouTube profiles"></div>
        <button class="sms-site-search__more" type="submit"><span></span><kbd>Enter</kbd></button>
      </div>
    </form>`;
  const navigation = document.querySelector('body > nav');
  if (navigation) {
    navigation.classList.add('sms-search-navigation');
    navigation.insertBefore(bar, navigation.lastElementChild);
  } else {
    document.body.prepend(bar);
  }

  const form = bar.querySelector('form');
  const input = bar.querySelector('input');
  const toggle = bar.querySelector('.sms-site-search__platform');
  const menu = bar.querySelector('[role="menu"]');
  const youtubeOption = menu.querySelector('button');
  const setOpen = open => {
    if (open) {
      closeResults();
      const viewportBottom = window.visualViewport
        ? window.visualViewport.offsetTop + window.visualViewport.height
        : window.innerHeight;
      menu.style.maxHeight = `${Math.max(0, Math.min(420, viewportBottom - form.getBoundingClientRect().bottom - 12))}px`;
    }
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  };
  window.addEventListener('resize', () => { if (!menu.hidden) setOpen(true); });
  window.visualViewport?.addEventListener('resize', () => { if (!menu.hidden) setOpen(true); });
  toggle.addEventListener('click', () => setOpen(menu.hidden));
  toggle.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      youtubeOption.focus();
    }
  });
  menu.addEventListener('keydown', event => {
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      youtubeOption.focus();
    }
  });
  youtubeOption.addEventListener('click', () => {
    setOpen(false);
    input.focus();
  });
  bar.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) {
      event.preventDefault();
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (!menu.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
  });

  const results = bar.querySelector('.sms-site-search__results');
  const list = bar.querySelector('[role="listbox"]');
  const status = bar.querySelector('[role="status"]');
  const more = bar.querySelector('.sms-site-search__more');
  let timer, controller, sequence = 0, active = -1, options = [];
  let configPromise;
  const apiBase = async () => {
    if (!window.SOCIAL_STATS_API_BASE) {
      if (!configPromise) configPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = new URL('api-config.js', scriptRoot).href;
        script.onload = resolve;
        script.onerror = () => reject(new Error('API configuration unavailable'));
        document.head.append(script);
      }).catch(error => { configPromise = null; throw error; });
      await configPromise;
    }
    if (!window.SOCIAL_STATS_API_BASE) throw new Error('API configuration unavailable');
    return window.SOCIAL_STATS_API_BASE.replace(/\/$/, '');
  };
  function closeResults() {
    clearTimeout(timer);
    controller?.abort();
    sequence++;
    results.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }
  const fitResults = () => {
    const viewportBottom = window.visualViewport
      ? window.visualViewport.offsetTop + window.visualViewport.height : window.innerHeight;
    results.style.maxHeight = `${Math.max(0, Math.min(520, viewportBottom - form.getBoundingClientRect().bottom - 12))}px`;
  };
  const showResults = () => {
    setOpen(false);
    fitResults();
    results.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  };
  const clearOptions = () => {
    list.replaceChildren();
    options = [];
    active = -1;
    input.removeAttribute('aria-activedescendant');
  };
  const addGroup = (label, items, base) => {
    const group = document.createElement('div');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', label);
    const heading = document.createElement('div');
    heading.className = 'sms-site-search__heading';
    heading.textContent = label;
    heading.setAttribute('aria-hidden', 'true');
    group.append(heading);
    for (const item of items) {
      const link = document.createElement('a');
      link.className = 'sms-site-search__result';
      link.id = `sms-profile-option-${options.length}`;
      link.href = new URL(`channel.html?channel_id=${encodeURIComponent(item.id)}`, scriptRoot).href;
      link.setAttribute('role', 'option');
      link.setAttribute('aria-selected', 'false');
      link.tabIndex = -1;
      const avatar = document.createElement('img');
      avatar.width = avatar.height = 32;
      avatar.alt = '';
      avatar.src = window.SMSArtwork
        ? window.SMSArtwork.url(item.id, base)
        : `${base}/channels/${encodeURIComponent(item.id)}/avatar`;
      avatar.addEventListener('error', () => { avatar.style.visibility = 'hidden'; }, { once: true });
      const name = document.createElement('span');
      name.textContent = item.name;
      link.append(avatar, name);
      link.addEventListener('mousedown', event => { if (event.button === 0) event.preventDefault(); });
      options.push(link);
      group.append(link);
    }
    list.append(group);
  };
  const search = async (query, limit = 6) => {
    clearTimeout(timer);
    controller?.abort();
    const request = ++sequence;
    if (query.length < 2) { closeResults(); return; }
    controller = new AbortController();
    const currentController = controller;
    clearOptions();
    status.textContent = 'Searching…';
    more.hidden = true;
    showResults();
    const timeout = setTimeout(() => currentController.abort(), 8000);
    try {
      const base = await apiBase();
      if (request !== sequence) return;
      const url = new URL(base.replace(/\/api\/youtube$/, '/api/v1') + '/search');
      url.search = new URLSearchParams({ q: query, limit, suggestions: 'true', youtube: 'true' });
      const response = await fetch(url, { signal: currentController.signal });
      if (!response.ok) throw new Error('Search unavailable');
      const data = await response.json();
      if (request !== sequence) return;
      if (!Array.isArray(data.items)) throw new Error('Invalid search response');
      const items = data.items.filter(item => /^UC[\w-]{22}$/.test(item.id) && typeof item.name === 'string');
      status.textContent = data.youtube_unavailable ? 'YouTube search is temporarily unavailable.'
        : items.length ? '' : 'No profiles found.';
      if (data.youtube_match && items.length) addGroup('Result from YouTube', items.splice(0, 1), base);
      if (items.length) addGroup('Results', items, base);
      more.querySelector('span').textContent = `Show results for "${query}"`;
      more.hidden = limit > 6 || !options.length;
    } catch (error) {
      if (request === sequence) status.textContent = 'Search is temporarily unavailable. Please try again.';
    } finally {
      clearTimeout(timeout);
    }
  };
  input.addEventListener('input', event => {
    closeResults();
    if (event.isComposing) return;
    const query = input.value.trim();
    if (query.length >= 2) timer = setTimeout(() => search(query), 250);
  });
  input.addEventListener('compositionend', () => {
    closeResults();
    const query = input.value.trim();
    if (query.length >= 2) timer = setTimeout(() => search(query), 250);
  });
  input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape') {
      if (!results.hidden) { event.preventDefault(); closeResults(); }
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !results.hidden && options.length) {
      event.preventDefault();
      active = active < 0 ? (event.key === 'ArrowDown' ? 0 : options.length - 1)
        : (active + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
      options.forEach((option, index) => option.setAttribute('aria-selected', String(index === active)));
      input.setAttribute('aria-activedescendant', options[active].id);
      options[active].scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter' && !results.hidden && active >= 0) {
      event.preventDefault();
      options[active].click();
    } else if (event.key === 'Tab') closeResults();
  });
  document.addEventListener('click', event => { if (!bar.contains(event.target)) closeResults(); });
  document.addEventListener('focusin', event => { if (!bar.contains(event.target)) closeResults(); });
  window.addEventListener('resize', fitResults);
  window.visualViewport?.addEventListener('resize', fitResults);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const query = input.value.trim();
    if (!query) {
      input.value = '';
      input.reportValidity();
      return;
    }
    input.value = query;
    setOpen(false);
    if (query.length < 2) {
      closeResults();
      clearOptions();
      status.textContent = 'Type at least two characters.';
      more.hidden = true;
      showResults();
      return;
    }
    search(query, 20);
  });
  if (document.getElementById('searchForm')) {
    const query = new URLSearchParams(location.search).get('q')?.trim();
    if (query) {
      input.value = query;
      search(query, 20);
    }
  }
})();
