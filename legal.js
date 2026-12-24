(() => {
  const theme = document.getElementById('themeToggle');
  const setTheme = light => {
    document.body.classList.toggle('light', light);
    theme.textContent = light ? '\u2600\ufe0f' : '\u{1f319}';
    theme.setAttribute('aria-label', light ? 'Use dark theme' : 'Use light theme');
  };
  try { setTheme(localStorage.getItem('theme') === 'light'); } catch (_) { setTheme(false); }
  theme.addEventListener('click', () => {
    const light = !document.body.classList.contains('light');
    setTheme(light);
    try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (_) {}
  });
})();
