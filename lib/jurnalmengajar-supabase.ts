import { createClient } from "@supabase/supabase-js";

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

export const jurnalMengajarSupabaseAdmin = JURNALMENGAJAR_SERVICE_ROLE_KEY
  ? createClient(JURNALMENGAJAR_URL, JURNALMENGAJAR_SERVICE_ROLE_KEY)
  : jurnalMengajarSupabase;
