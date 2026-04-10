// ========================================
// API de Configuração Pública
// ========================================
// Retorna configurações públicas necessárias para o frontend

export default function handler(req, res) {
  // Apenas permite GET
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Método não permitido" });
  }

  // Retorna a public key do MercadoPago (é segura para expor no frontend)
  const publicKey = process.env.MP_PUBLIC_KEY;

  if (!publicKey) {
    console.warn("⚠️ MP_PUBLIC_KEY não configurada!");
    return res.status(500).json({ 
      error: "Configuração de pagamento incompleta" 
    });
  }

  return res.status(200).json({
    mercadoPagoPublicKey: publicKey,
    // Outras configurações públicas podem ser adicionadas aqui
  });
}
