/* =============================================
   UTILS — Toast, Confirm, Formatadores
   ============================================= */
window.App = window.App || {};

App.Utils = {
  /**
   * Gera um ID único
   */
  generateId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return 'xxxx-xxxx-xxxx'.replace(/x/g, () =>
      Math.floor(Math.random() * 16).toString(16)
    );
  },

  /**
   * Formata valor como moeda BRL
   */
  formatCurrency(value) {
    const num = parseFloat(value) || 0;
    return num.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  },

  /**
   * Formata data para dd/mm/aaaa
   */
  formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('pt-BR');
  },

  /**
   * Retorna data atual no formato yyyy-mm-dd
   */
  todayISO() {
    const d = new Date();
    return d.toISOString().split('T')[0];
  },

  /**
   * Exibe toast notification
   */
  showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const iconMap = {
      success: 'check-circle',
      error: 'x-circle',
      warning: 'alert-triangle',
      info: 'info'
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <i data-lucide="${iconMap[type] || 'info'}" class="toast-icon"></i>
      <span class="toast-message">${message}</span>
      <button class="toast-close" onclick="this.closest('.toast').remove()">
        <i data-lucide="x" style="width:16px;height:16px"></i>
      </button>
      <div class="toast-progress"></div>
    `;

    container.appendChild(toast);
    if (typeof lucide !== 'undefined') lucide.createIcons({ nameAttr: 'data-lucide' });

    // Auto remove
    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
      }
    }, 3500);
  },

  /**
   * Exibe modal de confirmação
   */
  showConfirm(title, message, onConfirm, type = 'warning') {
    const modal = document.getElementById('confirm-modal');
    const iconEl = document.getElementById('confirm-modal-icon');
    const titleEl = document.getElementById('confirm-modal-title');
    const msgEl = document.getElementById('confirm-modal-message');
    const btnCancel = document.getElementById('confirm-cancel');
    const btnOk = document.getElementById('confirm-ok');

    const iconMap = {
      warning: 'alert-triangle',
      danger: 'trash-2',
      success: 'check-circle'
    };

    iconEl.className = `modal-icon ${type}`;
    iconEl.innerHTML = `<i data-lucide="${iconMap[type] || 'alert-triangle'}" style="width:28px;height:28px"></i>`;
    titleEl.textContent = title;
    msgEl.textContent = message;

    if (type === 'danger') {
      btnOk.className = 'btn btn-danger';
    } else {
      btnOk.className = 'btn btn-primary';
    }

    modal.classList.remove('hidden');
    if (typeof lucide !== 'undefined') lucide.createIcons({ nameAttr: 'data-lucide' });

    // Clone buttons to remove old listeners
    const newCancel = btnCancel.cloneNode(true);
    const newOk = btnOk.cloneNode(true);
    btnCancel.replaceWith(newCancel);
    btnOk.replaceWith(newOk);

    newCancel.addEventListener('click', () => modal.classList.add('hidden'));
    newOk.addEventListener('click', () => {
      modal.classList.add('hidden');
      if (onConfirm) onConfirm();
    });

    // Close on overlay click
    modal.onclick = (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    };
  },

  /**
   * Atualiza ícones Lucide no DOM
   */
  refreshIcons() {
    if (typeof lucide !== 'undefined') {
      lucide.createIcons({ nameAttr: 'data-lucide' });
    }
  },

  /**
   * Comprime imagem para base64
   */
  compressImage(file, maxSize = 500, quality = 0.7) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let { width, height } = img;

          if (width > height) {
            if (width > maxSize) {
              height = (height * maxSize) / width;
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width = (width * maxSize) / height;
              height = maxSize;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  /**
   * Gera e faz download de CSV
   */
  generateCSV(data, columns) {
    const BOM = '\uFEFF';
    const header = columns.map(c => c.label).join(';');
    const rows = data.map(item =>
      columns.map(c => {
        let val = typeof c.value === 'function' ? c.value(item) : item[c.key] || '';
        // Escape semicolons and quotes
        val = String(val).replace(/"/g, '""');
        if (val.includes(';') || val.includes('"') || val.includes('\n')) {
          val = `"${val}"`;
        }
        return val;
      }).join(';')
    );

    const csv = BOM + header + '\n' + rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `webstore_export_${App.Utils.todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },

  /**
   * Escapa HTML
   */
  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
};
