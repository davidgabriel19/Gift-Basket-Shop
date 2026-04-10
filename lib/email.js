import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

/**
 * Envia email de confirmação para o CLIENTE após pagamento aprovado
 */
export async function sendOrderEmail(order) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.warn("⚠️ Email não configurado (RESEND_API_KEY ou EMAIL_FROM ausente)");
    return null;
  }

  try {
    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: order.email,
      subject: "Recebemos seu pedido 💝",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #778899;">Pedido confirmado, ${order.customer_name}!</h2>
          <p>Recebemos seu pagamento com sucesso.</p>
          <p><strong>Total:</strong> R$ ${Number(order.total_amount).toFixed(2)}</p>
          <p>Em breve enviaremos atualizações do status da sua cesta.</p>
          <br/>
          <p style="color: #666;">Equipe Gift Basket Shop</p>
        </div>
      `
    });
    return result;
  } catch (error) {
    console.error("Erro ao enviar email:", error);
    return null;
  }
}

/**
 * Envia email de NOTIFICAÇÃO para o ADMIN quando um novo pedido é registrado
 */
export async function sendAdminNotificationEmail(order) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.warn("⚠️ Email não configurado (RESEND_API_KEY ou EMAIL_FROM ausente)");
    return null;
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    console.warn("⚠️ ADMIN_EMAIL não configurado - notificação de pedido não enviada");
    return null;
  }

  // Formatar itens do pedido
  const itemsHtml = (order.items || []).map(item => {
    const qty = item.quantity || 1;
    const price = Number(item.price) || 0;
    return `<li>${item.name || 'Item'}${qty > 1 ? ` (x${qty})` : ''} — R$ ${price.toFixed(2)}</li>`;
  }).join('');

  try {
    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: adminEmail,
      subject: `🛒 Novo Pedido #${order.id} — ${order.customer_name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2d3436;">🛒 Novo Pedido Recebido!</h2>
          
          <div style="background: #f8f9fa; border-radius: 12px; padding: 20px; margin: 16px 0;">
            <h3 style="margin-top:0; color: #636e72;">Dados do Cliente</h3>
            <p><strong>Nome:</strong> ${order.customer_name}</p>
            <p><strong>Email:</strong> ${order.customer_email}</p>
            <p><strong>WhatsApp:</strong> ${order.customer_whatsapp || 'Não informado'}</p>
            <p><strong>Endereço:</strong> ${order.customer_address || 'Não informado'}</p>
          </div>

          <div style="background: #f8f9fa; border-radius: 12px; padding: 20px; margin: 16px 0;">
            <h3 style="margin-top:0; color: #636e72;">Itens do Pedido</h3>
            <ul>${itemsHtml || '<li>Sem detalhes dos itens</li>'}</ul>
          </div>

          <div style="background: #dfe6e9; border-radius: 12px; padding: 20px; margin: 16px 0;">
            ${order.subtotal ? `<p><strong>Subtotal:</strong> R$ ${Number(order.subtotal).toFixed(2)}</p>` : ''}
            ${order.shipping_cost ? `<p><strong>Frete:</strong> R$ ${Number(order.shipping_cost).toFixed(2)} (${order.shipping_info || 'Entrega'})</p>` : ''}
            <p style="font-size: 1.2rem;"><strong>💰 Total: R$ ${Number(order.total_amount).toFixed(2)}</strong></p>
          </div>

          <p style="color: #636e72; font-size: 0.85rem;">
            Status: <strong>${order.status}</strong><br>
            Método: ${order.payment_method || 'mercadopago_link'}<br>
            Pedido ID: ${order.id}<br>
            Data: ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
          </p>
        </div>
      `
    });
    console.log("✅ Email de notificação enviado para admin:", adminEmail);
    return result;
  } catch (error) {
    console.error("❌ Erro ao enviar email de notificação para admin:", error);
    return null;
  }
}
