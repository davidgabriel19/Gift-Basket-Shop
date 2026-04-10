import { supabase } from "../lib/supabase.js";
import { Resend } from "resend";

export default async function handler(req, res) {
  const result = {
    timestamp: new Date().toISOString(),
    services: {}
  };

  // 1. Database (Supabase)
  try {
    const { error } = await supabase.from("products").select("id").limit(1);
    result.services.database = error ? "fail" : "ok";
    if (error) result.services.database_error = error.message;
  } catch (e) {
    result.services.database = "fail";
    result.services.database_error = e.message;
  }

  // 2. Mercado Pago - verificar se token existe
  try {
    result.services.mercadopago = process.env.MP_ACCESS_TOKEN ? "configured" : "missing";
  } catch {
    result.services.mercadopago = "fail";
  }

  // 3. Email (Resend)
  try {
    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      await resend.domains.list();
      result.services.email = "ok";
    } else {
      result.services.email = "missing";
    }
  } catch (e) {
    result.services.email = "fail";
    result.services.email_error = e.message;
  }

  // 4. Environment variables check
  result.env = {
    SUPABASE_URL: !!process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    MP_ACCESS_TOKEN: !!process.env.MP_ACCESS_TOKEN,
    BASE_URL: !!process.env.BASE_URL,
    ADMIN_PASSWORD: !!process.env.ADMIN_PASSWORD,
    RESEND_API_KEY: !!process.env.RESEND_API_KEY,
    EMAIL_FROM: !!process.env.EMAIL_FROM
  };

  const allOk = Object.values(result.services).every(v => v === "ok" || v === "configured");
  res.status(allOk ? 200 : 503).json(result);
}
