// ========================================
// ROUTER
// ========================================

const router = {
    current: 'home',
    navigate(name) {
        router.current = name;
        window.scrollTo(0, 0);
        router.render();
        document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
        const activeBtn = document.getElementById(`nav-${name}`);
        if (activeBtn) activeBtn.classList.add('active');
    },
    render() {
        const view = Views[router.current];
        document.getElementById('app').innerHTML = view ? view() : Views.home();
        updateBadge();
    }
};

// ========================================
// BUILDER ACTIONS
// ========================================

const builderActions = {
    getTotal() {
        const cb = state.customBasket;
        let total = cb.cesta ? Number(cb.cesta.price) : 0;
        cb.items.forEach(i => total += Number(i.price) * (i.quantity || 1));
        if (cb.cartao?.price) total += Number(cb.cartao.price);
        if (cb.extras.includes('foto')) total += 20;
        return total;
    },
    getTotalItems() {
        const cb = state.customBasket;
        return cb.items.reduce((sum, i) => sum + (i.quantity || 1), 0);
    },
    selectCesta(id) {
        state.customBasket.cesta = state.basketOptions.cestas.find(c => c.id === id);
        state.customBasket.items = [];
        router.render();
    },
    selectCategory(cat) {
        state.selectedCategory = cat;
        router.render();
    },
    selectCartao(id) {
        if (id === null) {
            state.customBasket.cartao = null;
            state.customBasket.message = '';
        } else {
            state.customBasket.cartao = state.basketOptions.cartoes.find(c => c.id === id);
        }
        router.render();
    },
    addItem(id) {
        const cb = state.customBasket;
        const existingIdx = cb.items.findIndex(i => i.id === id);
        
        if (existingIdx >= 0) {
            // Item já existe, incrementar quantidade
            const maxItems = cb.cesta?.max_items || 0;
            const totalItems = this.getTotalItems();
            if (maxItems && totalItems >= maxItems) {
                toast(`Máximo de ${maxItems} itens para esta cesta`, 'error');
                return;
            }
            cb.items[existingIdx].quantity = (cb.items[existingIdx].quantity || 1) + 1;
        } else {
            // Novo item
            const maxItems = cb.cesta?.max_items || 0;
            const totalItems = this.getTotalItems();
            if (maxItems && totalItems >= maxItems) {
                toast(`Máximo de ${maxItems} itens para esta cesta`, 'error');
                return;
            }
            const item = state.products.find(p => p.id === id);
            if (item) {
                cb.items.push({ ...item, quantity: 1 });
            }
        }
        router.render();
    },
    removeItem(id) {
        const cb = state.customBasket;
        const existingIdx = cb.items.findIndex(i => i.id === id);
        
        if (existingIdx >= 0) {
            const currentQty = cb.items[existingIdx].quantity || 1;
            if (currentQty > 1) {
                cb.items[existingIdx].quantity = currentQty - 1;
            } else {
                cb.items.splice(existingIdx, 1);
            }
        }
        router.render();
    },
    getItemQuantity(id) {
        const item = state.customBasket.items.find(i => i.id === id);
        return item ? (item.quantity || 1) : 0;
    },
    toggleItem(id) {
        // Mantido para compatibilidade, mas agora usa addItem/removeItem
        const cb = state.customBasket;
        const idx = cb.items.findIndex(i => i.id === id);
        if (idx >= 0) {
            cb.items.splice(idx, 1);
        } else {
            this.addItem(id);
            return; // addItem já faz o render
        }
        router.render();
    },
    setMessage(val) {
        state.customBasket.message = val.substring(0, MAX_MESSAGE_LENGTH);
    },
    toggleExtra(val) {
        const idx = state.customBasket.extras.indexOf(val);
        if (idx >= 0) state.customBasket.extras.splice(idx, 1);
        else state.customBasket.extras.push(val);
        router.render();
    },
    next() {
        const cb = state.customBasket;
        if (cb.step === 1 && !cb.cesta) return toast('Escolha uma cesta', 'error');
        if (cb.step === 2 && cb.items.length === 0) return toast('Adicione pelo menos um item', 'error');
        if (cb.step < 3) { cb.step++; router.render(); }
        else cartService.addCustom();
    },
    prev() {
        if (state.customBasket.step > 1) { state.customBasket.step--; router.render(); }
    }
};

// ========================================
// READY DETAIL ACTIONS
// ========================================

const readyDetailActions = {
    selectCartao(id) {
        if (id === null) {
            state.readyBasketFinish.cartao = null;
            state.readyBasketFinish.message = '';
        } else {
            state.readyBasketFinish.cartao = state.basketOptions.cartoes.find(c => c.id === id);
        }
        router.render();
    },
    setMessage(val) {
        state.readyBasketFinish.message = val.substring(0, MAX_MESSAGE_LENGTH);
    },
    toggleExtra(val) {
        const idx = state.readyBasketFinish.extras.indexOf(val);
        if (idx >= 0) state.readyBasketFinish.extras.splice(idx, 1);
        else state.readyBasketFinish.extras.push(val);
        router.render();
    },
    finish() {
        const rf = state.readyBasketFinish;
        const product = state.products.find(p => p.id === rf.productId);
        if (!product) return;
        cartService.addReady(product, { cartao: rf.cartao, message: rf.message, extras: rf.extras });
        state.readyBasketFinish = { productId: null, cartao: null, message: '', extras: [] };
        router.navigate('cart');
    }
};

// ========================================
// INIT
// ========================================

async function init() {
    try {
        const [products, basketOptions] = await Promise.all([
            api.getProducts().catch(() => []),
            api.getBasketOptions().catch(() => [])
        ]);

        state.products = products;
        state.basketOptions.cestas = basketOptions.filter(o => o.type === 'cesta');
        state.basketOptions.cartoes = basketOptions.filter(o => o.type === 'cartao');
        state.loading = false;
        router.render();
    } catch (err) {
        console.error('Init error:', err);
        state.loading = false;
        router.render();
    }
}

document.addEventListener('DOMContentLoaded', init);

// ========================================
// CEP & FRETE
// ========================================

function formatCEP(input) {
    let value = input.value.replace(/\D/g, '');
    if (value.length > 5) {
        value = value.substring(0, 5) + '-' + value.substring(5, 8);
    }
    input.value = value;
}

async function buscarCEP(cep) {
    const cepLimpo = cep.replace(/\D/g, '');
    
    if (cepLimpo.length !== 8) {
        showCepStatus('CEP deve ter 8 dígitos', 'error');
        return;
    }
    
    const btnBuscar = document.getElementById('btn-buscar-cep');
    if (btnBuscar) {
        btnBuscar.disabled = true;
        btnBuscar.innerHTML = '<i class="ri-loader-4-line" style="animation:spin 1s linear infinite;display:inline-block;"></i>';
    }
    
    showCepStatus('Buscando endereço...', 'loading');
    
    try {
        const response = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
        const data = await response.json();
        
        if (data.erro) {
            showCepStatus('CEP não encontrado', 'error');
            limparCamposEndereco();
            return;
        }
        
        // Preencher campos
        document.getElementById('customer-rua').value = data.logradouro || '';
        document.getElementById('customer-bairro').value = data.bairro || '';
        document.getElementById('customer-cidade').value = data.localidade || '';
        document.getElementById('customer-uf').value = data.uf || '';
        
        showCepStatus('Endereço encontrado!', 'success');
        
        // Calcular frete baseado na cidade
        calcularFrete(data.localidade, data.uf, cepLimpo);
        
        // Focar no campo número
        document.getElementById('customer-numero').focus();
        
    } catch (error) {
        console.error('Erro ao buscar CEP:', error);
        showCepStatus('Erro ao buscar CEP. Tente novamente.', 'error');
    } finally {
        if (btnBuscar) {
            btnBuscar.disabled = false;
            btnBuscar.innerHTML = '<i class="ri-search-line"></i> Buscar';
        }
    }
}

function showCepStatus(message, type) {
    const statusEl = document.getElementById('cep-status');
    if (!statusEl) return;
    
    const colors = {
        loading: '#666',
        success: '#27ae60',
        error: '#e74c3c'
    };
    
    const icons = {
        loading: 'ri-loader-4-line',
        success: 'ri-check-line',
        error: 'ri-error-warning-line'
    };
    
    statusEl.innerHTML = `<i class="${icons[type]}" style="${type === 'loading' ? 'animation:spin 1s linear infinite;display:inline-block;' : ''}"></i> ${message}`;
    statusEl.style.color = colors[type];
}

function limparCamposEndereco() {
    document.getElementById('customer-rua').value = '';
    document.getElementById('customer-bairro').value = '';
    document.getElementById('customer-cidade').value = '';
    document.getElementById('customer-uf').value = '';
}

async function calcularFrete(cidade, uf, cep) {
    const freteInfo = document.getElementById('frete-info');
    const freteErro = document.getElementById('frete-erro');
    const resumoFrete = document.getElementById('resumo-frete');
    const resumoTotal = document.getElementById('resumo-total');
    
    // Verificar se é em São Paulo
    if (uf !== 'SP') {
        mostrarErroFrete('No momento, realizamos entregas apenas em São Paulo.');
        return;
    }
    
    // Normalizar nome da cidade
    const cidadeNorm = normalizarTexto(cidade);
    const isCityMatch = cidadeNorm.includes('samplecity') && cidadeNorm.includes('paulista');
    
    if (isCityMatch) {
        // Dentro de Sample City
        state.shippingCost = SHIPPING_CONFIG.withinCity.price;
        state.shippingInfo = SHIPPING_CONFIG.withinCity;
        state.canDeliver = true;
        
        mostrarInfoFrete(
            SHIPPING_CONFIG.withinCity.label,
            SHIPPING_CONFIG.withinCity.price,
            'Entrega rápida dentro da cidade'
        );
    } else {
        // Verificar distância usando API de geocoding gratuita
        try {
            const distancia = await calcularDistanciaPorCEP(cep);
            
            if (distancia !== null && distancia <= 15) {
                // Dentro do raio de 15km
                state.shippingCost = SHIPPING_CONFIG.within15km.price;
                state.shippingInfo = SHIPPING_CONFIG.within15km;
                state.canDeliver = true;
                
                mostrarInfoFrete(
                    SHIPPING_CONFIG.within15km.label,
                    SHIPPING_CONFIG.within15km.price,
                    `Distância aproximada: ${distancia.toFixed(1)}km de Sample City`
                );
            } else {
                // Fora do raio de entrega
                mostrarErroFrete('Infelizmente, no momento não realizamos entregas neste endereço. Atendemos apenas Sample City e região (raio de 15km).');
            }
        } catch (error) {
            // Se não conseguir calcular, verificar se é cidade próxima conhecida
            const cidadesProximas = [
                'atibaia', 'piracaia', 'joanopolis', 'pedra bela', 'pinhalzinho',
                'vargem', 'tuiuti', 'nazare paulista', 'bom jesus dos perdoes',
                'itatiba', 'jarinu', 'morungaba'
            ];
            
            const cidadeProxima = cidadesProximas.some(c => cidadeNorm.includes(c));
            
            if (cidadeProxima) {
                state.shippingCost = SHIPPING_CONFIG.within15km.price;
                state.shippingInfo = SHIPPING_CONFIG.within15km;
                state.canDeliver = true;
                
                mostrarInfoFrete(
                    SHIPPING_CONFIG.within15km.label,
                    SHIPPING_CONFIG.within15km.price,
                    'Cidade na região de Sample City'
                );
            } else {
                mostrarErroFrete('Infelizmente, no momento não realizamos entregas neste endereço. Atendemos apenas Sample City e região (raio de 15km).');
            }
        }
    }
    
    // Atualizar resumo
    atualizarResumo();
}

async function calcularDistanciaPorCEP(cep) {
    // Usar API Nominatim (OpenStreetMap) para obter coordenadas
    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?postalcode=${cep}&country=Brazil&format=json&limit=1`);
        const data = await response.json();
        
        if (data && data.length > 0) {
            const lat = parseFloat(data[0].lat);
            const lng = parseFloat(data[0].lon);
            
            // Calcular distância usando fórmula de Haversine
            return calcularDistanciaHaversine(
                SAMPLE_CITY.lat, SAMPLE_CITY.lng,
                lat, lng
            );
        }
    } catch (error) {
        console.error('Erro ao calcular distância:', error);
    }
    return null;
}

function calcularDistanciaHaversine(lat1, lon1, lat2, lon2) {
    const R = 6371; // Raio da Terra em km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

function normalizarTexto(texto) {
    return texto.toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s]/g, '');
}

function mostrarInfoFrete(label, valor, descricao) {
    const freteInfo = document.getElementById('frete-info');
    const freteErro = document.getElementById('frete-erro');
    
    if (freteInfo) {
        freteInfo.style.display = 'block';
        freteInfo.style.background = '#e8f5e9';
        document.getElementById('frete-label').textContent = label;
        document.getElementById('frete-valor').textContent = formatMoney(valor);
        document.getElementById('frete-descricao').textContent = descricao;
    }
    
    if (freteErro) {
        freteErro.style.display = 'none';
    }
}

function mostrarErroFrete(mensagem) {
    const freteInfo = document.getElementById('frete-info');
    const freteErro = document.getElementById('frete-erro');
    
    state.shippingCost = 0;
    state.shippingInfo = null;
    state.canDeliver = false;
    
    if (freteInfo) {
        freteInfo.style.display = 'none';
    }
    
    if (freteErro) {
        freteErro.style.display = 'block';
        document.getElementById('frete-erro-msg').textContent = mensagem;
    }
    
    atualizarResumo();
}

function atualizarResumo() {
    const resumoFrete = document.getElementById('resumo-frete');
    const resumoTotal = document.getElementById('resumo-total');
    
    const subtotal = cartService.getSubtotal();
    const frete = state.shippingCost || 0;
    const total = subtotal + frete;
    
    if (resumoFrete) {
        resumoFrete.textContent = frete > 0 ? formatMoney(frete) : (state.canDeliver === false ? 'Indisponível' : 'A calcular');
    }
    
    if (resumoTotal) {
        resumoTotal.textContent = formatMoney(total);
    }
}

// ========================================
// CHECKOUT - PAGAMENTO VIA LINK MP
// ========================================

let isProcessingPayment = false;

// Link de pagamento do MercadoPago (valor aberto, cliente digita)
const MP_PAYMENT_LINK = 'https://link.mercadopago.com.br/gift-basket-shop';

async function handleCheckout() {
    if (isProcessingPayment) return;

    // Validar dados do cliente
    const name = document.getElementById('customer-name')?.value.trim();
    const whatsapp = document.getElementById('customer-whatsapp')?.value.trim();
    const email = document.getElementById('customer-email')?.value.trim();
    
    // Novos campos de endereço
    const cep = document.getElementById('customer-cep')?.value.trim();
    const rua = document.getElementById('customer-rua')?.value.trim();
    const numero = document.getElementById('customer-numero')?.value.trim();
    const complemento = document.getElementById('customer-complemento')?.value.trim();
    const bairro = document.getElementById('customer-bairro')?.value.trim();
    const cidade = document.getElementById('customer-cidade')?.value.trim();
    const uf = document.getElementById('customer-uf')?.value.trim();

    if (!name) { toast('Preencha seu nome', 'error'); document.getElementById('customer-name')?.focus(); return; }
    if (!whatsapp) { toast('Preencha seu WhatsApp', 'error'); document.getElementById('customer-whatsapp')?.focus(); return; }
    if (!email) { toast('Preencha seu e-mail', 'error'); document.getElementById('customer-email')?.focus(); return; }
    if (!cep) { toast('Preencha o CEP', 'error'); document.getElementById('customer-cep')?.focus(); return; }
    if (!rua) { toast('Preencha a rua', 'error'); document.getElementById('customer-rua')?.focus(); return; }
    if (!numero) { toast('Preencha o número', 'error'); document.getElementById('customer-numero')?.focus(); return; }
    if (!bairro) { toast('Preencha o bairro', 'error'); document.getElementById('customer-bairro')?.focus(); return; }
    if (!cidade) { toast('Preencha a cidade', 'error'); document.getElementById('customer-cidade')?.focus(); return; }
    if (!uf) { toast('Preencha o estado', 'error'); document.getElementById('customer-uf')?.focus(); return; }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        toast('Informe um e-mail válido', 'error');
        document.getElementById('customer-email')?.focus();
        return;
    }

    // Verificar se entrega é possível
    if (!state.canDeliver) {
        toast('Não realizamos entregas neste endereço', 'error');
        return;
    }

    if (!state.cart.length) {
        toast('Seu carrinho está vazio', 'error');
        return;
    }

    // Montar endereço completo
    const address = `${rua}, ${numero}${complemento ? ', ' + complemento : ''} - ${bairro}, ${cidade}/${uf} - CEP: ${cep}`;

    isProcessingPayment = true;

    const btn = document.getElementById('btn-pagar');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="ri-loader-4-line" style="animation:spin 1s linear infinite;display:inline-block;"></i> Registrando pedido...';
    }

    try {
        const response = await fetch('/api/payments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                customer: { name, whatsapp, email, address, cep, cidade, uf },
                items: state.cart,
                subtotal: cartService.getSubtotal(),
                shipping: state.shippingCost,
                shippingInfo: state.shippingInfo,
                total: cartService.getTotal()
            })
        });

        const result = await response.json();
        console.log('Resposta do checkout:', result);

        if (!response.ok) {
            throw new Error(result.error || 'Erro ao registrar pedido');
        }

        // Mostrar página intermediária com valor e link de pagamento
        showPaymentPage(result.total, result.order_id, name);

    } catch (err) {
        console.error('Erro no checkout:', err);
        toast(err.message || 'Erro ao processar. Tente novamente.', 'error');
    } finally {
        isProcessingPayment = false;
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="ri-secure-payment-line"></i> Pagar com MercadoPago';
        }
    }
}

function showPaymentPage(total, orderId, customerName) {
    const totalFormatted = formatMoney(total);

    document.getElementById('app').innerHTML = `
        <div style="min-height:100vh;background:linear-gradient(135deg,#f8f9fa 0%,#e9ecef 100%);display:flex;align-items:center;justify-content:center;padding:20px;">
            <div style="background:white;padding:40px 30px;border-radius:24px;box-shadow:0 20px 60px rgba(0,0,0,0.1);max-width:460px;width:100%;text-align:center;">
                
                <div style="width:80px;height:80px;background:linear-gradient(135deg,#00b894,#00cec9);border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 20px;">
                    <i class="ri-check-double-line" style="font-size:40px;color:white;"></i>
                </div>

                <h2 style="color:#2d3436;margin-bottom:6px;font-size:1.4rem;">Pedido Registrado!</h2>
                <p style="color:#636e72;font-size:0.9rem;margin-bottom:24px;">
                    ${customerName}, seu pedido <strong>#${orderId}</strong> foi salvo com sucesso.
                </p>

                <div style="background:linear-gradient(135deg,#dfe6e9,#f1f2f6);border-radius:16px;padding:24px;margin-bottom:20px;">
                    <p style="color:#636e72;font-size:0.85rem;margin-bottom:8px;">Valor a pagar no MercadoPago:</p>
                    <div id="valor-display" style="font-size:2.4rem;font-weight:800;color:#2d3436;letter-spacing:-1px;line-height:1;">
                        ${totalFormatted}
                    </div>
                </div>

                <button onclick="copyValue('${total.toFixed(2).replace('.', ',')}')" id="btn-copiar"
                    style="width:100%;padding:14px;border:2px dashed #b2bec3;border-radius:12px;background:white;cursor:pointer;font-size:0.95rem;color:#636e72;margin-bottom:12px;display:flex;align-items:center;justify-content:center;gap:8px;transition:all 0.2s;">
                    <i class="ri-file-copy-line"></i>
                    Copiar valor: <strong>${totalFormatted}</strong>
                </button>

                <a href="${MP_PAYMENT_LINK}" target="_blank" rel="noopener"
                    style="display:flex;align-items:center;justify-content:center;gap:10px;width:100%;padding:18px;background:linear-gradient(135deg,#009ee3,#007eb5);color:white;text-decoration:none;border-radius:14px;font-size:1.1rem;font-weight:700;box-shadow:0 8px 25px rgba(0,158,227,0.3);transition:all 0.3s;"
                    onmouseover="this.style.transform='translateY(-2px)';this.style.boxShadow='0 12px 30px rgba(0,158,227,0.4)'"
                    onmouseout="this.style.transform='none';this.style.boxShadow='0 8px 25px rgba(0,158,227,0.3)'">
                    <img src="https://http2.mlstatic.com/frontend-assets/mp-web-navigation/ui-navigation/6.6.92/mercadopago/logo__large@2x.png" 
                        alt="MercadoPago" style="height:22px;filter:brightness(10);"
                        onerror="this.style.display='none'">
                    Ir para o Pagamento
                    <i class="ri-arrow-right-line"></i>
                </a>

                <div style="background:#fff8e1;border-radius:12px;padding:16px;margin-top:16px;text-align:left;">
                    <p style="font-size:0.82rem;color:#f39c12;font-weight:600;margin-bottom:8px;display:flex;align-items:center;gap:6px;">
                        <i class="ri-information-line"></i> Como pagar:
                    </p>
                    <ol style="font-size:0.8rem;color:#636e72;padding-left:18px;line-height:1.8;margin:0;">
                        <li>Clique em <strong>"Copiar valor"</strong> acima</li>
                        <li>Clique em <strong>"Ir para o Pagamento"</strong></li>
                        <li>Cole o valor <strong>${totalFormatted}</strong> no campo de pagamento</li>
                        <li>Escolha PIX, Cartao ou Boleto e finalize</li>
                    </ol>
                </div>

                <div style="margin-top:20px;padding-top:16px;border-top:1px solid #f1f2f6;">
                    <a href="/" style="color:#b2bec3;font-size:0.85rem;text-decoration:none;display:flex;align-items:center;justify-content:center;gap:6px;">
                        <i class="ri-home-line"></i> Voltar para a loja
                    </a>
                </div>
            </div>
        </div>
    `;
}

function copyValue(value) {
    var textToCopy = value;
    var btnCopiar = document.getElementById('btn-copiar');

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(textToCopy).then(function() {
            showCopySuccess(btnCopiar);
        }).catch(function() {
            fallbackCopy(textToCopy, btnCopiar);
        });
    } else {
        fallbackCopy(textToCopy, btnCopiar);
    }
}

function fallbackCopy(text, btnCopiar) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
        document.execCommand('copy');
        showCopySuccess(btnCopiar);
    } catch (e) {
        toast('Nao foi possivel copiar. Anote o valor manualmente.', 'error');
    }
    document.body.removeChild(textarea);
}

function showCopySuccess(btn) {
    if (btn) {
        btn.innerHTML = '<i class="ri-check-line" style="color:#00b894;"></i> <strong style="color:#00b894;">Valor copiado!</strong>';
        btn.style.borderColor = '#00b894';
        btn.style.background = '#f0fff4';
        setTimeout(function() {
            btn.innerHTML = '<i class="ri-file-copy-line"></i> Copiar valor novamente';
            btn.style.borderColor = '#b2bec3';
            btn.style.background = 'white';
        }, 3000);
    }
    toast('Valor copiado! Cole no MercadoPago.', 'success');
}

function submitOrderViaWhatsApp() {
    const name = document.getElementById('customer-name')?.value.trim();
    const whatsapp = document.getElementById('customer-whatsapp')?.value.trim();
    const email = document.getElementById('customer-email')?.value.trim();
    
    // Novos campos de endereço
    const cep = document.getElementById('customer-cep')?.value.trim();
    const rua = document.getElementById('customer-rua')?.value.trim();
    const numero = document.getElementById('customer-numero')?.value.trim();
    const complemento = document.getElementById('customer-complemento')?.value.trim();
    const bairro = document.getElementById('customer-bairro')?.value.trim();
    const cidade = document.getElementById('customer-cidade')?.value.trim();
    const uf = document.getElementById('customer-uf')?.value.trim();

    if (!name) { toast('Preencha seu nome', 'error'); return; }
    if (!whatsapp) { toast('Preencha seu WhatsApp', 'error'); return; }
    if (!email) { toast('Preencha seu e-mail', 'error'); return; }
    if (!cep) { toast('Preencha o CEP', 'error'); return; }
    if (!rua) { toast('Preencha a rua', 'error'); return; }
    if (!numero) { toast('Preencha o número', 'error'); return; }
    if (!bairro) { toast('Preencha o bairro', 'error'); return; }
    if (!cidade) { toast('Preencha a cidade', 'error'); return; }

    // Verificar se entrega é possível
    if (!state.canDeliver) {
        toast('Não realizamos entregas neste endereço', 'error');
        return;
    }

    if (!state.cart.length) {
        toast('Seu carrinho está vazio', 'error');
        return;
    }

    const subtotal = cartService.getSubtotal();
    const frete = state.shippingCost || 0;
    const total = cartService.getTotal();
    
    const address = `${rua}, ${numero}${complemento ? ', ' + complemento : ''} - ${bairro}, ${cidade}/${uf} - CEP: ${cep}`;

    // Montar lista de itens com detalhes
    const linhas = [];
    state.cart.forEach(function(item) {
        const qty = item.quantity || 1;
        linhas.push('- ' + (item.name || 'Item') + (qty > 1 ? ` (x${qty})` : '') + ' -- ' + formatMoney(Number(item.price) || 0));
        if (item.type === 'custom' && item.details) {
            var d = item.details;
            if (d.cesta) linhas.push('  Cesta: ' + d.cesta.name);
            if (d.items && d.items.length) {
                linhas.push('  Itens: ' + d.items.map(function(i) { 
                    const itemQty = i.quantity || 1;
                    return i.name + (itemQty > 1 ? ' (x' + itemQty + ')' : ''); 
                }).join(', '));
            }
            if (d.cartao) linhas.push('  Cartao: ' + d.cartao.name);
            if (d.message) linhas.push('  Mensagem: "' + d.message + '"');
            if (d.extras && d.extras.indexOf('foto') >= 0) linhas.push('  + Foto personalizada');
        }
    });

    var parts = [];
    parts.push('*Novo Pedido Gift Basket Shop*');
    parts.push('');
    parts.push('*Cliente:* ' + name);
    parts.push('*WhatsApp:* ' + whatsapp);
    parts.push('*E-mail:* ' + email);
    parts.push('');
    parts.push('*Endereco de Entrega:*');
    parts.push(address);
    parts.push('');
    parts.push('*Itens:*');
    linhas.forEach(function(l) { parts.push(l); });
    parts.push('');
    parts.push('*Subtotal:* ' + formatMoney(subtotal));
    if (frete > 0) {
        parts.push('*Frete:* ' + formatMoney(frete) + ' (' + (state.shippingInfo?.label || 'Entrega') + ')');
    }
    parts.push('*Total: ' + formatMoney(total) + '*');
    parts.push('');
    parts.push('Gostaria de finalizar este pedido!');

    var msg = parts.join('\n');

    const phoneNumber = '15555550100';
    var url = 'https://wa.me/' + phoneNumber + '?text=' + encodeURIComponent(msg);
    window.open(url, '_blank');
    toast('Redirecionando para o WhatsApp...', 'success');
}
