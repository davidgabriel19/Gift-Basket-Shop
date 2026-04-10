import { supabase } from "../lib/supabase.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Método não permitido" });
  }

  try {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("active", true)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Erro ao buscar produtos:", error);
      return res.status(500).json({ error: error.message });
    }

    res.status(200).json(data || []);
  } catch (e) {
    console.error("Erro inesperado:", e);
    res.status(500).json({ error: "Erro interno" });
  }
}
