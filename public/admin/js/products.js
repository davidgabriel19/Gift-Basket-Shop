// ========================================
// ADMIN - PRODUTOS
// ========================================

// Categorias padrão (fallback)
const DEFAULT_CATEGORIES = ['chocolate', 'bebida', 'flor', 'frios', 'doce', 'outros'];

// Obter categorias únicas dos produtos existentes
function getProductCategories(products) {
    const categories = products
        .filter(p => p.category && p.category !== 'pronta')
        .map(p => p.category.toLowerCase().trim());
    const unique = [...new Set(categories)];
    // Combinar com categorias padrão
    DEFAULT_CATEGORIES.forEach(cat => {
        if (!unique.includes(cat)) unique.push(cat);
    });
    return unique.sort();
}

// Atualizar o select de categorias
function updateCategorySelect(products) {
    const select = document.getElementById('product-category');
    if (!select) return;
    
    const categories = getProductCategories(products);
    const currentValue = select.value;
    
    select.innerHTML = categories.map(cat => 
        `<option value="${cat}">${capitalizeFirst(cat)}</option>`
    ).join('') + '<option value="__nova__">+ Nova categoria...</option>';
    
    // Restaurar valor selecionado
    if (currentValue && categories.includes(currentValue)) {
        select.value = currentValue;
    }
    
    // Adicionar listener para nova categoria
    select.onchange = function() {
        if (this.value === '__nova__') {
            const novaCategoria = prompt('Digite o nome da nova categoria:');
            if (novaCategoria && novaCategoria.trim()) {
                const novaCat = novaCategoria.trim().toLowerCase();
                // Adicionar nova opção antes de "Nova categoria"
                const option = document.createElement('option');
                option.value = novaCat;
                option.textContent = capitalizeFirst(novaCat);
                select.insertBefore(option, select.lastChild);
                select.value = novaCat;
            } else {
                select.value = categories[0] || 'outros';
            }
        }
    };
}

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

async function loadProducts() {
    try {
        const products = await api(`${API}?action=products`);
        const filteredProducts = products.filter(x => x.category !== 'pronta');
        const container = document.getElementById('products-list');
        
        // Atualizar select de categorias
        updateCategorySelect(products);
        
        if (!filteredProducts.length) {
            container.innerHTML = '<p style="text-align:center;padding:40px;color:#888;">Nenhum produto cadastrado</p>';
            return;
        }
        
        container.innerHTML = filteredProducts.map(p => `
            <div class="item-card">
                <img src="${p.image_url || 'https://via.placeholder.com/60?text=?'}" alt="${p.name}">
                <div class="item-info">
                    <div class="item-name">${p.name}</div>
                    <div class="item-meta">${p.category ? capitalizeFirst(p.category) : 'Sem categoria'}</div>
                </div>
                <div class="item-price">${fmt(p.price)}</div>
                <button onclick='editProduct(${JSON.stringify(p).replace(/'/g, "\\'")})'
                        class="btn btn-outline btn-sm" title="Editar">
                    <i class="ri-edit-line"></i>
                </button>
                <button onclick="showDel('Excluir este produto?', () => delProduct('${p.id}'))" 
                        class="btn btn-danger btn-sm" title="Excluir">
                    <i class="ri-delete-bin-line"></i>
                </button>
            </div>
        `).join('');
    } catch (err) {
        console.error('Erro ao carregar produtos:', err);
    }
}

function editProduct(p) {
    showForm('product');
    document.getElementById('product-id').value = p.id;
    document.getElementById('product-name').value = p.name || '';
    document.getElementById('product-price').value = p.price || '';
    document.getElementById('product-description').value = p.description || '';
    document.getElementById('product-image').value = p.image_url || '';
    
    // Garantir que a categoria existe no select antes de selecionar
    const select = document.getElementById('product-category');
    const category = (p.category || 'outros').toLowerCase();
    
    // Verificar se a categoria existe
    let categoryExists = false;
    for (let i = 0; i < select.options.length; i++) {
        if (select.options[i].value === category) {
            categoryExists = true;
            break;
        }
    }
    
    // Se não existe, adicionar
    if (!categoryExists && category !== '__nova__') {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = capitalizeFirst(category);
        select.insertBefore(option, select.lastChild);
    }
    
    select.value = category;
}

async function saveProduct() {
    const id = document.getElementById('product-id').value;
    const data = {
        name: document.getElementById('product-name').value,
        price: parseFloat(document.getElementById('product-price').value) || 0,
        description: document.getElementById('product-description').value,
        category: document.getElementById('product-category').value,
        image_url: document.getElementById('product-image').value,
        active: true
    };
    
    if (!data.name || !data.price) {
        showToast('Nome e preço são obrigatórios', 'error');
        return;
    }
    
    if (id) data.id = id;
    
    try {
        await api(`${API}?action=products`, {
            method: id ? 'PUT' : 'POST',
            body: JSON.stringify(data)
        });
        showToast(id ? 'Produto atualizado' : 'Produto criado');
        hideForm('product');
        document.getElementById('product-id').value = '';
        loadProducts();
    } catch (err) {
        showToast('Erro ao salvar', 'error');
    }
}

async function delProduct(id) {
    try {
        await api(`${API}?action=products`, {
            method: 'DELETE',
            body: JSON.stringify({ id })
        });
        showToast('Produto excluído');
        loadProducts();
        loadReady();
    } catch (err) {
        showToast('Erro ao excluir', 'error');
    }
}

// ========================================
// CESTAS PRONTAS
// ========================================

async function loadReady() {
    try {
        const products = (await api(`${API}?action=products`)).filter(x => x.category === 'pronta');
        const container = document.getElementById('ready-list');
        
        if (!products.length) {
            container.innerHTML = '<p style="text-align:center;padding:40px;color:#888;">Nenhuma cesta pronta cadastrada</p>';
            return;
        }
        
        container.innerHTML = products.map(p => `
            <div class="item-card">
                <img src="${p.image_url || 'https://via.placeholder.com/60?text=Cesta'}" alt="${p.name}">
                <div class="item-info">
                    <div class="item-name">${p.name}</div>
                    <div class="item-meta">${(p.items_included || '').substring(0, 50)}${(p.items_included || '').length > 50 ? '...' : ''}</div>
                </div>
                <div class="item-price">${fmt(p.price)}</div>
                <button onclick='editReady(${JSON.stringify(p).replace(/'/g, "\\'")})'
                        class="btn btn-outline btn-sm" title="Editar">
                    <i class="ri-edit-line"></i>
                </button>
                <button onclick="showDel('Excluir esta cesta?', () => delProduct('${p.id}'))" 
                        class="btn btn-danger btn-sm" title="Excluir">
                    <i class="ri-delete-bin-line"></i>
                </button>
            </div>
        `).join('');
    } catch (err) {
        console.error('Erro ao carregar cestas:', err);
    }
}

function editReady(p) {
    showForm('ready');
    document.getElementById('ready-id').value = p.id;
    document.getElementById('ready-name').value = p.name || '';
    document.getElementById('ready-price').value = p.price || '';
    document.getElementById('ready-description').value = p.description || '';
    document.getElementById('ready-image').value = p.image_url || '';
    document.getElementById('ready-items').value = p.items_included || '';
}

async function saveReady() {
    const id = document.getElementById('ready-id').value;
    const data = {
        name: document.getElementById('ready-name').value,
        price: parseFloat(document.getElementById('ready-price').value) || 0,
        description: document.getElementById('ready-description').value,
        category: 'pronta',
        image_url: document.getElementById('ready-image').value,
        items_included: document.getElementById('ready-items').value,
        active: true
    };
    
    if (!data.name || !data.price) {
        showToast('Nome e preço são obrigatórios', 'error');
        return;
    }
    
    if (id) data.id = id;
    
    try {
        await api(`${API}?action=products`, {
            method: id ? 'PUT' : 'POST',
            body: JSON.stringify(data)
        });
        showToast(id ? 'Cesta atualizada' : 'Cesta criada');
        hideForm('ready');
        document.getElementById('ready-id').value = '';
        loadReady();
    } catch (err) {
        showToast('Erro ao salvar', 'error');
    }
}
