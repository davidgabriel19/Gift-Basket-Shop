export default async function handler(req, res) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido" });
  }

  const { password } = req.body || {};

  if (!password) {
    return res.status(400).json({ error: "Senha é obrigatória" });
  }

  if (!process.env.ADMIN_PASSWORD) {
    console.error("ADMIN_PASSWORD não configurada");
    return res.status(500).json({ error: "Configuração do servidor incompleta" });
  }

  if (password === process.env.ADMIN_PASSWORD) {
    // Em produção, usar JWT ou session token adequado
    // Por simplicidade, retornamos a própria senha como token
    return res.status(200).json({ 
      success: true, 
      token: process.env.ADMIN_PASSWORD 
    });
  }

  return res.status(401).json({ error: "Senha incorreta" });
}
