/* =============================================
   SALES — Wizard de Registro de Venda (3 passos)
   ============================================= */
window.App = window.App || {};

App.Sales = {
  currentStep: 1,
  selectedProduct: null,
  saleData: {},
  expenses: [],

  /**
   * Inicia o wizard de venda a partir da lista de produtos
   */
  async startSale(productId) {
    const product = await App.Store.getProduct(productId);
    if (!product) {
      App.Utils.showToast('Produto não encontrado', 'error');
      return;
    }
    if (product.quantidade === 0) {
      App.Utils.showToast('Este produto está sem estoque', 'error');
      return;
    }

    this.selectedProduct = product;
    this.currentStep = 1;
    this.saleData = {
      quantidade: 1,
      comprador: '',
      dataVenda: App.Utils.todayISO(),
      valorVendido: product.precoVenda
    };
    this.expenses = [];

    App.Router.navigate('sales', productId);
  },

  /**
   * Renderiza a página de seleção de produto (vindo do menu sidebar)
   */
  async renderProductSelection() {
    const container = document.getElementById('page-content');
    document.getElementById('page-title').textContent = 'Registrar Venda';
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="loader-2" class="spin" style="width:40px;height:40px"></i>
        <h3>Buscando estoque...</h3>
      </div>
    `;
    App.Utils.refreshIcons();

    const allProducts = await App.Store.getProducts();
    const products = allProducts.filter(p => p.quantidade > 0);

    container.innerHTML = `
      <div style="max-width:800px;margin:0 auto">
        <h2 class="mb-2">Selecione um produto para vender</h2>
        <p class="mb-3">Escolha o produto do estoque para iniciar o registro de venda.</p>

        ${products.length === 0 ? `
          <div class="empty-state">
            <i data-lucide="package-open" style="width:64px;height:64px"></i>
            <h3>Nenhum produto disponível</h3>
            <p>Todos os produtos estão sem estoque ou nenhum produto foi cadastrado.</p>
            <button class="btn btn-primary mt-2" onclick="App.Router.navigate('products')">
              <i data-lucide="plus" style="width:18px;height:18px"></i> Ir para Estoque
            </button>
          </div>
        ` : `
          <div class="search-box mb-3">
            <i data-lucide="search"></i>
            <input class="form-input" type="text" id="sale-product-search" placeholder="Buscar produto..." oninput="App.Sales.filterProducts(this.value)">
          </div>
          <div class="products-grid" id="sale-products-grid">
            ${this._renderSelectionCards(products)}
          </div>
        `}
      </div>
    `;

    App.Utils.refreshIcons();
  },

  _renderSelectionCards(products) {
    return products.map(p => `
      <div class="product-card" style="cursor:pointer" onclick="App.Sales.startSale('${p.id}')">
        <img src="${p.foto}" alt="${App.Utils.escapeHtml(p.nome)}" class="product-card-img">
        <div class="product-card-body">
          <div class="product-card-name">${App.Utils.escapeHtml(p.nome)}</div>
          <div class="product-card-variant">
            ${App.Utils.escapeHtml(p.cor || 'Padrão')}${p.variante ? ' · ' + App.Utils.escapeHtml(p.variante) : ''}
          </div>
          <div class="product-card-meta">
            <div class="product-card-price">${App.Utils.formatCurrency(p.precoVenda)}</div>
            <span class="badge badge-success">${p.quantidade} un.</span>
          </div>
        </div>
      </div>
    `).join('');
  },

  async filterProducts(query) {
    const allProducts = await App.Store.searchProducts(query);
    const products = allProducts.filter(p => p.quantidade > 0);
    const grid = document.getElementById('sale-products-grid');
    if (grid) {
      grid.innerHTML = this._renderSelectionCards(products);
      App.Utils.refreshIcons();
    }
  },

  /**
   * Renderiza o wizard de venda
   */
  async render(productId) {
    if (productId) {
      const container = document.getElementById('page-content');
      container.innerHTML = `
        <div class="empty-state">
          <i data-lucide="loader-2" class="spin" style="width:40px;height:40px"></i>
        </div>
      `;
      App.Utils.refreshIcons();

      const product = await App.Store.getProduct(productId);
      if (product) {
        this.selectedProduct = product;
        if (!this.saleData.comprador) {
          this.saleData = {
            quantidade: 1,
            comprador: '',
            dataVenda: App.Utils.todayISO(),
            valorVendido: product.precoVenda
          };
          this.expenses = [];
          this.currentStep = 1;
        }
      }
    }

    if (!this.selectedProduct) {
      this.renderProductSelection();
      return;
    }

    const container = document.getElementById('page-content');
    document.getElementById('page-title').textContent = 'Registrar Venda';

    container.innerHTML = `
      <div class="wizard-container">
        <button class="btn btn-ghost mb-3" onclick="App.Sales.cancel()">
          <i data-lucide="arrow-left" style="width:18px;height:18px"></i> Cancelar
        </button>

        <!-- Steps Indicator -->
        <div class="wizard-steps">
          <div class="wizard-step ${this.currentStep >= 1 ? 'active' : ''} ${this.currentStep > 1 ? 'completed' : ''}">
            <div class="wizard-step-number">${this.currentStep > 1 ? '✓' : '1'}</div>
            <span class="wizard-step-label">Dados da Venda</span>
          </div>
          <div class="wizard-divider ${this.currentStep > 1 ? 'completed' : ''}"></div>
          <div class="wizard-step ${this.currentStep >= 2 ? 'active' : ''} ${this.currentStep > 2 ? 'completed' : ''}">
            <div class="wizard-step-number">${this.currentStep > 2 ? '✓' : '2'}</div>
            <span class="wizard-step-label">Despesas</span>
          </div>
          <div class="wizard-divider ${this.currentStep > 2 ? 'completed' : ''}"></div>
          <div class="wizard-step ${this.currentStep >= 3 ? 'active' : ''}">
            <div class="wizard-step-number">3</div>
            <span class="wizard-step-label">Resumo</span>
          </div>
        </div>

        <!-- Product Header -->
        <div class="wizard-product-header">
          <img src="${this.selectedProduct.foto}" alt="" class="wizard-product-img">
          <div class="wizard-product-info">
            <h3>${App.Utils.escapeHtml(this.selectedProduct.nome)}</h3>
            <small>${this.selectedProduct.cor || 'Padrão'}${this.selectedProduct.variante ? ' · ' + this.selectedProduct.variante : ''} · Estoque: ${this.selectedProduct.quantidade} un.</small>
          </div>
        </div>

        <!-- Wizard Body -->
        <div class="wizard-body" id="wizard-body">
          ${this._renderStep()}
        </div>
      </div>
    `;

    App.Utils.refreshIcons();
  },

  _renderStep() {
    switch (this.currentStep) {
      case 1: return this._renderStep1();
      case 2: return this._renderStep2();
      case 3: return this._renderStep3();
      default: return '';
    }
  },

  _renderStep1() {
    return `
      <div class="card">
        <h3 class="mb-3">Dados da Venda</h3>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="sale-quantity">Quantidade *</label>
            <input class="form-input" type="number" id="sale-quantity" min="1" max="${this.selectedProduct.quantidade}" 
              value="${this.saleData.quantidade}" required>
            <p class="form-hint">Máximo: ${this.selectedProduct.quantidade} unidades</p>
          </div>
          <div class="form-group">
            <label class="form-label" for="sale-value">Valor Vendido (R$) *</label>
            <input class="form-input" type="number" id="sale-value" min="0" step="0.01" 
              value="${this.saleData.valorVendido}" required>
            <p class="form-hint">Sugerido: ${App.Utils.formatCurrency(this.selectedProduct.precoVenda)}</p>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="sale-buyer">Nome do Comprador *</label>
          <input class="form-input" type="text" id="sale-buyer" placeholder="Nome completo do comprador" 
            value="${App.Utils.escapeHtml(this.saleData.comprador)}" required>
        </div>

        <div class="form-group">
          <label class="form-label" for="sale-date">Data da Venda</label>
          <input class="form-input" type="date" id="sale-date" value="${this.saleData.dataVenda}">
        </div>
      </div>

      <div class="wizard-footer">
        <button class="btn btn-secondary" onclick="App.Sales.cancel()">Cancelar</button>
        <button class="btn btn-primary" onclick="App.Sales.nextStep()">
          Próximo <i data-lucide="arrow-right" style="width:18px;height:18px"></i>
        </button>
      </div>
    `;
  },

  _renderStep2() {
    const subtotal = this.expenses.reduce((s, d) => s + (parseFloat(d.valor) || 0), 0);

    return `
      <div class="card">
        <h3 class="mb-2">Despesas da Venda</h3>
        <p class="mb-3" style="color:var(--text-secondary);font-size:0.875rem">
          Adicione despesas relacionadas a esta venda (combustível, frete, etc). Este passo é opcional.
        </p>

        <div id="expenses-list">
          ${this.expenses.map((exp, i) => this._renderExpenseItem(exp, i)).join('')}
        </div>

        <button class="btn btn-secondary btn-sm mt-2" onclick="App.Sales.addExpense()">
          <i data-lucide="plus" style="width:16px;height:16px"></i> Adicionar Despesa
        </button>

        ${this.expenses.length > 0 ? `
          <div class="expenses-total">
            <span>Total de Despesas:</span>
            <strong>${App.Utils.formatCurrency(subtotal)}</strong>
          </div>
        ` : ''}
      </div>

      <div class="wizard-footer">
        <button class="btn btn-secondary" onclick="App.Sales.prevStep()">
          <i data-lucide="arrow-left" style="width:18px;height:18px"></i> Voltar
        </button>
        <button class="btn btn-primary" onclick="App.Sales.nextStep()">
          Próximo <i data-lucide="arrow-right" style="width:18px;height:18px"></i>
        </button>
      </div>
    `;
  },

  _renderExpenseItem(exp, index) {
    return `
      <div class="expense-item">
        <div class="form-group" style="margin:0">
          <label class="form-label" style="font-size:0.75rem">Tipo</label>
          <select class="form-select" onchange="App.Sales.updateExpense(${index}, 'tipo', this.value)">
            <option value="Combustível" ${exp.tipo === 'Combustível' ? 'selected' : ''}>Combustível</option>
            <option value="Frete/Entrega" ${exp.tipo === 'Frete/Entrega' ? 'selected' : ''}>Frete/Entrega</option>
            <option value="Embalagem" ${exp.tipo === 'Embalagem' ? 'selected' : ''}>Embalagem</option>
            <option value="Taxa" ${exp.tipo === 'Taxa' ? 'selected' : ''}>Taxa</option>
            <option value="Outro" ${exp.tipo === 'Outro' ? 'selected' : ''}>Outro</option>
          </select>
        </div>
        <div class="form-group" style="margin:0">
          <label class="form-label" style="font-size:0.75rem">Descrição</label>
          <input class="form-input" type="text" placeholder="Descrição" value="${App.Utils.escapeHtml(exp.descricao || '')}" 
            onchange="App.Sales.updateExpense(${index}, 'descricao', this.value)">
        </div>
        <div class="form-group" style="margin:0">
          <label class="form-label" style="font-size:0.75rem">Valor (R$)</label>
          <input class="form-input" type="number" min="0.01" step="0.01" value="${exp.valor || ''}" 
            onchange="App.Sales.updateExpense(${index}, 'valor', parseFloat(this.value) || 0)">
        </div>
        <button class="btn-remove-expense" onclick="App.Sales.removeExpense(${index})" title="Remover">
          <i data-lucide="x" style="width:18px;height:18px"></i>
        </button>
      </div>
    `;
  },

  _renderStep3() {
    const custoTotal = this.selectedProduct.custo * this.saleData.quantidade;
    const despesasTotal = this.expenses.reduce((s, d) => s + (parseFloat(d.valor) || 0), 0);
    const lucro = this.saleData.valorVendido - custoTotal - despesasTotal;

    return `
      <div class="summary-card">
        <h3 class="mb-3">Resumo da Venda</h3>

        <div class="summary-row">
          <span class="summary-row-label"><i data-lucide="package" style="width:16px;height:16px"></i> Produto</span>
          <span class="summary-row-value">${App.Utils.escapeHtml(this.selectedProduct.nome)}</span>
        </div>
        <div class="summary-row">
          <span class="summary-row-label"><i data-lucide="user" style="width:16px;height:16px"></i> Comprador</span>
          <span class="summary-row-value">${App.Utils.escapeHtml(this.saleData.comprador)}</span>
        </div>
        <div class="summary-row">
          <span class="summary-row-label"><i data-lucide="hash" style="width:16px;height:16px"></i> Quantidade</span>
          <span class="summary-row-value">${this.saleData.quantidade} un.</span>
        </div>
        <div class="summary-row">
          <span class="summary-row-label"><i data-lucide="calendar" style="width:16px;height:16px"></i> Data</span>
          <span class="summary-row-value">${App.Utils.formatDate(this.saleData.dataVenda)}</span>
        </div>
        <div class="summary-row">
          <span class="summary-row-label"><i data-lucide="dollar-sign" style="width:16px;height:16px"></i> Valor da Venda</span>
          <span class="summary-row-value text-success">${App.Utils.formatCurrency(this.saleData.valorVendido)}</span>
        </div>
        <div class="summary-row">
          <span class="summary-row-label"><i data-lucide="receipt" style="width:16px;height:16px"></i> Custo Total</span>
          <span class="summary-row-value text-danger">- ${App.Utils.formatCurrency(custoTotal)}</span>
        </div>
        ${despesasTotal > 0 ? `
          <div class="summary-row">
            <span class="summary-row-label"><i data-lucide="truck" style="width:16px;height:16px"></i> Despesas</span>
            <span class="summary-row-value text-danger">- ${App.Utils.formatCurrency(despesasTotal)}</span>
          </div>
        ` : ''}

        ${this.expenses.length > 0 ? `
          <div style="padding:8px 0">
            ${this.expenses.map(d => `
              <div style="display:flex;justify-content:space-between;font-size:0.8125rem;color:var(--text-tertiary);padding:2px 0 2px 28px">
                <span>${App.Utils.escapeHtml(d.tipo)}${d.descricao ? ' — ' + App.Utils.escapeHtml(d.descricao) : ''}</span>
                <span>${App.Utils.formatCurrency(d.valor)}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div class="summary-row total">
          <span class="summary-row-label">📈 Lucro Estimado</span>
          <span class="summary-row-value ${lucro >= 0 ? 'positive' : 'negative'}">${App.Utils.formatCurrency(lucro)}</span>
        </div>
      </div>

      <div class="wizard-footer">
        <button class="btn btn-secondary" onclick="App.Sales.prevStep()">
          <i data-lucide="arrow-left" style="width:18px;height:18px"></i> Voltar
        </button>
        <button class="btn btn-success btn-lg" onclick="App.Sales.confirmSale()">
          <i data-lucide="check-circle" style="width:20px;height:20px"></i> Confirmar Venda
        </button>
      </div>
    `;
  },

  nextStep() {
    // Validate current step
    if (this.currentStep === 1) {
      const qty = parseInt(document.getElementById('sale-quantity').value);
      const buyer = document.getElementById('sale-buyer').value.trim();
      const value = parseFloat(document.getElementById('sale-value').value);
      const date = document.getElementById('sale-date').value;

      if (!qty || qty < 1) {
        App.Utils.showToast('Informe a quantidade', 'error');
        return;
      }
      if (qty > this.selectedProduct.quantidade) {
        App.Utils.showToast(`Estoque insuficiente. Máximo: ${this.selectedProduct.quantidade}`, 'error');
        return;
      }
      if (!buyer) {
        App.Utils.showToast('Informe o nome do comprador', 'error');
        return;
      }
      if (!value || value <= 0) {
        App.Utils.showToast('Informe o valor vendido', 'error');
        return;
      }

      this.saleData = { quantidade: qty, comprador: buyer, valorVendido: value, dataVenda: date || App.Utils.todayISO() };
    }

    if (this.currentStep === 2) {
      // Validate expenses
      for (let i = 0; i < this.expenses.length; i++) {
        if (!this.expenses[i].valor || this.expenses[i].valor <= 0) {
          App.Utils.showToast(`Despesa ${i + 1} precisa ter valor maior que zero`, 'error');
          return;
        }
      }
    }

    this.currentStep++;
    this.render(this.selectedProduct.id);
  },

  prevStep() {
    // Save step 2 data before going back
    if (this.currentStep === 2) {
      this._saveExpensesFromDOM();
    }
    this.currentStep--;
    this.render(this.selectedProduct.id);
  },

  _saveExpensesFromDOM() {
    // Expenses are already saved via onchange handlers
  },

  addExpense() {
    this.expenses.push({ tipo: 'Combustível', descricao: '', valor: 0 });
    this.render(this.selectedProduct.id);
  },

  removeExpense(index) {
    this.expenses.splice(index, 1);
    this.render(this.selectedProduct.id);
  },

  updateExpense(index, field, value) {
    if (this.expenses[index]) {
      this.expenses[index][field] = value;
    }
    // Update subtotal display
    if (field === 'valor') {
      const subtotal = this.expenses.reduce((s, d) => s + (parseFloat(d.valor) || 0), 0);
      const totalEl = document.querySelector('.expenses-total strong');
      if (totalEl) totalEl.textContent = App.Utils.formatCurrency(subtotal);
    }
  },

  async confirmSale() {
    const btn = document.querySelector('.btn-success.btn-lg');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i data-lucide="loader-2" class="spin"></i> Registrando...';
    }

    const sale = {
      produtoId: this.selectedProduct.id,
      nomeProduto: this.selectedProduct.nome,
      fotoProduto: this.selectedProduct.foto,
      comprador: this.saleData.comprador,
      quantidade: this.saleData.quantidade,
      valorVendido: this.saleData.valorVendido,
      custoUnitario: this.selectedProduct.custo,
      despesas: this.expenses.filter(d => d.valor > 0),
      dataVenda: this.saleData.dataVenda
    };

    try {
      await App.Store.saveSale(sale);
      App.Utils.showToast('Venda registrada com sucesso! 🎉', 'success');

      // Reset
      this.selectedProduct = null;
      this.saleData = {};
      this.expenses = [];
      this.currentStep = 1;

      App.Router.navigate('history');
    } catch (err) {
      console.error(err);
      App.Utils.showToast('Erro ao registrar venda', 'error');
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i data-lucide="check-circle" style="width:20px;height:20px"></i> Confirmar Venda';
      }
    }
  },

  cancel() {
    this.selectedProduct = null;
    this.saleData = {};
    this.expenses = [];
    this.currentStep = 1;
    App.Router.navigate('products');
  }
};
