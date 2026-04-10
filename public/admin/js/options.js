// ========================================
// ADMIN - OPÇÕES (Cestas para montar / Cartões)
// ========================================

async function loadOptions() {
    try {
        const options = await api(`${API}?action=basket-options`);
        const cestas = options.filter(x => x.type === 'cesta');
        const cartoes = options.filter(x => x.type === 'cartao');
        
        let html = '<h4 style="margin:10px 0;color:var(--primary);">Cestas para Montar</h4>';
        
        if (cestas.length) {
            html += cestas.map(o => `
                <div class="item-card">
                    <img src="${o.image_url || 'https://via.placeholder.com/60?text=Cesta'}" alt="${o.name}">
                    <div class="item-info">
                        <div class="item-name">${o.name}</div>
                        <div class="item-meta">
                            ${o.dimensions || ''} 
                            ${o.max_items ? '| Até ' + o.max_items + ' itens' : ''}
                        </div>
                    </div>
                    <div class="item-price">${fmt(o.price)}</div>
                    <button onclick='editOption(${JSON.stringify(o).replace(/'/g, "\\'")})'
                            class="btn btn-outline btn-sm" title="Editar">
                        <i class="ri-edit-line"></i>
                    </button>
                    <button onclick="showDel('Excluir esta opção?', () => delOption('${o.id}'))" 
                            class="btn btn-danger btn-sm" title="Excluir">
                        <i class="ri-delete-bin-line"></i>
                    </button>
                </div>
            `).join('');
        } else {
            html += '<p style="padding:15px;color:#888;">Nenhuma cesta para montar</p>';
        }
        
        html += '<h4 style="margin:20px 0 10px;color:var(--primary);">Cartões</h4>';
        
        if (cartoes.length) {
            html += cartoes.map(o => `
                <div class="item-card">
                    <img src="${o.image_url || 'https://via.placeholder.com/60?text=Cartão'}" alt="${o.name}">
                    <div class="item-info">
                        <div class="item-name">${o.name}</div>
                    </div>
                    <div class="item-price">${o.price > 0 ? fmt(o.price) : 'Grátis'}</div>
                    <button onclick='editOption(${JSON.stringify(o).replace(/'/g, "\\'")})'
                            class="btn btn-outline btn-sm" title="Editar">
                        <i class="ri-edit-line"></i>
                    </button>
                    <button onclick="showDel('Excluir este cartão?', () => delOption('${o.id}'))" 
                            class="btn btn-danger btn-sm" title="Excluir">
                        <i class="ri-delete-bin-line"></i>
                    </button>
                </div>
            `).join('');
        } else {
            html += '<p style="padding:15px;color:#888;">Nenhum cartão cadastrado</p>';
        }
        
        document.getElementById('options-list').innerHTML = html;
    } catch (err) {
        console.error('Erro ao carregar opções:', err);
    }
}

function editOption(o) {
    showForm('option');
    document.getElementById('option-id').value = o.id;
    document.getElementById('option-name').value = o.name || '';
    document.getElementById('option-type').value = o.type || 'cesta';
    document.getElementById('option-price').value = o.price || 0;
    document.getElementById('option-description').value = o.description || '';
    document.getElementById('option-image').value = o.image_url || '';
    document.getElementById('option-dimensions').value = o.dimensions || '';
    document.getElementById('option-max-items').value = o.max_items || '';
}

async function saveOption() {
    const id = document.getElementById('option-id').value;
    const data = {
        name: document.getElementById('option-name').value,
        type: document.getElementById('option-type').value,
        price: parseFloat(document.getElementById('option-price').value) || 0,
        description: document.getElementById('option-description').value,
        image_url: document.getElementById('option-image').value,
        dimensions: document.getElementById('option-dimensions').value,
        max_items: parseInt(document.getElementById('option-max-items').value) || null,
        active: true
    };
    
    if (!data.name) {
        showToast('Nome é obrigatório', 'error');
        return;
    }
    
    if (id) data.id = id;
    
    try {
        await api(`${API}?action=basket-options`, {
            method: id ? 'PUT' : 'POST',
            body: JSON.stringify(data)
        });
        showToast(id ? 'Opção atualizada' : 'Opção criada');
        hideForm('option');
        document.getElementById('option-id').value = '';
        loadOptions();
    } catch (err) {
        showToast('Erro ao salvar', 'error');
    }
}

async function delOption(id) {
    try {
        await api(`${API}?action=basket-options`, {
            method: 'DELETE',
            body: JSON.stringify({ id })
        });
        showToast('Opção excluída');
        loadOptions();
    } catch (err) {
        showToast('Erro ao excluir', 'error');
    }
}
