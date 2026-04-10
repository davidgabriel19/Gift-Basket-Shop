// ========================================
// INTEGRAÇÃO COM MERCADO PAGO - SDK v2
// ========================================
// 
// VARIÁVEIS DE AMBIENTE NECESSÁRIAS:
// - MP_ACCESS_TOKEN: Token de acesso (produção ou sandbox)
// - MP_PUBLIC_KEY: Chave pública (para o frontend, se usar Bricks)
//
// IMPORTANTE:
// - Use credenciais de PRODUÇÃO para pagamentos reais
// - Use credenciais de SANDBOX apenas para testes
// - NÃO compre com a mesma conta que criou a preferência
//
// ========================================

import { MercadoPagoConfig, Preference, Payment } from "mercadopago";

const accessToken = process.env.MP_ACCESS_TOKEN;

if (!accessToken) {
  console.error("⚠️ MP_ACCESS_TOKEN não configurada!");
}

/*// Inicializa o cliente do MercadoPago
const client = new MercadoPagoConfig({ 
  accessToken: accessToken || "",
  options: { timeout: 5000 }
});*/

const client = new MercadoPagoConfig({ 
  accessToken,
  options: { timeout: 5000 }
});

// Instâncias dos recursos
export const preferenceClient = new Preference(client);
export const paymentClient = new Payment(client);

export default client;
