// ========================================
// STATE & HELPERS
// ========================================

const state = {
    products: [],
    basketOptions: { cestas: [], cartoes: [] },
    cart: JSON.parse(localStorage.getItem('cartStorage') || '[]'),
    customBasket: { step: 1, cesta: null, items: [], cartao: null, message: '', extras: [] },
    readyBasketFinish: { productId: null, cartao: null, message: '', extras: [] },
    selectedCategory: null,
    loading: true,
    shippingCost: 0,
    shippingInfo: null,
    canDeliver: true
};

const MAX_MESSAGE_LENGTH = 150;

// Coordenadas de Sample City (centro)
const SAMPLE_CITY = {
    lat: 0.0000,
    lng: 0.0000,
    name: 'Sample City'
};

// Configurações de frete
const SHIPPING_CONFIG = {
    withinCity: { price: 14.90, label: 'Entrega em Sample City' },
    within15km: { price: 29.90, label: 'Entrega na região (até 15km)' },
    beyond15km: { price: null, label: 'Fora da área de entrega' }
};

const formatMoney = (val) => Number(val).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const toast = (msg, type = 'success') => {
    const container = document.getElementById('toast-container');
    const div = document.createElement('div');
    div.className = `toast ${type}`;
    const icon = type === 'success' ? 'ri-checkbox-circle-fill' : 'ri-error-warning-fill';
    div.innerHTML = `<i class="${icon}" style="font-size:1.3rem; color:${type === 'success' ? 'var(--success)' : '#d63031'}"></i> <span>${msg}</span>`;
    container.appendChild(div);
    setTimeout(() => { div.style.opacity = '0'; setTimeout(() => div.remove(), 500); }, 4000);
};

const updateBadge = () => {
    const badge = document.getElementById('cart-badge');
    if (!badge) return;
    // Contar quantidade total de itens (soma das quantidades)
    const count = state.cart.reduce((total, item) => total + (item.quantity || 1), 0);
    badge.innerText = count;
    badge.classList.toggle('hidden', count === 0);
};

const saveCart = () => {
    localStorage.setItem('cartStorage', JSON.stringify(state.cart));
    updateBadge();
};

const getCategories = () => {
    const cats = [...new Set(state.products.filter(p => p.category !== 'pronta').map(p => p.category))];
    return cats.filter(c => c);
};

const formatCategory = (cat) => {
    if (!cat) return '';
    return cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase();
};

const parseBasketItems = (product) => {
    if (product.items_included) {
        if (Array.isArray(product.items_included)) return product.items_included;
        try { return JSON.parse(product.items_included); } 
        catch { return product.items_included.split(',').map(s => s.trim()); }
    }
    return [];
};
