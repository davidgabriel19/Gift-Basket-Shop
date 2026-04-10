/**
 * Verifica se o header Authorization contém o token admin correto
 */
export function checkAuth(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return false;

  const token = authHeader.replace("Bearer ", "");
  return token === process.env.ADMIN_PASSWORD;
}

/**
 * Middleware que retorna 401 se não autenticado
 * Retorna true se autenticado, false se não (já enviou resposta)
 */
export function requireAdmin(req, res) {
  if (!checkAuth(req)) {
    res.status(401).json({ error: "Não autorizado" });
    return false;
  }
  return true;
}
