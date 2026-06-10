/* =============================================
   STORE — Camada de dados (Supabase)
   ============================================= */
window.App = window.App || {};

App.Store = {
  /* ---- PRODUCTS ---- */

  async getProducts() {
    try {
      const { data, error } = await window.supabaseClient
        .from('products')
        .select('*')
        .order('dataCadastro', { ascending: false });
      if (error) {
        console.error('Supabase error:', error);
        return [];
      }
      return data || [];
    } catch (e) {
      console.error(e);
      return [];
    }
  },

  async getProduct(id) {
    try {
      const { data, error } = await window.supabaseClient
        .from('products')
        .select('*')
        .eq('id', id)
        .single();
      if (error) return null;
      return data;
    } catch {
      return null;
    }
  },

  async saveProduct(product) {
    if (!product.id) {
      product.id = App.Utils.generateId();
      product.dataCadastro = App.Utils.todayISO();
    } else {
      const existing = await this.getProduct(product.id);
      if (existing) {
        product.dataCadastro = existing.dataCadastro;
      }
    }

    const { data, error } = await window.supabaseClient
      .from('products')
      .upsert(product)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteProduct(id) {
    const { error } = await window.supabaseClient
      .from('products')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  async updateStock(productId, quantityChange) {
    const product = await this.getProduct(productId);
    if (product) {
      const newQuantity = Math.max(0, product.quantidade + quantityChange);
      await window.supabaseClient
        .from('products')
        .update({ quantidade: newQuantity })
        .eq('id', productId);
    }
  },

  async searchProducts(query) {
    const q = query.toLowerCase().trim();
    const products = await this.getProducts();
    if (!q) return products;
    return products.filter(p =>
      p.nome.toLowerCase().includes(q) ||
      (p.cor && p.cor.toLowerCase().includes(q)) ||
      (p.variante && p.variante.toLowerCase().includes(q))
    );
  },

  async getProductsWithLowStock(threshold = 3) {
    try {
      const { data, error } = await window.supabaseClient
        .from('products')
        .select('*')
        .gt('quantidade', 0)
        .lt('quantidade', threshold);
      if (error) return [];
      return data || [];
    } catch {
      return [];
    }
  },

  async getProductsOutOfStock() {
    try {
      const { data, error } = await window.supabaseClient
        .from('products')
        .select('*')
        .eq('quantidade', 0);
      if (error) return [];
      return data || [];
    } catch {
      return [];
    }
  },

  async getTotalStockValue() {
    const products = await this.getProducts();
    return products.reduce((sum, p) => sum + (p.custo * p.quantidade), 0);
  },

  async getTotalProductCount() {
    const products = await this.getProducts();
    return products.reduce((sum, p) => sum + p.quantidade, 0);
  },

  /* ---- SALES ---- */

  async getSales() {
    try {
      const { data, error } = await window.supabaseClient
        .from('sales')
        .select('*')
        .order('dataVenda', { ascending: false });
      if (error) return [];
      return data || [];
    } catch {
      return [];
    }
  },

  async saveSale(sale) {
    sale.id = App.Utils.generateId();
    const custoTotal = sale.custoUnitario * sale.quantidade;
    const despesasTotal = (sale.despesas || []).reduce((s, d) => s + (parseFloat(d.valor) || 0), 0);
    sale.lucro = sale.valorVendido - custoTotal - despesasTotal;

    const { data, error } = await window.supabaseClient
      .from('sales')
      .insert(sale)
      .select()
      .single();

    if (error) throw error;
    await this.updateStock(sale.produtoId, -sale.quantidade);
    return data;
  },

  async cancelSale(id) {
    try {
      const { data: sale } = await window.supabaseClient
        .from('sales')
        .select('*')
        .eq('id', id)
        .single();

      if (!sale) return false;

      await this.updateStock(sale.produtoId, sale.quantidade);
      
      const { error } = await window.supabaseClient
        .from('sales')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return true;
    } catch {
      return false;
    }
  },

  async getSalesFiltered(filters = {}) {
    try {
      let query = window.supabaseClient.from('sales').select('*');
      
      if (filters.startDate) {
        query = query.gte('dataVenda', filters.startDate);
      }
      if (filters.endDate) {
        query = query.lte('dataVenda', filters.endDate);
      }
      if (filters.produtoId) {
        query = query.eq('produtoId', filters.produtoId);
      }
      
      const { data, error } = await query.order('dataVenda', { ascending: false });
      if (error) return [];
      
      let sales = data || [];
      
      if (filters.comprador) {
        const q = filters.comprador.toLowerCase().trim();
        sales = sales.filter(s => s.comprador && s.comprador.toLowerCase().includes(q));
      }
      if (filters.nomeProduto) {
        const q = filters.nomeProduto.toLowerCase().trim();
        sales = sales.filter(s => s.nomeProduto && s.nomeProduto.toLowerCase().includes(q));
      }
      return sales;
    } catch {
      return [];
    }
  },

  async getFinancialSummary(startDate, endDate) {
    const filters = {};
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;

    const sales = await this.getSalesFiltered(filters);

    const faturamento = sales.reduce((s, v) => s + (parseFloat(v.valorVendido) || 0), 0);
    const custoTotal = sales.reduce((s, v) => s + ((parseFloat(v.custoUnitario) || 0) * v.quantidade), 0);
    const despesasTotal = sales.reduce((s, v) =>
      s + (v.despesas || []).reduce((ds, d) => ds + (parseFloat(d.valor) || 0), 0)
    , 0);
    const lucroLiquido = faturamento - custoTotal - despesasTotal;

    const despesasPorCategoria = {};
    sales.forEach(v => {
      (v.despesas || []).forEach(d => {
        const tipo = d.tipo || 'Outro';
        despesasPorCategoria[tipo] = (despesasPorCategoria[tipo] || 0) + (parseFloat(d.valor) || 0);
      });
    });

    const mensal = {};
    sales.forEach(v => {
      const month = v.dataVenda.substring(0, 7); 
      if (!mensal[month]) {
        mensal[month] = { faturamento: 0, custo: 0, lucro: 0 };
      }
      mensal[month].faturamento += parseFloat(v.valorVendido) || 0;
      mensal[month].custo += (parseFloat(v.custoUnitario) || 0) * v.quantidade;
      const desp = (v.despesas || []).reduce((s, d) => s + (parseFloat(d.valor) || 0), 0);
      mensal[month].lucro += (parseFloat(v.valorVendido) || 0) - ((parseFloat(v.custoUnitario) || 0) * v.quantidade) - desp;
    });

    return {
      totalVendas: sales.length,
      faturamento,
      custoTotal,
      despesasTotal,
      lucroLiquido,
      despesasPorCategoria,
      mensal,
      sales
    };
  },

  async getCurrentMonthSales() {
    const now = new Date();
    const startDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const endDate = App.Utils.todayISO();
    return await this.getSalesFiltered({ startDate, endDate });
  }
};
