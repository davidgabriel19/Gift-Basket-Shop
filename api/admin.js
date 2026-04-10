import { supabase } from "../lib/supabase.js";
import { requireAdmin } from "../lib/auth.js";

export default async function handler(req, res) {
  const { action } = req.query;

  // ========================================
  // PRODUTOS
  // ========================================
  if (action === "products") {
    // GET - Listar todos os produtos (requer auth)
    if (req.method === "GET") {
      if (!requireAdmin(req, res)) return;

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.status(200).json(data || []);
    }

    // POST - Criar produto
    if (req.method === "POST") {
      if (!requireAdmin(req, res)) return;

      const product = req.body;

      if (!product.name || !product.price) {
        return res.status(400).json({ error: "Nome e preço são obrigatórios" });
      }

      const { data, error } = await supabase
        .from("products")
        .insert({
          name: product.name,
          description: product.description || "",
          price: Number(product.price),
          category: product.category || "geral",
          image_url: product.image_url || "",
          active: product.active !== false
        })
        .select()
        .single();

      if (error) {
        return res.status(400).json({ error: error.message });
      }

      return res.status(201).json(data);
    }

    // PUT - Atualizar produto
    if (req.method === "PUT") {
      if (!requireAdmin(req, res)) return;

      const { id, ...updates } = req.body;

      if (!id) {
        return res.status(400).json({ error: "ID é obrigatório" });
      }

      const { data, error } = await supabase
        .from("products")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) {
        return res.status(400).json({ error: error.message });
      }

      return res.status(200).json(data);
    }

    // DELETE - Remover produto
    if (req.method === "DELETE") {
      if (!requireAdmin(req, res)) return;

      const { id } = req.body || req.query;

      if (!id) {
        return res.status(400).json({ error: "ID é obrigatório" });
      }

      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", id);

      if (error) {
        return res.status(400).json({ error: error.message });
      }

      return res.status(200).json({ success: true });
    }
  }

  // ========================================
  // PEDIDOS
  // ========================================
  if (action === "orders") {
    if (!requireAdmin(req, res)) return;

    // GET - Listar pedidos
    if (req.method === "GET") {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.status(200).json(data || []);
    }

    // PATCH - Atualizar status do pedido
    if (req.method === "PATCH") {
      const { id, status } = req.body;

      if (!id || !status) {
        return res.status(400).json({ error: "ID e status são obrigatórios" });
      }

      const { error } = await supabase
        .from("orders")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id);

      if (error) {
        return res.status(400).json({ error: error.message });
      }

      return res.status(200).json({ success: true });
    }

    // DELETE - Excluir pedido
    if (req.method === "DELETE") {
      const { id } = req.body || req.query;

      if (!id) {
        return res.status(400).json({ error: "ID é obrigatório" });
      }

      const { error } = await supabase
        .from("orders")
        .delete()
        .eq("id", id);

      if (error) {
        return res.status(400).json({ error: error.message });
      }

      return res.status(200).json({ success: true });
    }
  }

  // ========================================
  // ESTATÍSTICAS
  // ========================================
  if (action === "stats") {
    if (!requireAdmin(req, res)) return;

    try {
      const { data: orders, error } = await supabase
        .from("orders")
        .select("status, total_amount");

      if (error) throw error;

      const total = orders.length;
      const paid = orders.filter(o => o.status === "paid").length;
      const revenue = orders
        .filter(o => o.status === "paid")
        .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

      return res.status(200).json({ total, paid, revenue });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  // ========================================
  // BASKET OPTIONS (opções da cesta)
  // ========================================
  if (action === "basket-options") {
    if (!requireAdmin(req, res)) return;

    if (req.method === "GET") {
      const { data, error } = await supabase
        .from("basket_options")
        .select("*")
        .order("type", { ascending: true });

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.status(200).json(data || []);
    }

    if (req.method === "POST") {
      const option = req.body;

      const { data, error } = await supabase
        .from("basket_options")
        .insert(option)
        .select()
        .single();

      if (error) {
        return res.status(400).json({ error: error.message });
      }

      return res.status(201).json(data);
    }

    if (req.method === "PUT") {
      const { id, ...updates } = req.body;

      const { data, error } = await supabase
        .from("basket_options")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) {
        return res.status(400).json({ error: error.message });
      }

      return res.status(200).json(data);
    }

    if (req.method === "DELETE") {
      const { id } = req.body || req.query;

      const { error } = await supabase
        .from("basket_options")
        .delete()
        .eq("id", id);

      if (error) {
        return res.status(400).json({ error: error.message });
      }

      return res.status(200).json({ success: true });
    }
  }

  return res.status(404).json({ error: "Ação não encontrada" });
}
