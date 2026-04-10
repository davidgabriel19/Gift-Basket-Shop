import { supabase } from "../lib/supabase.js";
import { requireAdmin } from "../lib/auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido" });
  }

  // Upload requer autenticação admin
  if (!requireAdmin(req, res)) return;

  try {
    const { file, name, type, contentType } = req.body;

    if (!file || !name) {
      return res.status(400).json({ error: "Arquivo e nome são obrigatórios" });
    }

    // Decodifica base64
    const buffer = Buffer.from(file, "base64");

    // Gera nome único
    const timestamp = Date.now();
    const safeName = name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const folder = type || "products";
    const path = `${folder}/${timestamp}-${safeName}`;

    // Determina content type
    const mimeType = contentType || getMimeType(name) || "image/png";

    // Upload para Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from("images")
      .upload(path, buffer, {
        contentType: mimeType,
        upsert: true
      });

    if (uploadError) {
      console.error("Erro no upload:", uploadError);
      return res.status(500).json({ error: uploadError.message });
    }

    // Obtém URL pública
    const { data } = supabase.storage.from("images").getPublicUrl(path);

    return res.status(200).json({ 
      url: data.publicUrl,
      path: path
    });

  } catch (e) {
    console.error("Erro no upload:", e);
    return res.status(500).json({ error: "Erro interno no upload" });
  }
}

function getMimeType(filename) {
  const ext = filename.split(".").pop()?.toLowerCase();
  const types = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    webp: "image/webp",
    svg: "image/svg+xml"
  };
  return types[ext] || null;
}
