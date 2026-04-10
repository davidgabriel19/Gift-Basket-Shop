import { supabase } from "../lib/supabase.js";
import { requireAdmin } from "../lib/auth.js";

export default async function handler(req, res) {
  try {
    // GET - Lista pedidos (requer auth)
    if (req.method === "GET") {
      if (!requireAdmin(req, res)) return;

      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.status(200).json(data || []);
    }

    // POST - Criar pedido (público - usado no checkout)
    if (req.method === "POST") {
      const order = req.body;

      if (!order || !order.customer_name) {
        return res.status(400).json({ error: "Dados do pedido inválidos" });
      }

      const { data, error } = await supabase
        .from("orders")
        .insert(order)
        .select()
        .single();

      if (error) {
        console.error("Erro ao criar pedido:", error);
        return res.status(400).json({ error: error.message });
      }

      return res.status(201).json(data);
    }

    // PATCH - Atualizar status (requer auth)
    if (req.method === "PATCH") {
      if (!requireAdmin(req, res)) return;

      const { id, status } = req.body || {};

      if (!id || !status) {
        return res.status(400).json({ error: "ID e status são obrigatórios" });
      }

      const { error } = await supabase
        .from("orders")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id);

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: "Método não permitido" });
  } catch (e) {
    console.error("Erro em /api/orders:", e);
    return res.status(500).json({ error: "Erro interno" });
  }
}
