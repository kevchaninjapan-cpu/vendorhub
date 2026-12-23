// src/lib/supabase/route.ts
// Backwards-compatible name for Route Handlers. Same client as
// createClient() in "@/lib/supabase/server".
import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function createRouteHandlerClient(..._args: unknown[]) {
  return await createClient();
}