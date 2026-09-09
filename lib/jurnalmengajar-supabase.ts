import { createClient } from "@supabase/supabase-js";

const JURNALMENGAJAR_URL =
  process.env.NEXT_PUBLIC_JURNALMENGAJAR_SUPABASE_URL ||
  "https://egcxjuudphnbjwqhhbra.supabase.co";

const JURNALMENGAJAR_ANON_KEY =
  process.env.NEXT_PUBLIC_JURNALMENGAJAR_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVnY3hqdXVkcGhuYmp3cWhoYnJhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyNTIzNDAsImV4cCI6MjA5NjgyODM0MH0.cmSDtVTxAcouchEt38uNZXyKvR860fzsa9TKxVhfVtw";

export const jurnalMengajarSupabase = createClient(
  JURNALMENGAJAR_URL,
  JURNALMENGAJAR_ANON_KEY
);

const JURNALMENGAJAR_SERVICE_ROLE_KEY =
  process.env.JURNALMENGAJAR_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export const jurnalMengajarSupabaseAdmin = JURNALMENGAJAR_SERVICE_ROLE_KEY
  ? createClient(JURNALMENGAJAR_URL, JURNALMENGAJAR_SERVICE_ROLE_KEY)
  : jurnalMengajarSupabase;
