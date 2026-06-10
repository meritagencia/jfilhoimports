/* =============================================
   REPORTS — Relatório Financeiro + Gráficos
   ============================================= */
window.App = window.App || {};

App.Reports = {
  charts: {},

  async render() {
    const container = document.getElementById('page-content');
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="loader-2" class="spin" style="width:40px;height:40px"></i>
      </div>
    `;
    App.Utils.refreshIcons();

    const reportHtml = await this._renderReport();

    container.innerHTML = `
      <!-- Period Filter -->
      <div class="filters-bar">
        <div class="form-group">
          <label class="form-label">Período Inicial</label>
          <input class="form-input" type="date" id="report-start-date">
        </div>
        <div class="form-group">
          <label class="form-label">Período Final</label>
          <input class="form-input" type="date" id="report-end-date">
        </div>
        <div class="filter-actions">
          <button class="btn btn-primary btn-sm" onclick="App.Reports.update()">
            <i data-lucide="bar-chart-3" style="width:16px;height:16px"></i> Gerar Relatório
          </button>
          <button class="btn btn-secondary btn-sm" onclick="App.Reports.clearFilters()">
            <i data-lucide="x" style="width:16px;height:16px"></i> Limpar
          </button>
        </div>
      </div>

      <!-- Report Content -->
      <div id="report-content">
        ${reportHtml}
      </div>
    `;

    App.Utils.refreshIcons();
    await this._initCharts();
  },

  async update() {
    const startDate = document.getElementById('report-start-date').value || undefined;
    const endDate = document.getElementById('report-end-date').value || undefined;

    const content = document.getElementById('report-content');
    content.innerHTML = `
      <div class="empty-state">
        <i data-lucide="loader-2" class="spin" style="width:40px;height:40px"></i>
      </div>
    `;

    const reportHtml = await this._renderReport(startDate, endDate);
    content.innerHTML = reportHtml;
    App.Utils.refreshIcons();
    await this._initCharts(startDate, endDate);
  },

  clearFilters() {
    document.getElementById('report-start-date').value = '';
    document.getElementById('report-end-date').value = '';
    this.update();
  },

  async _renderReport(startDate, endDate) {
    const summary = await App.Store.getFinancialSummary(startDate, endDate);

    return `
      <!-- Summary Cards -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon success">
            <i data-lucide="dollar-sign" style="width:24px;height:24px"></i>
          </div>
          <div class="stat-info">
            <div class="stat-label">💰 Faturamento Total</div>
            <div class="stat-value">${App.Utils.formatCurrency(summary.faturamento)}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon danger">
            <i data-lucide="package" style="width:24px;height:24px"></i>
          </div>
          <div class="stat-info">
            <div class="stat-label">📦 Custo dos Produtos</div>
            <div class="stat-value">${App.Utils.formatCurrency(summary.custoTotal)}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon warning">
            <i data-lucide="truck" style="width:24px;height:24px"></i>
          </div>
          <div class="stat-info">
            <div class="stat-label">🚗 Despesas Operacionais</div>
            <div class="stat-value">${App.Utils.formatCurrency(summary.despesasTotal)}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon ${summary.lucroLiquido >= 0 ? 'accent' : 'danger'}">
            <i data-lucide="trending-up" style="width:24px;height:24px"></i>
          </div>
          <div class="stat-info">
            <div class="stat-label">📈 Lucro Líquido</div>
            <div class="stat-value ${summary.lucroLiquido >= 0 ? 'text-success' : 'text-danger'}">${App.Utils.formatCurrency(summary.lucroLiquido)}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon primary">
            <i data-lucide="shopping-cart" style="width:24px;height:24px"></i>
          </div>
          <div class="stat-info">
            <div class="stat-label">🛒 Total de Vendas</div>
            <div class="stat-value">${summary.totalVendas}</div>
          </div>
        </div>
      </div>

      <!-- Charts -->
      <div class="charts-grid">
        <div class="chart-card">
          <h3>📊 Faturamento × Custo × Lucro (Mensal)</h3>
          <div class="chart-wrapper">
            <canvas id="chart-monthly"></canvas>
          </div>
        </div>
        <div class="chart-card">
          <h3>🥧 Despesas por Categoria</h3>
          <div class="chart-wrapper">
            <canvas id="chart-expenses"></canvas>
          </div>
        </div>
      </div>

      <!-- Expense Categories -->
      ${Object.keys(summary.despesasPorCategoria).length > 0 ? `
        <h3 class="mb-2">Despesas por Categoria</h3>
        <div class="expenses-summary-grid mb-3">
          ${Object.entries(summary.despesasPorCategoria).map(([cat, val]) => {
            const icons = {
              'Combustível': 'fuel',
              'Frete/Entrega': 'truck',
              'Embalagem': 'package',
              'Taxa': 'percent',
              'Outro': 'more-horizontal'
            };
            return `
              <div class="expense-category-card">
                <div class="category-icon">
                  <i data-lucide="${icons[cat] || 'circle'}" style="width:20px;height:20px"></i>
                </div>
                <div class="category-name">${App.Utils.escapeHtml(cat)}</div>
                <div class="category-value">${App.Utils.formatCurrency(val)}</div>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}

      <!-- Sales Table -->
      ${summary.sales.length > 0 ? `
        <h3 class="mb-2">Vendas no Período</h3>
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Produto</th>
                <th>Comprador</th>
                <th class="text-center">Qtd</th>
                <th class="text-right">Valor Vendido</th>
                <th class="text-right">Custo</th>
                <th class="text-right">Despesas</th>
                <th class="text-right">Lucro</th>
              </tr>
            </thead>
            <tbody>
              ${summary.sales.map(s => {
                const despesas = (s.despesas || []).reduce((sum, d) => sum + (parseFloat(d.valor) || 0), 0);
                const custo = s.custoUnitario * s.quantidade;
                return `
                  <tr>
                    <td>
                      <div class="product-cell">
                        <img src="${s.fotoProduto || ''}" alt="" onerror="this.style.display='none'">
                        <span>${App.Utils.escapeHtml(s.nomeProduto)}</span>
                      </div>
                    </td>
                    <td>${App.Utils.escapeHtml(s.comprador)}</td>
                    <td class="text-center">${s.quantidade}</td>
                    <td class="text-right">${App.Utils.formatCurrency(s.valorVendido)}</td>
                    <td class="text-right">${App.Utils.formatCurrency(custo)}</td>
                    <td class="text-right">${despesas > 0 ? App.Utils.formatCurrency(despesas) : '—'}</td>
                    <td class="text-right">
                      <span class="${s.lucro >= 0 ? 'text-success' : 'text-danger'} text-bold">
                        ${App.Utils.formatCurrency(s.lucro)}
                      </span>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
            <tfoot>
              <tr style="font-weight:700;border-top:2px solid var(--border)">
                <td colspan="3">Totais</td>
                <td class="text-right">${App.Utils.formatCurrency(summary.faturamento)}</td>
                <td class="text-right">${App.Utils.formatCurrency(summary.custoTotal)}</td>
                <td class="text-right">${App.Utils.formatCurrency(summary.despesasTotal)}</td>
                <td class="text-right">
                  <span class="${summary.lucroLiquido >= 0 ? 'text-success' : 'text-danger'}">
                    ${App.Utils.formatCurrency(summary.lucroLiquido)}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      ` : `
        <div class="empty-state">
          <i data-lucide="bar-chart-3" style="width:64px;height:64px"></i>
          <h3>Sem dados para o período</h3>
          <p>Registre vendas para visualizar o relatório financeiro.</p>
        </div>
      `}
    `;
  },

  async _initCharts(startDate, endDate) {
    const summary = await App.Store.getFinancialSummary(startDate, endDate);

    // Destroy existing charts
    if (this.charts.monthly) this.charts.monthly.destroy();
    if (this.charts.expenses) this.charts.expenses.destroy();

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
    const textColor = isDark ? '#94a3b8' : '#64748b';

    // Monthly Bar Chart
    const monthlyCtx = document.getElementById('chart-monthly');
    if (monthlyCtx) {
      const months = Object.keys(summary.mensal).sort();
      const monthLabels = months.map(m => {
        const [y, mo] = m.split('-');
        const names = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
        return `${names[parseInt(mo) - 1]}/${y.substring(2)}`;
      });

      this.charts.monthly = new Chart(monthlyCtx, {
        type: 'bar',
        data: {
          labels: monthLabels.length > 0 ? monthLabels : ['Sem dados'],
          datasets: [
            {
              label: 'Faturamento',
              data: months.map(m => summary.mensal[m].faturamento),
              backgroundColor: 'rgba(99, 102, 241, 0.7)',
              borderColor: '#6366f1',
              borderWidth: 1,
              borderRadius: 6,
            },
            {
              label: 'Custo',
              data: months.map(m => summary.mensal[m].custo),
              backgroundColor: 'rgba(239, 68, 68, 0.5)',
              borderColor: '#ef4444',
              borderWidth: 1,
              borderRadius: 6,
            },
            {
              label: 'Lucro',
              data: months.map(m => summary.mensal[m].lucro),
              backgroundColor: 'rgba(16, 185, 129, 0.6)',
              borderColor: '#10b981',
              borderWidth: 1,
              borderRadius: 6,
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: textColor, font: { family: 'Inter', size: 12 } }
            }
          },
          scales: {
            x: {
              grid: { color: gridColor },
              ticks: { color: textColor, font: { family: 'Inter' } }
            },
            y: {
              grid: { color: gridColor },
              ticks: {
                color: textColor,
                font: { family: 'Inter' },
                callback: (v) => 'R$ ' + v.toLocaleString('pt-BR')
              }
            }
          }
        }
      });
    }

    // Expenses Pie Chart
    const expensesCtx = document.getElementById('chart-expenses');
    if (expensesCtx) {
      const categories = Object.keys(summary.despesasPorCategoria);
      const values = Object.values(summary.despesasPorCategoria);
      const colors = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#06b6d4', '#8b5cf6'];

      this.charts.expenses = new Chart(expensesCtx, {
        type: 'doughnut',
        data: {
          labels: categories.length > 0 ? categories : ['Sem despesas'],
          datasets: [{
            data: values.length > 0 ? values : [1],
            backgroundColor: values.length > 0 ? colors.slice(0, categories.length) : ['rgba(148,163,184,0.2)'],
            borderColor: isDark ? '#1e293b' : '#ffffff',
            borderWidth: 3,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '60%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                color: textColor,
                font: { family: 'Inter', size: 12 },
                padding: 16,
                usePointStyle: true,
                pointStyleWidth: 12,
              }
            },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                  const pct = ((ctx.raw / total) * 100).toFixed(1);
                  return `${ctx.label}: R$ ${ctx.raw.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (${pct}%)`;
                }
              }
            }
          }
        }
      });
    }
  }
};
