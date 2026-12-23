// src/lib/supabase/admin.ts
// The one server-only Supabase client with the service-role key.
// It bypasses row-level security, so every query must filter itself
// (for example, live listings only). NEVER import this into "use client" code.
import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";

const AUTH = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };

// Typed client, for code that wants table types checked.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error("Missing env vars: NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  }
  return createClient<Database>(url, serviceRoleKey, { auth: AUTH });
}

// Shared client used across the app.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: AUTH }
);