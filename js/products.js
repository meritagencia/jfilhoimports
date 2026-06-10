/* =============================================
   PRODUCTS — CRUD de Produtos / Estoque
   ============================================= */
window.App = window.App || {};

App.Products = {
  currentImage: null,

  async render() {
    const container = document.getElementById('page-content');
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="loader-2" class="spin" style="width:40px;height:40px"></i>
        <h3>Carregando Produtos...</h3>
      </div>
    `;
    App.Utils.refreshIcons();

    try {
      const products = await App.Store.getProducts();

    container.innerHTML = `
      <div class="products-toolbar">
        <div class="search-box">
          <i data-lucide="search"></i>
          <input class="form-input" type="text" id="product-search" placeholder="Buscar produto por nome..." oninput="App.Products.handleSearch(this.value)">
        </div>
        <button class="btn btn-primary" onclick="App.Products.renderForm()">
          <i data-lucide="plus" style="width:18px;height:18px"></i>
          Novo Produto
        </button>
      </div>

      <div id="products-list" class="products-grid">
        ${this._renderProductCards(products)}
      </div>
    `;

    } catch (err) {
      console.error(err);
      container.innerHTML = `
        <div class="empty-state">
          <i data-lucide="alert-triangle" style="width:40px;height:40px;color:var(--danger)"></i>
          <h3 style="color:var(--danger)">Erro ao carregar produtos</h3>
        </div>
      `;
    }
    App.Utils.refreshIcons();
  },

  _renderProductCards(products) {
    if (products.length === 0) {
      return `
        <div class="empty-state" style="grid-column: 1 / -1">
          <i data-lucide="package-open" style="width:64px;height:64px"></i>
          <h3>Nenhum produto cadastrado</h3>
          <p>Comece adicionando seu primeiro produto ao estoque.</p>
          <button class="btn btn-primary mt-2" onclick="App.Products.renderForm()">
            <i data-lucide="plus" style="width:18px;height:18px"></i>
            Cadastrar Produto
          </button>
        </div>
      `;
    }

    return products.map(p => {
      let stockBadge;
      if (p.quantidade === 0) {
        stockBadge = '<span class="badge badge-danger">Sem estoque</span>';
      } else if (p.quantidade < 3) {
        stockBadge = `<span class="badge badge-warning">${p.quantidade} un.</span>`;
      } else {
        stockBadge = `<span class="badge badge-success">${p.quantidade} un.</span>`;
      }

      return `
        <div class="product-card">
          <img src="${p.foto}" alt="${App.Utils.escapeHtml(p.nome)}" class="product-card-img">
          <div class="product-card-body">
            <div class="product-card-name">${App.Utils.escapeHtml(p.nome)}</div>
            <div class="product-card-variant">
              ${[p.cor, p.variante].filter(v => v && v.trim() !== '').map(v => App.Utils.escapeHtml(v)).join(' · ') || 'Sem variante'}
            </div>
            <div class="product-card-meta">
              <div>
                <div class="product-card-price">${App.Utils.formatCurrency(p.precoVenda)}</div>
                <div class="product-card-cost">Custo: ${App.Utils.formatCurrency(p.custo)}</div>
              </div>
            </div>
            <div class="product-card-stock">
              <i data-lucide="box" style="width:16px;height:16px;color:var(--text-tertiary)"></i>
              <span>Estoque:</span>
              ${stockBadge}
            </div>
            <div class="product-card-actions">
              <button class="btn btn-secondary btn-sm" onclick="App.Products.renderForm('${p.id}')">
                <i data-lucide="pencil" style="width:14px;height:14px"></i> Editar
              </button>
              <button class="btn btn-sm ${p.quantidade > 0 ? 'btn-success' : 'btn-secondary'}" 
                onclick="App.Sales.startSale('${p.id}')"
                ${p.quantidade === 0 ? 'disabled title="Sem estoque disponível"' : ''}>
                <i data-lucide="shopping-cart" style="width:14px;height:14px"></i> Vender
              </button>
              <button class="btn btn-ghost btn-sm btn-icon" onclick="App.Products.handleDelete('${p.id}')" title="Excluir">
                <i data-lucide="trash-2" style="width:16px;height:16px;color:var(--danger)"></i>
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  },

  async handleSearch(query) {
    const products = await App.Store.searchProducts(query);
    const list = document.getElementById('products-list');
    if (list) {
      list.innerHTML = this._renderProductCards(products);
      App.Utils.refreshIcons();
    }
  },

  async renderForm(productId) {
    const isEdit = !!productId;
    
    const container = document.getElementById('page-content');
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="loader-2" class="spin" style="width:40px;height:40px"></i>
        <h3>Carregando...</h3>
      </div>
    `;
    App.Utils.refreshIcons();

    let product = null;
    if (isEdit) {
      product = await App.Store.getProduct(productId);
    }

    if (isEdit && !product) {
      App.Utils.showToast('Produto não encontrado', 'error');
      return;
    }

    this.currentImage = isEdit && product ? product.foto : null;

    document.getElementById('page-title').textContent = isEdit ? 'Editar Produto' : 'Novo Produto';

    container.innerHTML = `
      <div style="max-width:700px;margin:0 auto">
        <button class="btn btn-ghost mb-3" onclick="App.Router.navigate('products')">
          <i data-lucide="arrow-left" style="width:18px;height:18px"></i> Voltar ao Estoque
        </button>

        <div class="card">
          <h2 class="mb-3">${isEdit ? 'Editar Produto' : 'Cadastrar Novo Produto'}</h2>

          <form id="product-form" onsubmit="App.Products.handleSubmit(event, '${productId || ''}')">
            <!-- Image Upload -->
            <div class="form-group">
              <label class="form-label">Foto do Produto *</label>
              <div class="image-upload-area ${this.currentImage ? 'has-image' : ''}" id="image-upload-area" onclick="document.getElementById('product-image').click()">
                ${this.currentImage ? `
                  <div class="image-preview-wrapper">
                    <img src="${this.currentImage}" alt="Preview" class="image-preview" id="image-preview">
                    <button type="button" class="image-remove-btn" onclick="event.stopPropagation(); App.Products.removeImage()">✕</button>
                  </div>
                ` : `
                  <i data-lucide="image-plus" style="width:48px;height:48px"></i>
                  <p>Clique para selecionar uma imagem</p>
                  <small>JPG, PNG ou WebP — máx. 5MB</small>
                `}
              </div>
              <input type="file" id="product-image" accept="image/*" style="display:none" onchange="App.Products.handleImageUpload(event)">
              <p class="form-hint" id="image-hint" style="color:var(--danger);display:${this.currentImage ? 'none' : 'block'}">
                * A foto é obrigatória para salvar o produto
              </p>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="product-category">Categoria do Produto *</label>
                <select class="form-input" id="product-category" onchange="App.Products.handleCategoryChange(this.value)" required>
                  <option value="eletronicos" ${product && product.categoria === 'eletronicos' ? 'selected' : ''}>Eletrônicos / Smartphones</option>
                  <option value="perfumes" ${product && product.categoria === 'perfumes' ? 'selected' : ''}>Perfumes / Cosméticos</option>
                  <option value="vestuario" ${product && product.categoria === 'vestuario' ? 'selected' : ''}>Vestuário / Calçados</option>
                  <option value="outros" ${product && (!product.categoria || product.categoria === 'outros') ? 'selected' : ''}>Outros Produtos</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="product-name">Nome do Produto *</label>
                <input class="form-input" type="text" id="product-name" placeholder='Ex: iPhone 15 Pro Max' value="${isEdit ? App.Utils.escapeHtml(product.nome) : ''}" required>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" id="label-product-color" for="product-color">Cor</label>
                <input class="form-input" type="text" id="product-color" placeholder="Preto, Titânio, etc" value="${isEdit ? App.Utils.escapeHtml(product.cor || '') : ''}">
              </div>
              <div class="form-group">
                <label class="form-label" id="label-product-variant" for="product-variant">Armazenamento / Variante</label>
                <input class="form-input" type="text" id="product-variant" placeholder='Ex: 256GB' value="${isEdit ? App.Utils.escapeHtml(product.variante || '') : ''}">
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="product-quantity">Quantidade em Estoque *</label>
              <input class="form-input" type="number" id="product-quantity" min="0" step="1" placeholder="0" value="${isEdit ? product.quantidade : ''}" required>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="product-cost">Custo Unitário (R$) *</label>
                <input class="form-input" type="number" id="product-cost" min="0" step="0.01" placeholder="0,00" value="${isEdit ? product.custo : ''}" required>
              </div>
              <div class="form-group">
                <label class="form-label" for="product-price">Preço de Venda (R$) *</label>
                <input class="form-input" type="number" id="product-price" min="0" step="0.01" placeholder="0,00" value="${isEdit ? product.precoVenda : ''}" required>
              </div>
            </div>

            <div class="btn-group" style="justify-content:flex-end;margin-top:24px">
              <button type="button" class="btn btn-secondary" onclick="App.Router.navigate('products')">Cancelar</button>
              <button type="submit" class="btn btn-primary" id="btn-save-product" ${!this.currentImage ? 'disabled' : ''}>
                <i data-lucide="save" style="width:18px;height:18px"></i>
                ${isEdit ? 'Salvar Alterações' : 'Cadastrar Produto'}
              </button>
            </div>
          </form>
        </div>
      </div>
    `;

    App.Utils.refreshIcons();
    // Initialize dynamic labels
    setTimeout(() => {
      const catSelect = document.getElementById('product-category');
      if (catSelect) this.handleCategoryChange(catSelect.value);
    }, 0);
  },

  handleCategoryChange(category) {
    const lblColor = document.getElementById('label-product-color');
    const inputColor = document.getElementById('product-color');
    const lblVariant = document.getElementById('label-product-variant');
    const inputVariant = document.getElementById('product-variant');
    const inputName = document.getElementById('product-name');

    if (!lblColor || !lblVariant) return;

    switch (category) {
      case 'eletronicos':
        lblColor.textContent = 'Cor';
        inputColor.placeholder = 'Titânio, Preto, Branco';
        lblVariant.textContent = 'Armazenamento / Variante';
        inputVariant.placeholder = 'Ex: 256GB, 512GB';
        inputName.placeholder = 'Ex: iPhone 15 Pro Max';
        break;
      case 'perfumes':
        lblColor.textContent = 'Concentração / Tipo';
        inputColor.placeholder = 'EDP, EDT, Parfum';
        lblVariant.textContent = 'Tamanho / Volume';
        inputVariant.placeholder = 'Ex: 100ml, 50ml';
        inputName.placeholder = 'Ex: 212 VIP Black Carolina Herrera';
        break;
      case 'vestuario':
        lblColor.textContent = 'Cor / Estampa';
        inputColor.placeholder = 'Preto, Estampa Floral';
        lblVariant.textContent = 'Tamanho';
        inputVariant.placeholder = 'Ex: P, M, G, 42, 44';
        inputName.placeholder = 'Ex: Camiseta Reserva Básica';
        break;
      case 'outros':
      default:
        lblColor.textContent = 'Característica 1 (Opcional)';
        inputColor.placeholder = 'Padrão';
        lblVariant.textContent = 'Característica 2 (Opcional)';
        inputVariant.placeholder = 'Ex: Único';
        inputName.placeholder = 'Nome do Produto';
        break;
    }
  },

  async handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      App.Utils.showToast('Imagem muito grande. Máximo 5MB.', 'error');
      return;
    }

    try {
      const base64 = await App.Utils.compressImage(file, 500, 0.75);
      this.currentImage = base64;

      const area = document.getElementById('image-upload-area');
      area.classList.add('has-image');
      area.innerHTML = `
        <div class="image-preview-wrapper">
          <img src="${base64}" alt="Preview" class="image-preview" id="image-preview">
          <button type="button" class="image-remove-btn" onclick="event.stopPropagation(); App.Products.removeImage()">✕</button>
        </div>
      `;

      document.getElementById('image-hint').style.display = 'none';
      document.getElementById('btn-save-product').disabled = false;
    } catch (err) {
      App.Utils.showToast('Erro ao processar imagem', 'error');
    }
  },

  removeImage() {
    this.currentImage = null;
    const area = document.getElementById('image-upload-area');
    area.classList.remove('has-image');
    area.innerHTML = `
      <i data-lucide="image-plus" style="width:48px;height:48px"></i>
      <p>Clique para selecionar uma imagem</p>
      <small>JPG, PNG ou WebP — máx. 5MB</small>
    `;
    document.getElementById('product-image').value = '';
    document.getElementById('image-hint').style.display = 'block';
    document.getElementById('btn-save-product').disabled = true;
    App.Utils.refreshIcons();
  },

  async handleSubmit(e, productId) {
    e.preventDefault();

    if (!this.currentImage) {
      App.Utils.showToast('Adicione uma foto do produto', 'error');
      return;
    }

    const btn = document.getElementById('btn-save-product');
    btn.disabled = true;
    const oldHtml = btn.innerHTML;
    btn.innerHTML = '<i data-lucide="loader-2" class="spin"></i> Salvando...';
    App.Utils.refreshIcons();

    const product = {
      id: productId || undefined,
      categoria: document.getElementById('product-category').value,
      nome: document.getElementById('product-name').value.trim(),
      cor: document.getElementById('product-color').value.trim(),
      variante: document.getElementById('product-variant').value.trim(),
      quantidade: parseInt(document.getElementById('product-quantity').value) || 0,
      custo: parseFloat(document.getElementById('product-cost').value) || 0,
      precoVenda: parseFloat(document.getElementById('product-price').value) || 0,
      foto: this.currentImage
    };

    if (!product.nome || product.custo <= 0 || product.precoVenda <= 0) {
      App.Utils.showToast('Preencha os campos obrigatórios corretamente', 'error');
      btn.disabled = false;
      btn.innerHTML = oldHtml;
      App.Utils.refreshIcons();
      return;
    }

    try {
      await App.Store.saveProduct(product);
      App.Utils.showToast(
        productId ? 'Produto atualizado com sucesso!' : 'Produto cadastrado com sucesso!',
        'success'
      );
      App.Router.navigate('products');
    } catch (err) {
      console.error(err);
      App.Utils.showToast('Erro ao salvar produto.', 'error');
      btn.disabled = false;
      btn.innerHTML = oldHtml;
      App.Utils.refreshIcons();
    }
  },

  async handleDelete(id) {
    const product = await App.Store.getProduct(id);
    if (!product) return;

    App.Utils.showConfirm(
      'Excluir Produto',
      `Deseja excluir "${product.nome}"? Esta ação não pode ser desfeita.`,
      async () => {
        try {
          await App.Store.deleteProduct(id);
          App.Utils.showToast('Produto excluído', 'success');
          this.render();
        } catch (err) {
          console.error(err);
          App.Utils.showToast('Erro ao excluir produto.', 'error');
        }
      },
      'danger'
    );
  }
};
