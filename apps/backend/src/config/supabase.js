import { createClient } from "@supabase/supabase-js";

import env from "./env.js";

let client;

export function getSupabaseClient() {
  if (env.demoMode) {
    return null;
  }

  if (!client) {
    client = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return client;
}
