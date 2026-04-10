import { paymentClient } from "../lib/mercadopago.js";
import { supabase } from "../lib/supabase.js";
import { sendOrderEmail, sendAdminNotificationEmail } from "../lib/email.js";

// ========================================
// PAGAMENTO VIA LINK DO MERCADO PAGO
// ========================================
// O link fixo fica no frontend (app.js).
// Este backend apenas salva o pedido e retorna o total.
// O webhook continua atualizando status normalmente.
// ========================================

export default async function handler(req, res) {
  const baseUrl = process.env.BASE_URL || "https://gift-basket-shop.vercel.app";

  // ========================================
  // POST - Criar pedido ou webhook
  // ========================================
  if (req.method === "POST") {
    // Verifica se é webhook do MercadoPago
    if (req.body?.data?.id || req.body?.type === "payment") {
      return handleWebhook(req, res);
    }

    // Caso contrário, é criação de pedido + link de pagamento
    return handleCreateOrder(req, res);
  }

  // ========================================
  // GET - Status ou health check
  // ========================================
  if (req.method === "GET") {
    const { payment_id, order_id } = req.query;

    if (payment_id) {
      try {
        const payment = await paymentClient.get({ id: payment_id });
        return res.status(200).json({
          status: payment.status,
          status_detail: payment.status_detail,
          external_reference: payment.external_reference
        });
      } catch (e) {
        return res.status(400).json({ error: e.message });
      }
    }

    if (order_id) {
      try {
        const { data: order } = await supabase
          .from("orders")
          .select("id, status, total_amount")
          .eq("id", order_id)
          .single();
        
        return res.status(200).json(order || { error: "Pedido não encontrado" });
      } catch (e) {
        return res.status(400).json({ error: e.message });
      }
    }

    return res.status(200).json({ 
      message: "API de pagamentos ativa (Link de Pagamento MP)",
      payment_link: MP_PAYMENT_LINK,
      timestamp: new Date().toISOString()
    });
  }

  return res.status(405).json({ error: "Método não permitido" });
}

// ----------------------------------------
// Criar Pedido + Retornar Link de Pagamento
// ----------------------------------------
async function handleCreateOrder(req, res) {
  try {
    const { customer, items, subtotal, shipping, shippingInfo, total } = req.body;

    console.log("=== Novo pedido recebido ===");
    console.log("Customer:", JSON.stringify(customer));
    console.log("Subtotal:", subtotal);
    console.log("Shipping:", shipping);
    console.log("Total recebido:", total);
    console.log("Items count:", items?.length);

    // Validação
    if (!customer || !items || !items.length) {
      return res.status(400).json({ error: "Dados incompletos" });
    }

    if (!customer.email || !customer.name) {
      return res.status(400).json({ error: "Nome e email são obrigatórios" });
    }

    // Calcular subtotal a partir dos itens
    let subtotalCalculado = 0;
    for (const item of items) {
      const preco = parseFloat(item.price) || 0;
      if (preco > 0) subtotalCalculado += preco;
    }

    if (subtotalCalculado <= 0) {
      return res.status(400).json({ 
        error: "Carrinho sem itens válidos" 
      });
    }

    // Adicionar frete ao total
    const freteValor = parseFloat(shipping) || 0;
    const totalFinal = Number((subtotalCalculado + freteValor).toFixed(2));
    
    console.log("Subtotal calculado:", subtotalCalculado);
    console.log("Frete:", freteValor);
    console.log("Total final:", totalFinal);

    // 1. Salvar pedido no Supabase
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        customer_name: customer.name,
        customer_email: customer.email,
        customer_whatsapp: customer.whatsapp || "",
        customer_address: customer.address || "",
        items: items,
        subtotal: subtotalCalculado,
        shipping_cost: freteValor,
        shipping_info: shippingInfo?.label || null,
        total_amount: totalFinal,
        status: "pending",
        payment_method: "mercadopago_link"
      })
      .select()
      .single();

    if (orderError) {
      console.error("Erro ao criar pedido:", orderError);
      return res.status(500).json({ error: "Erro ao criar pedido no banco" });
    }

    console.log("Pedido criado:", order.id);

    // 2. Notificar admin por email sobre o novo pedido
    try {
      await sendAdminNotificationEmail(order);
    } catch (notifyErr) {
      console.error("Erro ao notificar admin:", notifyErr);
      // Não bloqueia o fluxo do pedido
    }

    // 3. Retornar dados do pedido (link de pagamento é fixo no frontend)
    return res.status(200).json({
      order_id: order.id,
      total: totalFinal
    });

  } catch (e) {
    console.error("Erro ao criar pedido:", e);
    return res.status(500).json({ 
      error: "Erro ao processar pedido",
      message: e.message
    });
  }
}

// ----------------------------------------
// Webhook do MercadoPago
// ----------------------------------------
async function handleWebhook(req, res) {
  try {
    console.log("Webhook recebido:", JSON.stringify(req.body, null, 2));

    // Responde imediatamente para o MP
    res.status(200).json({ received: true });

    const { type, data } = req.body;

    if (type !== "payment" || !data?.id) {
      console.log("Webhook ignorado - tipo:", type);
      return;
    }

    const paymentId = data.id;
    console.log("Processando pagamento:", paymentId);

    let payment;
    try {
      payment = await paymentClient.get({ id: paymentId });
    } catch (err) {
      console.error("Erro ao buscar pagamento:", err);
      return;
    }

    if (!payment) {
      console.error("Pagamento não encontrado:", paymentId);
      return;
    }

    const orderId = payment.external_reference;
    const status = payment.status;
    const statusDetail = payment.status_detail;

    console.log(`Payment ${paymentId}: Status=${status}, Detail=${statusDetail}, Order=${orderId}`);

    // Mapear status
    let newStatus;
    switch (status) {
      case "approved":
        newStatus = "paid";
        break;
      case "pending":
      case "in_process":
      case "authorized":
        newStatus = "pending";
        break;
      case "rejected":
      case "cancelled":
      case "refunded":
      case "charged_back":
        newStatus = "cancelled";
        break;
      default:
        newStatus = status;
    }

    // Atualizar pedido (tenta por external_reference)
    if (orderId) {
      const { data: updatedOrder, error } = await supabase
        .from("orders")
        .update({
          status: newStatus,
          mp_payment_id: String(paymentId),
          mp_status: status,
          mp_status_detail: statusDetail,
          updated_at: new Date().toISOString()
        })
        .eq("id", orderId)
        .select()
        .single();

      if (error) {
        console.error("Erro ao atualizar pedido:", error);
      } else {
        console.log(`Pedido ${orderId} atualizado para: ${newStatus}`);

        // Se aprovado, envia email
        if (newStatus === "paid" && updatedOrder) {
          try {
            await sendOrderEmail({
              email: updatedOrder.customer_email,
              customer_name: updatedOrder.customer_name,
              total_amount: updatedOrder.total_amount
            });
            console.log("Email enviado para:", updatedOrder.customer_email);
          } catch (emailErr) {
            console.error("Erro ao enviar email:", emailErr);
          }
        }
      }
    }

  } catch (e) {
    console.error("Erro no webhook:", e);
  }
}
