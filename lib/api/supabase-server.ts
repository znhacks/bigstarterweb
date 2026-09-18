import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let _client: SupabaseClient | null = null;

function buildClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL in environment variables");
  }

  if (!serviceKey || serviceKey.includes("YOUR_")) {
    throw new Error(
      "Missing or invalid SUPABASE_SERVICE_ROLE_KEY in environment variables. Admin operations cannot proceed without service role key."
    );
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

export const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    _client ??= buildClient();
    return Reflect.get(_client as object, prop);
  }
});
