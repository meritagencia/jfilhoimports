/* =============================================
   AUTH — Login / Logout / Sessão
   ============================================= */
window.App = window.App || {};

App.Auth = {
  CREDENTIALS: [
    { username: 'admin', password: 'admin123' },
    { username: 'jfilhoimports', password: '10203040' }
  ],
  SESSION_KEY: 'ws_authenticated',

  isAuthenticated() {
    return sessionStorage.getItem(this.SESSION_KEY) === 'true';
  },

  login(username, password) {
    const isValid = this.CREDENTIALS.some(u => u.username === username && u.password === password);
    if (isValid) {
      sessionStorage.setItem(this.SESSION_KEY, 'true');
      return true;
    }
    return false;
  },

  logout() {
    sessionStorage.removeItem(this.SESSION_KEY);
    this.showLogin();
  },

  showLogin() {
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('app-shell').classList.add('hidden');
    document.getElementById('login-user').value = '';
    document.getElementById('login-pass').value = '';
    document.getElementById('login-error').classList.remove('show');
    document.getElementById('login-user').focus();
  },

  showApp() {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
  },

  init() {
    const form = document.getElementById('login-form');
    const errorEl = document.getElementById('login-error');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const user = document.getElementById('login-user').value.trim();
      const pass = document.getElementById('login-pass').value;

      if (this.login(user, pass)) {
        errorEl.classList.remove('show');
        this.showApp();
        App.Router.init();
        App.Utils.showToast('Bem-vindo ao J. Filho Import\'s!', 'success');
      } else {
        errorEl.classList.add('show');
        document.getElementById('login-pass').value = '';
        document.getElementById('login-pass').focus();
      }
    });

    // Logout button
    document.getElementById('btn-logout').addEventListener('click', () => {
      App.Utils.showConfirm(
        'Sair do sistema',
        'Deseja realmente encerrar sua sessão?',
        () => {
          this.logout();
          App.Utils.showToast('Sessão encerrada', 'info');
        },
        'warning'
      );
    });
  }
};
