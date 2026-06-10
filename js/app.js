/* =============================================
   APP — Router SPA + Inicialização
   ============================================= */
window.App = window.App || {};

App.Router = {
  currentPage: 'dashboard',
  initialized: false,

  pages: {
    dashboard: {
      title: 'Dashboard',
      render: () => App.Dashboard.render()
    },
    products: {
      title: 'Estoque',
      render: () => App.Products.render()
    },
    'product-form': {
      title: 'Produto',
      render: (params) => App.Products.renderForm(params)
    },
    'new-sale': {
      title: 'Registrar Venda',
      render: () => App.Sales.renderProductSelection()
    },
    sales: {
      title: 'Registrar Venda',
      render: (params) => App.Sales.render(params)
    },
    history: {
      title: 'Histórico de Vendas',
      render: () => App.History.render()
    },
    reports: {
      title: 'Relatório Financeiro',
      render: () => App.Reports.render()
    }
  },

  init() {
    if (this.initialized) {
      this.navigate('dashboard');
      return;
    }
    this.initialized = true;

    // Sidebar navigation
    document.querySelectorAll('.nav-item[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        const page = btn.getAttribute('data-page');
        this.navigate(page);
        this._closeMobileSidebar();
      });
    });

    // Mobile menu
    const mobileBtn = document.getElementById('btn-mobile-menu');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');

    mobileBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      overlay.classList.toggle('show');
    });

    overlay.addEventListener('click', () => {
      this._closeMobileSidebar();
    });

    // Hash-based navigation
    window.addEventListener('hashchange', () => {
      const hash = window.location.hash.slice(1);
      if (hash) {
        const [page, ...rest] = hash.split('/');
        const params = rest.join('/');
        this._renderPage(page, params);
      }
    });

    // Initial page
    const hash = window.location.hash.slice(1);
    if (hash) {
      const [page, ...rest] = hash.split('/');
      this._renderPage(page, rest.join('/'));
    } else {
      this.navigate('dashboard');
    }
  },

  navigate(page, params) {
    if (params) {
      window.location.hash = `${page}/${params}`;
    } else {
      window.location.hash = page;
    }
    this._renderPage(page, params);
  },

  _renderPage(page, params) {
    const route = this.pages[page];
    if (!route) {
      this.navigate('dashboard');
      return;
    }

    this.currentPage = page;

    // Update page title
    document.getElementById('page-title').textContent = route.title;

    // Update active nav item
    document.querySelectorAll('.nav-item[data-page]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-page') === page);
    });

    // Render page
    route.render(params);

    // Scroll to top
    document.querySelector('.page-content').scrollTop = 0;
  },

  _closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').classList.remove('show');
  }
};

/* =============================================
   INITIALIZATION
   ============================================= */
document.addEventListener('DOMContentLoaded', () => {
  // Initialize theme first (affects all UI)
  App.Theme.init();

  // Initialize Lucide icons
  if (typeof lucide !== 'undefined') {
    lucide.createIcons({ nameAttr: 'data-lucide' });
  }

  // Initialize auth
  App.Auth.init();

  // Check if already authenticated
  if (App.Auth.isAuthenticated()) {
    App.Auth.showApp();
    App.Router.init();
  } else {
    App.Auth.showLogin();
  }
});
