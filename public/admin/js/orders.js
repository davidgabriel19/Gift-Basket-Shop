// ========================================
// ADMIN - PEDIDOS
// ========================================

// Status badges com cores
const statusBadge = {
    pending: { label: 'Pendente', color: '#f39c12' },
    paid: { label: 'Pago', color: '#27ae60' },
    processing: { label: 'Preparando', color: '#3498db' },
    shipped: { label: 'Enviado', color: '#9b59b6' },
    delivered: { label: 'Entregue', color: '#1abc9c' },
    cancelled: { label: 'Cancelado', color: '#e74c3c' }
};

async function loadStats() {
    try {
        const orders = await api(`${API}?action=orders`);
        const total = orders.length;
        const paid = orders.filter(o => o.status === 'paid' || o.status === 'delivered').length;
        const revenue = orders
            .filter(o => o.status === 'paid' || o.status === 'delivered')
            .reduce((a, o) => a + Number(o.total_amount || 0), 0);
        
        document.getElementById('stat-orders').textContent = total;
        document.getElementById('stat-paid').textContent = paid;
        document.getElementById('stat-revenue').textContent = fmt(revenue);
    } catch (err) {
        console.error('Erro ao carregar stats:', err);
    }
}

async function loadOrders() {
    try {
        const orders = await api(`${API}?action=orders`);
        const tbody = document.getElementById('orders-body');
        
        if (!orders.length) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:40px;">Nenhum pedido</td></tr>';
            return;
        }
        
        tbody.innerHTML = orders.map(o => {
            const status = statusBadge[o.status] || { label: o.status, color: '#888' };
            return `
                <tr>
                    <td><strong>#${o.id.substring(0, 8)}</strong></td>
                    <td>
                        <div>${o.customer_name || '-'}</div>
                        <small style="color:#888">${o.customer_email || ''}</small>
                    </td>
                    <td><strong>${fmt(o.total_amount)}</strong></td>
                    <td>
                        <select onchange="updOrder('${o.id}', this.value)" 
                                style="padding:5px;border-radius:6px;border:1px solid #ddd;background:${status.color}20;color:${status.color};">
                            <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>Pendente</option>
                            <option value="paid" ${o.status === 'paid' ? 'selected' : ''}>Pago</option>
                            <option value="processing" ${o.status === 'processing' ? 'selected' : ''}>Preparando</option>
                            <option value="shipped" ${o.status === 'shipped' ? 'selected' : ''}>Enviado</option>
                            <option value="delivered" ${o.status === 'delivered' ? 'selected' : ''}>Entregue</option>
                            <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>Cancelado</option>
                        </select>
                    </td>
                    <td><small>${fmtDate(o.created_at)}</small></td>
                    <td>
                        <button onclick="viewOrder('${o.id}')" class="btn btn-outline btn-sm" title="Ver detalhes">
                            <i class="ri-eye-line"></i>
                        </button>
                        <button onclick="showDel('Excluir este pedido?', () => delOrder('${o.id}'))" 
                                class="btn btn-danger btn-sm" title="Excluir">
                            <i class="ri-delete-bin-line"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        console.error('Erro ao carregar pedidos:', err);
    }
}

async function updOrder(id, status) {
    try {
        await api(`${API}?action=orders`, {
            method: 'PATCH',
            body: JSON.stringify({ id, status })
        });
        showToast('Status atualizado');
        loadStats();
    } catch (err) {
        showToast('Erro ao atualizar', 'error');
    }
}

async function delOrder(id) {
    try {
        await api(`${API}?action=orders`, {
            method: 'DELETE',
            body: JSON.stringify({ id })
        });
        showToast('Pedido excluído');
        loadOrders();
        loadStats();
    } catch (err) {
        showToast('Erro ao excluir', 'error');
    }
}

async function viewOrder(id) {
    try {
        const orders = await api(`${API}?action=orders`);
        const order = orders.find(o => o.id === id);
        
        if (!order) {
            showToast('Pedido não encontrado', 'error');
            return;
        }

        const items = order.items || [];
        const itemsList = items.map(i => `
            <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eee;">
                <span>${i.name}</span>
                <strong>${fmt(i.price)}</strong>
            </div>
        `).join('');

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width:500px;">
                <h3 style="margin-bottom:20px;">Pedido #${id.substring(0, 8)}</h3>
                
                <div style="margin-bottom:15px;">
                    <h4 style="color:#888;font-size:0.8rem;margin-bottom:5px;">CLIENTE</h4>
                    <p><strong>${order.customer_name}</strong></p>
                    <p>${order.customer_email}</p>
                    <p>${order.customer_whatsapp || '-'}</p>
                    <p>${order.customer_address || '-'}</p>
                </div>
                
                <div style="margin-bottom:15px;">
                    <h4 style="color:#888;font-size:0.8rem;margin-bottom:5px;">ITENS</h4>
                    ${itemsList || '<p>Nenhum item</p>'}
                </div>
                
                <div style="display:flex;justify-content:space-between;padding:15px 0;border-top:2px solid var(--primary);">
                    <strong>Total</strong>
                    <strong style="color:var(--primary);font-size:1.2rem;">${fmt(order.total_amount)}</strong>
                </div>
                
                ${order.customer_whatsapp ? `
                    <a href="https://wa.me/${order.customer_whatsapp.replace(/\D/g, '')}" 
                       target="_blank" 
                       class="btn btn-success" 
                       style="width:100%;margin-top:15px;">
                        <i class="ri-whatsapp-line"></i> Contatar Cliente
                    </a>
                ` : ''}
                
                <button onclick="this.closest('.modal').remove()" 
                        class="btn btn-outline" 
                        style="width:100%;margin-top:10px;">
                    Fechar
                </button>
            </div>
        `;
        document.body.appendChild(modal);
        modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    } catch (err) {
        showToast('Erro ao carregar detalhes', 'error');
    }
}
