/* =============================================
   DASHBOARD — Tela inicial com resumos
   ============================================= */
window.App = window.App || {};

App.Dashboard = {
  async render() {
    const container = document.getElementById('page-content');
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="loader-2" class="spin" style="width:40px;height:40px"></i>
        <h3>Carregando Dashboard...</h3>
      </div>
    `;
    App.Utils.refreshIcons();

    try {
      const [products, monthSales, totalProducts, lowStock, outOfStock] = await Promise.all([
        App.Store.getProducts(),
        App.Store.getCurrentMonthSales(),
        App.Store.getTotalProductCount(),
        App.Store.getProductsWithLowStock(),
        App.Store.getProductsOutOfStock()
      ]);

      const monthRevenue = monthSales.reduce((s, v) => s + (parseFloat(v.valorVendido) || 0), 0);
      const monthProfit = monthSales.reduce((s, v) => s + (parseFloat(v.lucro) || 0), 0);
      const monthCount = monthSales.length;

      container.innerHTML = `
      <!-- Stats Cards -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon primary">
            <i data-lucide="package" style="width:24px;height:24px"></i>
          </div>
          <div class="stat-info">
            <div class="stat-label">Total em Estoque</div>
            <div class="stat-value">${totalProducts}</div>
            <div class="stat-change">${products.length} produtos cadastrados</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon success">
            <i data-lucide="trending-up" style="width:24px;height:24px"></i>
          </div>
          <div class="stat-info">
            <div class="stat-label">Vendas do Mês</div>
            <div class="stat-value">${monthCount}</div>
            <div class="stat-change positive">${App.Utils.formatCurrency(monthRevenue)}</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon accent">
            <i data-lucide="wallet" style="width:24px;height:24px"></i>
          </div>
          <div class="stat-info">
            <div class="stat-label">Lucro do Mês</div>
            <div class="stat-value">${App.Utils.formatCurrency(monthProfit)}</div>
            <div class="stat-change ${monthProfit >= 0 ? 'positive' : 'negative'}">
              ${monthProfit >= 0 ? '↑' : '↓'} resultado
            </div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon ${lowStock.length + outOfStock.length > 0 ? 'warning' : 'info'}">
            <i data-lucide="alert-triangle" style="width:24px;height:24px"></i>
          </div>
          <div class="stat-info">
            <div class="stat-label">Estoque Baixo</div>
            <div class="stat-value">${lowStock.length + outOfStock.length}</div>
            <div class="stat-change ${outOfStock.length > 0 ? 'negative' : ''}">${outOfStock.length} sem estoque</div>
          </div>
        </div>
      </div>

      <!-- Dashboard Grid -->
      <div class="dashboard-grid">
        <!-- Low Stock Alert -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">⚠️ Alertas de Estoque</span>
            <button class="btn btn-ghost btn-sm" onclick="App.Router.navigate('products')">
              Ver todos <i data-lucide="arrow-right" style="width:14px;height:14px"></i>
            </button>
          </div>
          ${lowStock.length + outOfStock.length === 0 ? `
            <div class="empty-state" style="padding:30px 10px">
              <i data-lucide="check-circle" style="width:40px;height:40px;color:var(--success);opacity:1"></i>
              <h3 style="color:var(--success)">Tudo em dia!</h3>
              <p>Nenhum produto com estoque baixo.</p>
            </div>
          ` : `
            <ul class="low-stock-list">
              ${[...outOfStock, ...lowStock].slice(0, 6).map(p => `
                <li class="low-stock-item">
                  <img src="${p.foto}" alt="${App.Utils.escapeHtml(p.nome)}" class="low-stock-img">
                  <div class="low-stock-info">
                    <strong>${App.Utils.escapeHtml(p.nome)}</strong>
                    <small>${[p.cor, p.variante].filter(v => v && v.trim() !== '').map(v => App.Utils.escapeHtml(v)).join(' · ') || 'Sem variante'}</small>
                  </div>
                  ${p.quantidade === 0 
                    ? '<span class="badge badge-danger">Sem estoque</span>'
                    : `<span class="badge badge-warning">${p.quantidade} un.</span>`
                  }
                </li>
              `).join('')}
            </ul>
          `}
        </div>

        <!-- Recent Sales -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">🛒 Vendas Recentes</span>
            <button class="btn btn-ghost btn-sm" onclick="App.Router.navigate('history')">
              Ver todas <i data-lucide="arrow-right" style="width:14px;height:14px"></i>
            </button>
          </div>
          ${monthSales.length === 0 ? `
            <div class="empty-state" style="padding:30px 10px">
              <i data-lucide="shopping-bag" style="width:40px;height:40px"></i>
              <h3>Nenhuma venda recente</h3>
              <p>As vendas do mês aparecerão aqui.</p>
            </div>
          ` : `
            <div>
              ${monthSales.slice(0, 6).map(s => `
                <div class="recent-sales-item">
                  <div class="recent-sale-info">
                    <img src="${s.fotoProduto || ''}" alt="" class="recent-sale-product-img" onerror="this.style.display='none'">
                    <div class="recent-sale-details">
                      <strong>${App.Utils.escapeHtml(s.nomeProduto)}</strong>
                      <small>${App.Utils.escapeHtml(s.comprador)} · ${App.Utils.formatDate(s.dataVenda)}</small>
                    </div>
                  </div>
                  <span class="recent-sale-value">${App.Utils.formatCurrency(s.valorVendido)}</span>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;

    App.Utils.refreshIcons();
    } catch (e) {
      console.error(e);
      container.innerHTML = `
        <div class="empty-state">
          <i data-lucide="alert-triangle" style="width:40px;height:40px;color:var(--danger)"></i>
          <h3 style="color:var(--danger)">Erro ao carregar dados</h3>
          <p>Verifique sua conexão com a internet ou o console.</p>
        </div>
      `;
      App.Utils.refreshIcons();
    }
  }
};
