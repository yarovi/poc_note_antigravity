import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/**
 * Inicializa de forma transparente el cliente administrativo de Supabase
 * exclusivamente en el servidor mediante variables de entorno sin prefijo público.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (client) return client;

  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const schema = process.env.SUPABASE_SCHEMA?.trim() || "notes_manager";

  if (!url || !serviceRoleKey) {
    throw new Error(
      "No se encontraron credenciales de Supabase. Configure SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en el servidor."
    );
  }

  client = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    db: {
      schema,
    },
  });

  return client;
}