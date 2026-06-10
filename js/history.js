/* =============================================
   HISTORY — Histórico de Vendas
   ============================================= */
window.App = window.App || {};

App.History = {
  async render() {
    const container = document.getElementById('page-content');
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="loader-2" class="spin" style="width:40px;height:40px"></i>
      </div>
    `;
    App.Utils.refreshIcons();

    const sales = await App.Store.getSales();

    container.innerHTML = `
      <!-- Filters -->
      <div class="filters-bar">
        <div class="form-group">
          <label class="form-label">Data Inicial</label>
          <input class="form-input" type="date" id="filter-start-date">
        </div>
        <div class="form-group">
          <label class="form-label">Data Final</label>
          <input class="form-input" type="date" id="filter-end-date">
        </div>
        <div class="form-group">
          <label class="form-label">Comprador</label>
          <input class="form-input" type="text" id="filter-buyer" placeholder="Nome do comprador">
        </div>
        <div class="form-group">
          <label class="form-label">Produto</label>
          <input class="form-input" type="text" id="filter-product" placeholder="Nome do produto">
        </div>
        <div class="filter-actions">
          <button class="btn btn-primary btn-sm" onclick="App.History.applyFilters()">
            <i data-lucide="search" style="width:16px;height:16px"></i> Filtrar
          </button>
          <button class="btn btn-secondary btn-sm" onclick="App.History.clearFilters()">
            <i data-lucide="x" style="width:16px;height:16px"></i> Limpar
          </button>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex items-center justify-between mb-2 flex-wrap gap-1">
        <div id="history-count" class="text-secondary" style="font-size:0.875rem"></div>
        <div class="btn-group">
          <button class="btn btn-secondary btn-sm" onclick="App.History.exportCSV()">
            <i data-lucide="download" style="width:16px;height:16px"></i> Exportar CSV
          </button>
          <button class="btn btn-secondary btn-sm" onclick="window.print()">
            <i data-lucide="printer" style="width:16px;height:16px"></i> Imprimir
          </button>
        </div>
      </div>

      <!-- Sales Table -->
      <div id="history-table-container">
        ${this._renderTable(sales)}
      </div>
    `;

    App.Utils.refreshIcons();
  },

  _renderTable(sales) {
    if (sales.length === 0) {
      // Update count
      setTimeout(() => {
        const countEl = document.getElementById('history-count');
        if (countEl) countEl.textContent = 'Nenhuma venda encontrada';
      }, 0);

      return `
        <div class="empty-state">
          <i data-lucide="receipt" style="width:64px;height:64px"></i>
          <h3>Nenhuma venda registrada</h3>
          <p>As vendas aparecerão aqui após serem registradas.</p>
        </div>
      `;
    }

    setTimeout(() => {
      const countEl = document.getElementById('history-count');
      if (countEl) countEl.textContent = `${sales.length} venda${sales.length > 1 ? 's' : ''} encontrada${sales.length > 1 ? 's' : ''}`;
    }, 0);

    return `
      <div class="table-container">
        <table class="table">
          <thead>
            <tr>
              <th>Data</th>
              <th>Produto</th>
              <th>Comprador</th>
              <th class="text-center">Qtd</th>
              <th class="text-right">Valor Vendido</th>
              <th class="text-right">Despesas</th>
              <th class="text-right">Lucro</th>
              <th class="text-center">Ações</th>
            </tr>
          </thead>
          <tbody>
            ${sales.map(s => {
              const despesas = (s.despesas || []).reduce((sum, d) => sum + (parseFloat(d.valor) || 0), 0);
              return `
                <tr>
                  <td>${App.Utils.formatDate(s.dataVenda)}</td>
                  <td>
                    <div class="product-cell">
                      <img src="${s.fotoProduto || ''}" alt="" onerror="this.style.display='none'">
                      <span>${App.Utils.escapeHtml(s.nomeProduto)}</span>
                    </div>
                  </td>
                  <td>${App.Utils.escapeHtml(s.comprador)}</td>
                  <td class="text-center">${s.quantidade}</td>
                  <td class="text-right">${App.Utils.formatCurrency(s.valorVendido)}</td>
                  <td class="text-right">${despesas > 0 ? App.Utils.formatCurrency(despesas) : '—'}</td>
                  <td class="text-right">
                    <span class="${s.lucro >= 0 ? 'text-success' : 'text-danger'} text-bold">
                      ${App.Utils.formatCurrency(s.lucro)}
                    </span>
                  </td>
                  <td class="text-center">
                    <button class="btn btn-ghost btn-sm btn-icon" onclick="App.History.cancelSale('${s.id}')" title="Cancelar/Estornar">
                      <i data-lucide="rotate-ccw" style="width:16px;height:16px;color:var(--danger)"></i>
                    </button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  },

  async applyFilters() {
    const filters = {
      startDate: document.getElementById('filter-start-date').value || undefined,
      endDate: document.getElementById('filter-end-date').value || undefined,
      comprador: document.getElementById('filter-buyer').value || undefined,
      nomeProduto: document.getElementById('filter-product').value || undefined,
    };

    const tableContainer = document.getElementById('history-table-container');
    tableContainer.innerHTML = `
      <div class="empty-state" style="padding:40px">
        <i data-lucide="loader-2" class="spin" style="width:40px;height:40px"></i>
      </div>
    `;
    App.Utils.refreshIcons();

    const sales = await App.Store.getSalesFiltered(filters);
    tableContainer.innerHTML = this._renderTable(sales);
    App.Utils.refreshIcons();
  },

  clearFilters() {
    document.getElementById('filter-start-date').value = '';
    document.getElementById('filter-end-date').value = '';
    document.getElementById('filter-buyer').value = '';
    document.getElementById('filter-product').value = '';
    this.applyFilters();
  },

  async cancelSale(id) {
    App.Utils.showConfirm(
      'Cancelar Venda',
      'Deseja cancelar/estornar esta venda? O estoque será restaurado e a venda removida do histórico.',
      async () => {
        try {
          const success = await App.Store.cancelSale(id);
          if (success) {
            App.Utils.showToast('Venda cancelada e estoque restaurado', 'success');
            this.applyFilters(); // Re-render with current filters
          } else {
            App.Utils.showToast('Erro ao cancelar venda', 'error');
          }
        } catch (err) {
          console.error(err);
          App.Utils.showToast('Erro ao cancelar venda', 'error');
        }
      },
      'danger'
    );
  },

  async exportCSV() {
    const filters = {
      startDate: document.getElementById('filter-start-date')?.value || undefined,
      endDate: document.getElementById('filter-end-date')?.value || undefined,
      comprador: document.getElementById('filter-buyer')?.value || undefined,
      nomeProduto: document.getElementById('filter-product')?.value || undefined,
    };

    const sales = await App.Store.getSalesFiltered(filters);

    if (sales.length === 0) {
      App.Utils.showToast('Nenhuma venda para exportar', 'warning');
      return;
    }

    const columns = [
      { label: 'Data', value: (s) => App.Utils.formatDate(s.dataVenda) },
      { label: 'Produto', value: (s) => s.nomeProduto },
      { label: 'Comprador', value: (s) => s.comprador },
      { label: 'Quantidade', value: (s) => s.quantidade },
      { label: 'Valor Vendido', value: (s) => s.valorVendido.toFixed(2).replace('.', ',') },
      { label: 'Custo Unit.', value: (s) => s.custoUnitario.toFixed(2).replace('.', ',') },
      { label: 'Custo Total', value: (s) => (s.custoUnitario * s.quantidade).toFixed(2).replace('.', ',') },
      { label: 'Despesas', value: (s) => {
        const d = (s.despesas || []).reduce((sum, d) => sum + (parseFloat(d.valor) || 0), 0);
        return d.toFixed(2).replace('.', ',');
      }},
      { label: 'Lucro', value: (s) => s.lucro.toFixed(2).replace('.', ',') },
    ];

    App.Utils.generateCSV(sales, columns);
    App.Utils.showToast('Arquivo CSV exportado!', 'success');
  }
};
