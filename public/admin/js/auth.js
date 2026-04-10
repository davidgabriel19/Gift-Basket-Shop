// ========================================
// ADMIN - AUTENTICAÇÃO
// ========================================

async function doLogin() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    try {
        const res = await fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await res.json();
        
        if (data.token) {
            token = data.token;
            localStorage.setItem('adminToken', token);
            showAdmin();
        } else {
            showToast(data.error || 'Credenciais inválidas', 'error');
        }
    } catch (err) {
        showToast('Erro ao fazer login', 'error');
    }
}

function doLogout() {
    token = null;
    localStorage.removeItem('adminToken');
    document.getElementById('admin-view').classList.add('hidden');
    document.getElementById('login-view').classList.remove('hidden');
}

function showAdmin() {
    document.getElementById('login-view').classList.add('hidden');
    document.getElementById('admin-view').classList.remove('hidden');
    loadStats();
    loadOrders();
    loadProducts();
    loadReady();
    loadOptions();
}

// Verifica se já está logado ao carregar a página
function checkAuth() {
    if (token) {
        showAdmin();
    }
}
