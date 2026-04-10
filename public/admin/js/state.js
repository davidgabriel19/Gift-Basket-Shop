// ========================================
// ADMIN - STATE & UTILS
// ========================================

const API = '/api/admin';
let token = localStorage.getItem('adminToken');

// Formatação de moeda
const fmt = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// Formatação de data
const fmtDate = (d) => new Date(d).toLocaleString('pt-BR', { 
    day: '2-digit', 
    month: '2-digit', 
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
});

// API helper com autenticação
async function api(url, opts = {}) {
    const headers = { 
        'Content-Type': 'application/json',
        ...(opts.headers || {})
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(url, { ...opts, headers });
    if (res.status === 401) {
        doLogout();
        throw new Error('Sessão expirada');
    }
    return res.json();
}

// Toast notification
function showToast(message, type = 'success') {
    const existing = document.querySelector('.toast-notification');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 9999;
        animation: slideIn 0.3s ease;
        background: ${type === 'success' ? '#27ae60' : '#e74c3c'};
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Modal de confirmação
let pendingDeleteAction = null;

function showDel(msg, fn) {
    pendingDeleteAction = fn;
    document.getElementById('del-msg').textContent = msg;
    document.getElementById('del-modal').classList.remove('hidden');
}

function hideDel() {
    document.getElementById('del-modal').classList.add('hidden');
    pendingDeleteAction = null;
}

function confirmDel() {
    if (pendingDeleteAction) {
        pendingDeleteAction();
    }
    hideDel();
}

// Navegação entre tabs
function switchTab(btn, name) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('[id^="tab-"]').forEach(t => t.classList.add('hidden'));
    btn.classList.add('active');
    document.getElementById('tab-' + name).classList.remove('hidden');
}

// Mostrar/esconder formulários
function showForm(name) {
    document.getElementById(name + '-form').classList.remove('hidden');
}

function hideForm(name) {
    document.getElementById(name + '-form').classList.add('hidden');
    // Limpa os campos
    const form = document.getElementById(name + '-form');
    if (form) {
        form.querySelectorAll('input, textarea, select').forEach(el => {
            if (el.type !== 'hidden') el.value = '';
        });
    }
}
