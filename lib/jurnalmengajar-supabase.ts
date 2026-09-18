import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const JURNALMENGAJAR_URL =
  process.env.NEXT_PUBLIC_JURNALMENGAJAR_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "";

const JURNALMENGAJAR_ANON_KEY =
  process.env.NEXT_PUBLIC_JURNALMENGAJAR_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";

export const jurnalMengajarSupabase = createClient(
  JURNALMENGAJAR_URL,
  JURNALMENGAJAR_ANON_KEY
);

const JURNALMENGAJAR_SERVICE_ROLE_KEY =
  process.env.JURNALMENGAJAR_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

let _adminClient: SupabaseClient | null = null;

export const jurnalMengajarSupabaseAdmin = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    if (!JURNALMENGAJAR_SERVICE_ROLE_KEY || JURNALMENGAJAR_SERVICE_ROLE_KEY.includes("YOUR_")) {
      throw new Error(
        "JURNALMENGAJAR_SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SERVICE_ROLE_KEY is required for admin operations."
      );
    }
    _adminClient ??= createClient(JURNALMENGAJAR_URL, JURNALMENGAJAR_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    return Reflect.get(_adminClient as object, prop);
  }
});
