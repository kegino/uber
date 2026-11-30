(function () {
  var theme = null;
  try {
    theme = localStorage.getItem('tf-theme');
  } catch (e) {
    /* localStorage indisponível */
  }
  if (theme !== 'light' && theme !== 'dark' && theme !== 'system') theme = 'dark';
  var dark =
    theme === 'dark' ||
    (theme === 'system' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  var root = document.documentElement;
  if (dark) {
    root.classList.add('dark');
    root.style.backgroundColor = '#020617';
  } else {
    root.classList.remove('dark');
    root.style.backgroundColor = '#f8fafc';
  }
})();
