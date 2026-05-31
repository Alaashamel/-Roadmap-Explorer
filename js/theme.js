var ThemeManager = (function () {
  var STORAGE_KEY = 'theme';
  var currentTheme = 'dark';

  function init() {
    var saved = RoadmapUtils.loadFromStorage(STORAGE_KEY, 'dark');
    currentTheme = saved === 'light' ? 'light' : 'dark';
    applyTheme(currentTheme);
    bindToggleButtons();
  }

  function applyTheme(theme) {
    currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    RoadmapUtils.saveToStorage(STORAGE_KEY, theme);
    updateToggleIcons(theme);
  }

  function toggleTheme() {
    var newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(newTheme);
  }

  function updateToggleIcons(theme) {
    var toggles = RoadmapUtils.getElements('.theme-toggle');
    toggles.forEach(function (btn) {
      btn.innerHTML = theme === 'dark'
        ? '<span class="toggle-icon">☀️</span><span class="toggle-label">Light</span>'
        : '<span class="toggle-icon">🌙</span><span class="toggle-label">Dark</span>';
      btn.setAttribute('aria-label', 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode');
    });
  }

  function bindToggleButtons() {
    var toggles = RoadmapUtils.getElements('.theme-toggle');
    toggles.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        toggleTheme();
      });
    });
  }

  function getCurrentTheme() {
    return currentTheme;
  }

  function isDark() {
    return currentTheme === 'dark';
  }

  return {
    init: init,
    toggle: toggleTheme,
    getCurrent: getCurrentTheme,
    isDark: isDark
  };
})();
