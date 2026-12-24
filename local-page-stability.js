(() => {
  // Live Server broadcasts reloads when API cache files change. Keep open pages
  // stable while preserving manual reload, data requests, and unrelated sockets.
  if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || !window.WebSocket) return;

  const NativeWebSocket = window.WebSocket;
  window.WebSocket = class extends NativeWebSocket {
    constructor(...args) {
      super(...args);
      const endpoint = new URL(this.url);
      if (endpoint.host === location.host && endpoint.pathname === `${location.pathname}/ws`) {
        this.addEventListener('message', event => {
          if (event.data === 'reload' || event.data === 'refreshcss') event.stopImmediatePropagation();
        });
      }
    }
  };
})();
