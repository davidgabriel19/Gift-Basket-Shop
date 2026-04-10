// ========================================
// INTEGRAÇÃO COM WHATSAPP
// ========================================
// 
// Opções de integração:
// 1. WhatsApp Business API (requer conta business e aprovação)
// 2. Twilio WhatsApp API
// 3. Link direto wa.me (para redirecionamento)
//
// Esta implementação usa a abordagem de webhook para notificar
// o admin e pode ser expandida para usar APIs de terceiros.
//
// VARIÁVEIS DE AMBIENTE:
// - WHATSAPP_ADMIN_NUMBER: Número do admin para notificações (ex: 5511999999999)
// - TWILIO_ACCOUNT_SID: (opcional) Para envio automático via Twilio
// - TWILIO_AUTH_TOKEN: (opcional) Token de autenticação Twilio
// - TWILIO_WHATSAPP_FROM: (opcional) Número Twilio WhatsApp
//
// ========================================

/**
 * Gera um link do WhatsApp para abrir uma conversa
 * @param {string} phone - Número de telefone (com código do país)
 * @param {string} message - Mensagem pré-preenchida
 * @returns {string} URL do WhatsApp
 */
export function generateWhatsAppLink(phone, message = '') {
  // Remove caracteres não numéricos
  const cleanPhone = phone.replace(/\D/g, '');
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
}

/**
 * Formata uma mensagem de notificação de pedido
 * @param {Object} order - Dados do pedido
 * @returns {string} Mensagem formatada
 */
export function formatOrderNotification(order) {
  const items = order.items?.map(i => `• ${i.name}: R$ ${Number(i.price).toFixed(2)}`).join('\n') || '';
  
  return `🛒 *Novo Pedido #${order.id}*

👤 *Cliente:* ${order.customer_name}
📱 *WhatsApp:* ${order.customer_whatsapp}
📧 *Email:* ${order.customer_email}
📍 *Endereço:* ${order.customer_address}

*Itens:*
${items}

💰 *Total:* R$ ${Number(order.total_amount).toFixed(2)}
📊 *Status:* ${order.status}

_Pedido recebido em ${new Date().toLocaleString('pt-BR')}_`;
}

/**
 * Formata uma mensagem de confirmação para o cliente
 * @param {Object} order - Dados do pedido
 * @returns {string} Mensagem formatada
 */
export function formatCustomerConfirmation(order) {
  return `Olá ${order.customer_name}! 👋

Recebemos seu pedido #${order.id} da *Gift Basket Shop*! 🎁

💰 Total: R$ ${Number(order.total_amount).toFixed(2)}

Assim que seu pedido for preparado, entraremos em contato para combinar a entrega.

Obrigado por escolher a Gift Basket Shop! 💝`;
}

/**
 * Envia notificação de novo pedido para o admin
 * @param {Object} order - Dados do pedido
 * @returns {Promise<Object>} Resultado do envio
 */
export async function notifyAdminNewOrder(order) {
  const adminNumber = process.env.WHATSAPP_ADMIN_NUMBER;
  
  if (!adminNumber) {
    console.warn("⚠️ WHATSAPP_ADMIN_NUMBER não configurado");
    return { success: false, reason: "Admin number not configured" };
  }

  // Se tiver Twilio configurado, envia via API
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    return await sendViaTwilio(adminNumber, formatOrderNotification(order));
  }

  // Caso contrário, retorna o link para envio manual
  const link = generateWhatsAppLink(adminNumber, formatOrderNotification(order));
  console.log("📱 Link WhatsApp Admin:", link);
  
  return { 
    success: true, 
    method: 'manual',
    link 
  };
}

/**
 * Envia mensagem via Twilio WhatsApp API
 * @param {string} to - Número de destino
 * @param {string} message - Mensagem a enviar
 * @returns {Promise<Object>} Resultado do envio
 */
async function sendViaTwilio(to, message) {
  try {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_WHATSAPP_FROM;

    if (!from) {
      throw new Error("TWILIO_WHATSAPP_FROM não configurado");
    }

    const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64'),
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        To: `whatsapp:+${to.replace(/\D/g, '')}`,
        From: `whatsapp:+${from.replace(/\D/g, '')}`,
        Body: message
      })
    });

    const result = await response.json();
    
    if (response.ok) {
      console.log("✅ WhatsApp enviado via Twilio:", result.sid);
      return { success: true, method: 'twilio', sid: result.sid };
    } else {
      console.error("❌ Erro Twilio:", result);
      return { success: false, method: 'twilio', error: result.message };
    }
  } catch (error) {
    console.error("❌ Erro ao enviar via Twilio:", error);
    return { success: false, method: 'twilio', error: error.message };
  }
}

export default {
  generateWhatsAppLink,
  formatOrderNotification,
  formatCustomerConfirmation,
  notifyAdminNewOrder
};
