import { supabase } from "../lib/supabase.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Método não permitido" });
  }

  try {
    const { data, error } = await supabase
      .from("basket_options")
      .select("id, name, description, price, type, icon, image_url")
      .eq("active", true)
      .order("price", { ascending: true });

    if (error) {
      console.error("Erro ao buscar basket options:", error);
      return res.status(500).json({ error: error.message });
    }

    res.status(200).json(data || []);
  } catch (e) {
    console.error("Erro inesperado:", e);
    res.status(500).json({ error: "Erro ao buscar opções da cesta" });
  }
}
