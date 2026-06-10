/* =============================================
   THEME — Toggle claro / escuro
   ============================================= */
window.App = window.App || {};

App.Theme = {
  STORAGE_KEY: 'ws_theme',

  init() {
    const saved = localStorage.getItem(this.STORAGE_KEY);
    const theme = saved || 'light';
    this.set(theme);

    const toggle = document.getElementById('theme-toggle-input');
    if (toggle) {
      toggle.checked = theme === 'dark';
      toggle.addEventListener('change', () => {
        this.toggle();
      });
    }
  },

  toggle() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    this.set(next);
  },

  set(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(this.STORAGE_KEY, theme);

    const toggle = document.getElementById('theme-toggle-input');
    if (toggle) {
      toggle.checked = theme === 'dark';
    }
  }
};
