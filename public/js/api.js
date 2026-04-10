// ========================================
// API SERVICE
// ========================================

const api = {
    async getProducts() {
        const res = await fetch('/api/products');
        if (!res.ok) throw new Error('Erro ao carregar produtos');
        return res.json();
    },
    async getBasketOptions() {
        const res = await fetch('/api/basket-options');
        if (!res.ok) throw new Error('Erro ao carregar opções');
        return res.json();
    },
    async createPayment(data) {
        const res = await fetch('/api/payments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Erro ao criar pagamento');
        return json;
    }
};

// ========================================
// CART SERVICE
// ========================================

// Imagem padrão para cestas personalizadas
const CUSTOM_BASKET_IMAGE = '/images/baskets/cesta-personalizada.jpeg';

const cartService = {
    viewReadyBasket(id) {
        state.readyBasketFinish = { productId: id, cartao: null, message: '', extras: [] };
        router.navigate('ready-detail');
    },
    
    addReady(p, finishData = null) {
        let unitPrice = Number(p.price);
        if (finishData) {
            if (finishData.cartao?.price) unitPrice += Number(finishData.cartao.price);
            if (finishData.extras.includes('foto')) unitPrice += 20;
        }
        
        const item = { 
            ...p, 
            type: 'ready', 
            cartId: Date.now(),
            quantity: 1,
            unitPrice: unitPrice,
            price: unitPrice,
            image_url: p.image_url || CUSTOM_BASKET_IMAGE
        };
        if (finishData) {
            item.details = { ...finishData };
        }
        state.cart.push(item);
        saveCart();
        toast(`Adicionado: ${p.name}`);
    },
    
    addCustom() {
        const cb = state.customBasket;
        let unitPrice = cb.cesta ? cb.cesta.price : 0;
        // Considerar quantidade de cada item
        cb.items.forEach(i => unitPrice += i.price * (i.quantity || 1));
        if (cb.cartao?.price) unitPrice += cb.cartao.price;
        if (cb.extras.includes('foto')) unitPrice += 20;

        state.cart.push({
            type: 'custom', 
            cartId: Date.now(),
            name: 'Cesta Personalizada', 
            quantity: 1,
            unitPrice: unitPrice,
            price: unitPrice,
            image_url: CUSTOM_BASKET_IMAGE,
            details: { ...cb }
        });
        saveCart();
        toast('Sua cesta foi criada!');
        state.customBasket = { step: 1, cesta: null, items: [], cartao: null, message: '', extras: [] };
        router.navigate('cart');
    },
    
    updateQuantity(cartId, delta) {
        const item = state.cart.find(i => i.cartId === cartId);
        if (!item) return;
        
        const newQty = (item.quantity || 1) + delta;
        if (newQty < 1) {
            this.remove(cartId);
            return;
        }
        
        item.quantity = newQty;
        item.price = item.unitPrice * newQty;
        saveCart();
        router.render();
    },
    
    remove(cartId) {
        state.cart = state.cart.filter(i => i.cartId !== cartId);
        saveCart();
        router.render();
    },
    
    clear() { 
        state.cart = []; 
        state.shippingCost = 0;
        state.shippingInfo = null;
        saveCart(); 
    },
    
    getSubtotal() { 
        return state.cart.reduce((a, i) => a + Number(i.price), 0); 
    },
    
    getTotal() { 
        return this.getSubtotal() + (state.shippingCost || 0); 
    }
};
