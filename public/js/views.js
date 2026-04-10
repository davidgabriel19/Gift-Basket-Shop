// ========================================
// VIEWS
// ========================================

// Imagem padrão para cestas personalizadas
const DEFAULT_BASKET_IMAGE = '/images/baskets/cesta-personalizada.jpeg';

function renderCartoesComTextbox(cartoes, selectedCartao, message, setCartaoFn, setMessageFn, idPrefix = '') {
    const cartaoParaEscrever = selectedCartao?.name?.toLowerCase().includes('escrever');
    
    return `
        <div class="cartoes-grid">
            <div class="cartao-option ${!selectedCartao ? 'selected' : ''}" onclick="${setCartaoFn}(null)">
                <div style="height:60px;display:flex;align-items:center;justify-content:center;background:#f8f9fa;border-radius:8px;">
                    <i class="ri-close-line" style="font-size:1.5rem;color:#ccc;"></i>
                </div>
                <strong style="font-size:0.75rem;">Sem Cartão</strong>
                <div class="price">Grátis</div>
            </div>
            ${cartoes.map(c => `
                <div class="cartao-option ${selectedCartao?.id === c.id ? 'selected' : ''}" onclick="${setCartaoFn}('${c.id}')">
                    ${c.image_url 
                        ? `<img src="${c.image_url}" alt="${c.name}">`
                        : `<div style="height:60px;display:flex;align-items:center;justify-content:center;background:#f8f9fa;border-radius:8px;"><i class="ri-file-text-line" style="font-size:1.5rem;color:#ccc;"></i></div>`
                    }
                    <strong style="font-size:0.75rem;">${c.name}</strong>
                    <div class="price">${c.price > 0 ? formatMoney(c.price) : 'Grátis'}</div>
                </div>
            `).join('')}
        </div>
        ${cartaoParaEscrever ? `
            <div class="message-box">
                <textarea rows="2" class="form-input" placeholder="Sua mensagem..." maxlength="${MAX_MESSAGE_LENGTH}"
                    oninput="${setMessageFn}(this.value); document.getElementById('cc-${idPrefix}').textContent = this.value.length + '/${MAX_MESSAGE_LENGTH}';"
                >${message}</textarea>
                <div id="cc-${idPrefix}" class="char-counter">${message.length}/${MAX_MESSAGE_LENGTH}</div>
            </div>
        ` : ''}
    `;
}

// Função auxiliar para obter a imagem correta do item do carrinho
function getCartItemImage(item) {
    // Se for cesta personalizada, usar a imagem padrão de cesta personalizada
    if (item.type === 'custom') {
        return DEFAULT_BASKET_IMAGE;
    }
    // Se for cesta pronta, usar a imagem do produto (se tiver) ou a imagem padrão
    if (item.image_url) {
        return item.image_url;
    }
    // Fallback para imagem padrão
    return DEFAULT_BASKET_IMAGE;
}

const Views = {
    home: () => `
        <section class="hero">
            <div class="hero-bg"></div>
            <div class="container animate-enter">
                <h2>Cestas Gourmet</h2>
                <p>Crie Memórias Inesquecíveis...</p>
                <div style="display:flex;gap:15px;justify-content:center;flex-wrap:wrap;">
                    <button onclick="router.navigate('catalog')" class="btn btn-hero">Cestas Prontas</button>
                    <button onclick="router.navigate('builder')" class="btn btn-hero">Personalizar</button>
                </div>
            </div>
        </section>
        <section class="container" style="padding:40px 20px;">
            <!-- Aviso de área de entrega -->
            <div style="background:linear-gradient(135deg,#fff8e1,#fff3cd);border:1px solid #f5c518;border-radius:12px;padding:16px 20px;margin-bottom:30px;display:flex;align-items:center;gap:12px;">
                <i class="ri-map-pin-line" style="font-size:1.5rem;color:#f39c12;"></i>
                <div>
                    <strong style="color:#d68910;font-size:0.95rem;">Área de Entrega</strong>
                    <p style="color:#7d6608;font-size:0.85rem;margin:4px 0 0;">No momento efetuamos entregas apenas em <strong>Sample City e região</strong> (raio de 15km).</p>
                </div>
            </div>
            <div class="text-center" style="margin-bottom:40px;">
                <h3 style="font-size:1.8rem;color:var(--primary);">Experiência Gift Basket Shop</h3>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px;">
                <div class="feature-box"><div class="feature-icon"><i class="ri-shining-2-line"></i></div><h4>Qualidade Premium</h4></div>
                <div class="feature-box"><div class="feature-icon"><i class="ri-truck-line"></i></div><h4>Entrega Ágil</h4></div>
                <div class="feature-box"><div class="feature-icon"><i class="ri-heart-3-line"></i></div><h4>Feito com Amor</h4></div>
            </div>
        </section>
    `,

    catalog: () => {
        const readyProducts = state.products.filter(p => p.category === 'pronta');
        if (!readyProducts.length) {
            return `<div class="container text-center" style="padding:80px 20px;"><i class="ri-store-2-line" style="font-size:4rem;color:#eee;"></i><h3 style="margin-top:20px;">Nenhuma cesta disponível</h3></div>`;
        }
        return `
            <div class="container">
                <div style="padding:30px 0 10px;">
                    <button onclick="router.navigate('home')" class="btn btn-outline btn-sm">
                        <i class="ri-arrow-left-line"></i> Voltar
                    </button>
                </div>
                <div class="text-center" style="padding:10px 0 20px;"><h2>Nossas Cestas</h2></div>
                <div class="catalog-grid">
                    ${readyProducts.map(p => {
                        const items = parseBasketItems(p);
                        return `
                            <div class="card animate-enter" onclick="cartService.viewReadyBasket('${p.id}')" style="cursor:pointer;">
                                <div class="card-img-wrapper">
                                    <img src="${p.image_url || DEFAULT_BASKET_IMAGE}" class="card-img" alt="${p.name}">
                                </div>
                                <div class="card-body">
                                    <h3 class="card-title">${p.name}</h3>
                                    <div class="card-price">${formatMoney(p.price)}</div>
                                    ${items.length ? `
                                        <div class="basket-items-list">
                                            <h5><i class="ri-gift-line"></i> Contém:</h5>
                                            <ul>${items.slice(0, 4).map(i => `<li>${i}</li>`).join('')}${items.length > 4 ? `<li>+${items.length - 4}</li>` : ''}</ul>
                                        </div>
                                    ` : ''}
                                    <button class="btn btn-primary btn-block"><i class="ri-eye-line"></i> Ver Detalhes</button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    },

    'ready-detail': () => {
        const rf = state.readyBasketFinish;
        const product = state.products.find(p => p.id === rf.productId);
        if (!product) { router.navigate('catalog'); return ''; }

        const { cartoes } = state.basketOptions;
        const items = parseBasketItems(product);
        const calcTotal = () => {
            let t = Number(product.price);
            if (rf.cartao?.price) t += Number(rf.cartao.price);
            if (rf.extras.includes('foto')) t += 20;
            return t;
        };

        return `
            <div class="container ready-basket-detail">
                <button onclick="router.navigate('catalog')" class="btn btn-outline btn-sm" style="margin-bottom:20px;">
                    <i class="ri-arrow-left-line"></i> Voltar
                </button>
                <img src="${product.image_url || DEFAULT_BASKET_IMAGE}" class="ready-basket-image" alt="${product.name}">
                <div class="ready-basket-info">
                    <h2>${product.name}</h2>
                    <div style="font-size:2rem;font-weight:700;color:var(--primary);margin:10px 0;">${formatMoney(product.price)}</div>
                    ${product.description ? `<p class="text-light">${product.description}</p>` : ''}
                    ${items.length ? `
                        <div class="ready-basket-items">
                            <h4><i class="ri-gift-line"></i> Itens incluídos:</h4>
                            <ul>${items.map(i => `<li><i class="ri-check-line"></i> ${i}</li>`).join('')}</ul>
                        </div>
                    ` : ''}
                </div>
                <div style="background:white;padding:25px;border-radius:var(--radius);box-shadow:var(--shadow-md);">
                    <h3 style="margin-bottom:20px;color:var(--primary);">Finalizar</h3>
                    <label class="form-label">Cartão (opcional)</label>
                    ${renderCartoesComTextbox(cartoes, rf.cartao, rf.message, 'readyDetailActions.selectCartao', 'readyDetailActions.setMessage', 'rd')}
                    <label class="form-label" style="margin-top:20px;">Extras</label>
                    <div class="cartoes-grid">
                        <div class="cartao-option ${rf.extras.includes('foto') ? 'selected' : ''}" onclick="readyDetailActions.toggleExtra('foto')">
                            <div style="height:60px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#f8f9fa,#eef1f5);border-radius:8px;">
                                <i class="ri-camera-line" style="font-size:1.8rem;color:var(--primary);"></i>
                            </div>
                            <strong style="font-size:0.75rem;">Adicionar Foto</strong>
                            <div class="price">+ R$ 20</div>
                        </div>
                    </div>
                    <div style="border-top:1px solid #eee;margin-top:20px;padding-top:20px;display:flex;justify-content:space-between;align-items:center;">
                        <span style="font-weight:700;font-size:1.3rem;">Total: ${formatMoney(calcTotal())}</span>
                        <button class="btn btn-primary" onclick="readyDetailActions.finish()">
                            <i class="ri-shopping-cart-line"></i> Adicionar ao Carrinho
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    builder: () => {
        const cb = state.customBasket;
        const { cestas, cartoes } = state.basketOptions;
        const categories = getCategories();

        const renderStep = (step) => {
            if (step === 1) {
                return `
                    <div class="cestas-grid">
                        ${cestas.map(c => `
                            <div class="cesta-option ${cb.cesta?.id === c.id ? 'selected' : ''}" onclick="builderActions.selectCesta('${c.id}')">
                                ${c.image_url 
                                    ? `<img src="${c.image_url}" alt="${c.name}">`
                                    : `<div style="height:100px;display:flex;align-items:center;justify-content:center;background:#f8f9fa;border-radius:8px;"><i class="ri-shopping-basket-2-line" style="font-size:2rem;color:#ccc;"></i></div>`
                                }
                                <strong>${c.name}</strong>
                                <div class="price">${formatMoney(c.price)}</div>
                                ${c.max_items ? `<div style="font-size:0.7rem;color:#888;">Até ${c.max_items} itens</div>` : ''}
                            </div>
                        `).join('')}
                    </div>
                `;
            }
            if (step === 2) {
                const products = state.products.filter(p => p.category !== 'pronta' && (!state.selectedCategory || p.category === state.selectedCategory));
                return `
                    <div class="categories-scroll">
                        <button class="cat-btn ${!state.selectedCategory ? 'active' : ''}" onclick="builderActions.selectCategory(null)">Todos</button>
                        ${categories.map(c => `<button class="cat-btn ${state.selectedCategory === c ? 'active' : ''}" onclick="builderActions.selectCategory('${c}')">${formatCategory(c)}</button>`).join('')}
                    </div>
                    <div class="products-grid">
                        ${products.map(p => {
                            const quantity = builderActions.getItemQuantity(p.id);
                            const isSelected = quantity > 0;
                            return `
                                <div class="product-item ${isSelected ? 'selected' : ''}">
                                    ${p.image_url ? `<img src="${p.image_url}" alt="${p.name}" class="product-item-img" onclick="builderActions.addItem('${p.id}')">` : `<div class="product-item-img-placeholder" onclick="builderActions.addItem('${p.id}')"></div>`}
                                    <div class="product-item-info" onclick="builderActions.addItem('${p.id}')">
                                        <strong class="product-item-name">${p.name}</strong>
                                        ${p.category ? `<div class="product-item-category">${formatCategory(p.category)}</div>` : ''}
                                        <div class="product-item-price">${formatMoney(p.price)}</div>
                                    </div>
                                    ${isSelected ? `
                                        <div class="product-item-qty" onclick="event.stopPropagation()">
                                            <button onclick="builderActions.removeItem('${p.id}')" class="product-qty-btn minus">
                                                <i class="ri-subtract-line"></i>
                                            </button>
                                            <span class="product-qty-value">${quantity}</span>
                                            <button onclick="builderActions.addItem('${p.id}')" class="product-qty-btn plus">
                                                <i class="ri-add-line"></i>
                                            </button>
                                        </div>
                                    ` : `
                                        <button onclick="builderActions.addItem('${p.id}')" class="product-add-btn">
                                            <i class="ri-add-line"></i>
                                        </button>
                                    `}
                                </div>
                            `;
                        }).join('')}
                    </div>
                `;
            }
            if (step === 3) {
                return `
                    <label class="form-label">Cartão (opcional)</label>
                    ${renderCartoesComTextbox(cartoes, cb.cartao, cb.message, 'builderActions.selectCartao', 'builderActions.setMessage', 'b')}
                    <label class="form-label" style="margin-top:20px;">Extras</label>
                    <div class="cartoes-grid">
                        <div class="cartao-option ${cb.extras.includes('foto') ? 'selected' : ''}" onclick="builderActions.toggleExtra('foto')">
                            <div style="height:60px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#f8f9fa,#eef1f5);border-radius:8px;">
                                <i class="ri-camera-line" style="font-size:1.8rem;color:var(--primary);"></i>
                            </div>
                            <strong style="font-size:0.75rem;">Adicionar Foto</strong>
                            <div class="price">+ R$ 20</div>
                        </div>
                    </div>
                `;
            }
        };

        const labels = ['Escolha a Cesta', 'Adicione Itens', 'Finalizar'];

        return `
            <div class="container builder-container">
                <h2 class="text-center" style="margin-bottom:15px;">Personalizar Cesta</h2>
                <div class="steps-indicator">
                    ${[1,2,3].map(i => `<div class="step-dot ${cb.step === i ? 'active' : ''}"></div>`).join('')}
                </div>
                <div class="builder-grid animate-enter">
                    <div class="builder-content">
                        <h3 style="margin-bottom:12px;color:var(--primary);font-size:1rem;">${labels[cb.step - 1]}</h3>
                        ${renderStep(cb.step)}
                        <div class="builder-nav-buttons">
                            <button class="btn btn-outline" onclick="${cb.step === 1 ? "router.navigate('home')" : 'builderActions.prev()'}">
                                <i class="ri-arrow-left-line"></i> Voltar
                            </button>
                            <button class="btn btn-primary" onclick="builderActions.next()">
                                ${cb.step === 3 ? 'Finalizar' : 'Próximo'} <i class="ri-arrow-right-line"></i>
                            </button>
                        </div>
                    </div>
                    <aside class="preview-sidebar">
                        <h4 style="margin-bottom:10px;font-size:0.75rem;color:#999;text-transform:uppercase;">Sua Seleção</h4>
                        <div class="preview-box">
                            ${!cb.cesta && !cb.items.length ? '<div class="text-center" style="padding:20px;color:#ccc;"><i class="ri-shopping-basket-line" style="font-size:1.5rem;"></i><p style="font-size:0.8rem;">Vazio</p></div>' : ''}
                            ${cb.cesta ? `<div class="preview-item"><span>${cb.cesta.name}</span><span>${formatMoney(cb.cesta.price)}</span></div>` : ''}
                            ${cb.items.map(i => {
                                const qty = i.quantity || 1;
                                const itemTotal = Number(i.price) * qty;
                                return `<div class="preview-item"><span>${i.name}${qty > 1 ? ` <small style="color:#888;">(x${qty})</small>` : ''}</span><span>${formatMoney(itemTotal)}</span></div>`;
                            }).join('')}
                            ${cb.cartao ? `<div class="preview-item"><span>${cb.cartao.name}</span><span>${cb.cartao.price > 0 ? formatMoney(cb.cartao.price) : 'Grátis'}</span></div>` : ''}
                            ${cb.extras.includes('foto') ? `<div class="preview-item"><span>Foto</span><span>${formatMoney(20)}</span></div>` : ''}
                        </div>
                        <div style="border-top:1px solid #eee;padding-top:10px;display:flex;justify-content:space-between;">
                            <span style="font-weight:600;">Total</span>
                            <span style="font-size:1.2rem;font-weight:700;color:var(--primary);">${formatMoney(builderActions.getTotal())}</span>
                        </div>
                    </aside>
                </div>
            </div>
        `;
    },

    cart: () => {
        if (!state.cart.length) {
            return `
                <div class="container text-center" style="padding:80px 20px;">
                    <i class="ri-shopping-cart-line" style="font-size:4rem;color:#eee;"></i>
                    <h3 style="margin-top:20px;">Carrinho Vazio</h3>
                    <button class="btn btn-primary" style="margin-top:20px;" onclick="router.navigate('catalog')">Ver Cestas</button>
                </div>
            `;
        }
        
        const subtotal = cartService.getSubtotal();
        const frete = state.shippingCost || 0;
        const total = subtotal + frete;
        
        return `
            <div class="container" style="max-width:800px;padding:20px 12px;">
                <h2 style="margin-bottom:20px;font-size:1.4rem;">Seu Pedido</h2>
                <div class="cart-items-list">
                    ${state.cart.map(item => `
                        <div class="cart-item-card">
                            <img src="${getCartItemImage(item)}" class="cart-item-img" alt="${item.name}">
                            <div class="cart-item-info">
                                <strong class="cart-item-name">${item.name}</strong>
                                ${item.type === 'custom' ? '<span class="cart-item-badge">Personalizada</span>' : ''}
                                <div class="cart-item-unit-price">Unit.: ${formatMoney(item.unitPrice || item.price / (item.quantity || 1))}</div>
                            </div>
                            <div class="cart-item-actions">
                                <div class="cart-item-qty">
                                    <button onclick="cartService.updateQuantity(${item.cartId}, -1)" class="qty-btn">
                                        <i class="ri-subtract-line"></i>
                                    </button>
                                    <span class="qty-value">${item.quantity || 1}</span>
                                    <button onclick="cartService.updateQuantity(${item.cartId}, 1)" class="qty-btn">
                                        <i class="ri-add-line"></i>
                                    </button>
                                </div>
                                <div class="cart-item-price">
                                    <div class="price-value">${formatMoney(item.price)}</div>
                                    <button onclick="cartService.remove(${item.cartId})" class="remove-btn">
                                        <i class="ri-delete-bin-line"></i> Remover
                                    </button>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
                <div style="background:white;padding:20px;border-radius:16px;box-shadow:var(--shadow-md);">
                    
                    <!-- Seção 1: Dados do Cliente -->
                    <div style="margin-bottom:20px;">
                        <h4 style="margin-bottom:12px;color:var(--primary);display:flex;align-items:center;gap:8px;font-size:1rem;">
                            <i class="ri-user-line"></i> Seus Dados
                        </h4>
                        <div class="form-group">
                            <label class="form-label">Nome *</label>
                            <input id="customer-name" class="form-input" required placeholder="Seu nome completo">
                        </div>

                        <div class="form-group">
                            <label class="form-label">WhatsApp *</label>
                            <input id="customer-whatsapp" class="form-input" type="tel" required placeholder="(00) 00000-0000">
                        </div>

                        <div class="form-group">
                            <label class="form-label">E-mail *</label>
                            <input id="customer-email" class="form-input" type="email" required placeholder="seu@email.com">
                        </div>
                    </div>

                    <!-- Seção 2: Endereço de Entrega -->
                    <div style="margin-bottom:25px;">
                        <h4 style="margin-bottom:15px;color:var(--primary);display:flex;align-items:center;gap:8px;">
                            <i class="ri-map-pin-line"></i> Endereço de Entrega
                        </h4>
                        
                        <div class="form-group">
                            <label class="form-label">CEP *</label>
                            <div style="display:flex;gap:10px;">
                                <input id="customer-cep" class="form-input" required placeholder="00000-000" maxlength="9" 
                                    oninput="formatCEP(this); if(this.value.length === 9) buscarCEP(this.value);"
                                    style="flex:1;max-width:150px;">
                                <button type="button" onclick="buscarCEP(document.getElementById('customer-cep').value)" 
                                    class="btn btn-outline btn-sm" id="btn-buscar-cep">
                                    <i class="ri-search-line"></i> Buscar
                                </button>
                            </div>
                            <div id="cep-status" style="font-size:0.8rem;margin-top:6px;"></div>
                        </div>

                        <div class="form-group">
                            <label class="form-label">Rua *</label>
                            <input id="customer-rua" class="form-input" required placeholder="Nome da rua">
                        </div>

                        <div style="display:grid;grid-template-columns:100px 1fr;gap:10px;">
                            <div class="form-group">
                                <label class="form-label">Número *</label>
                                <input id="customer-numero" class="form-input" required placeholder="Nº">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Complemento</label>
                                <input id="customer-complemento" class="form-input" placeholder="Apto, bloco, etc.">
                            </div>
                        </div>

                        <div class="form-group">
                            <label class="form-label">Bairro *</label>
                            <input id="customer-bairro" class="form-input" required placeholder="Bairro">
                        </div>

                        <div style="display:grid;grid-template-columns:1fr 80px;gap:10px;">
                            <div class="form-group">
                                <label class="form-label">Cidade *</label>
                                <input id="customer-cidade" class="form-input" required placeholder="Cidade">
                            </div>
                            <div class="form-group">
                                <label class="form-label">UF *</label>
                                <input id="customer-uf" class="form-input" required placeholder="SP" maxlength="2" style="text-transform:uppercase;">
                            </div>
                        </div>

                        <!-- Frete -->
                        <div id="frete-info" style="margin-top:15px;padding:15px;border-radius:10px;background:#f8f9fa;display:none;">
                            <div style="display:flex;justify-content:space-between;align-items:center;">
                                <div>
                                    <i class="ri-truck-line" style="color:var(--primary);"></i>
                                    <span style="font-weight:600;" id="frete-label">Frete</span>
                                </div>
                                <span style="font-weight:700;color:var(--primary);" id="frete-valor">R$ 0,00</span>
                            </div>
                            <p id="frete-descricao" style="font-size:0.8rem;color:#666;margin-top:8px;"></p>
                        </div>

                        <div id="frete-erro" style="margin-top:15px;padding:15px;border-radius:10px;background:#ffe6e6;color:#d63031;display:none;">
                            <i class="ri-error-warning-line"></i>
                            <span id="frete-erro-msg"></span>
                        </div>
                    </div>

                    <!-- Resumo do Pedido -->
                    <div style="border-top:1px solid #eee;padding-top:20px;margin-bottom:25px;">
                        <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
                            <span>Subtotal</span>
                            <span>${formatMoney(subtotal)}</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
                            <span>Frete</span>
                            <span id="resumo-frete">${frete > 0 ? formatMoney(frete) : 'A calcular'}</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;font-size:1.3rem;font-weight:700;padding-top:12px;border-top:1px solid #eee;">
                            <span>Total</span>
                            <span style="color:var(--primary);" id="resumo-total">${formatMoney(total)}</span>
                        </div>
                    </div>

                    <!-- Seção 3: Pagamento -->
                    <div>
                        <h4 style="margin-bottom:15px;color:var(--primary);display:flex;align-items:center;gap:8px;">
                            <i class="ri-bank-card-line"></i> Pagamento
                        </h4>
                        
                        <div style="display:flex;flex-direction:column;gap:12px;">
                            <button id="btn-pagar" onclick="handleCheckout()" class="btn btn-primary btn-block" 
                                style="border-radius:14px;padding:18px;font-size:1.05rem;">
                                <i class="ri-secure-payment-line"></i> Pagar com MercadoPago
                            </button>
                            
                            <div style="display:flex;align-items:center;gap:12px;margin:4px 0;">
                                <div style="flex:1;height:1px;background:#e0e0e0;"></div>
                                <span style="font-size:0.8rem;color:#aaa;">ou</span>
                                <div style="flex:1;height:1px;background:#e0e0e0;"></div>
                            </div>
                            
                            <button onclick="submitOrderViaWhatsApp()" class="btn btn-block" 
                                style="background:#25D366;color:white;border-radius:14px;padding:16px;font-size:0.95rem;">
                                <i class="ri-whatsapp-line" style="font-size:1.2rem;"></i> Finalizar via WhatsApp
                            </button>
                        </div>
                        
                        <p style="font-size:0.75rem;color:#aaa;text-align:center;margin-top:18px;">
                            <i class="ri-shield-check-line"></i> Pagamento seguro — PIX, Cartão ou Boleto via MercadoPago
                        </p>
                    </div>
                </div>
            </div>
        `;
    }
};
