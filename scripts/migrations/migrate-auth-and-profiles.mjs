import { createClient } from "@supabase/supabase-js";

// Kredensial WAJIB dari environment variable. Jangan hardcode service role key.
const sourceUrl = process.env.SOURCE_SUPABASE_URL;
const sourceKey = process.env.SOURCE_SUPABASE_SERVICE_ROLE_KEY;
if (!sourceUrl || !sourceKey) {
  throw new Error("Set SOURCE_SUPABASE_URL dan SOURCE_SUPABASE_SERVICE_ROLE_KEY di environment.");
}

const destUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const destKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
if (!destUrl || !destKey) {
  throw new Error("Set NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di environment.");
}

const sourceSupabase = createClient(sourceUrl, sourceKey);
const destSupabase = createClient(destUrl, destKey);

async function runProfilesAndMemberships() {
  console.log("=== MIGRATING PROFILES AND MEMBERSHIPS ===");

  // 1. Fetch profiles
  const { data: profiles } = await sourceSupabase.from("profiles").select("*");
  if (profiles && profiles.length > 0) {
    console.log(`ðŸ“¦ Fetched ${profiles.length} profiles from source.`);
    for (const p of profiles) {
      const { error } = await destSupabase.from("profiles").upsert(p, { onConflict: "id" });
      if (error) console.error(`âŒ Profile ${p.id} error:`, error.message);
      else console.log(`âœ… Profile ${p.full_name || p.id} migrated!`);
    }
  }

  // 2. Fetch memberships
  const { data: memberships } = await sourceSupabase.from("memberships").select("*");
  if (memberships && memberships.length > 0) {
    console.log(`ðŸ“¦ Fetched ${memberships.length} memberships from source.`);
    for (const m of memberships) {
      const { error } = await destSupabase.from("memberships").upsert(m, { onConflict: "id" });
      if (error) console.error(`âŒ Membership ${m.id} error:`, error.message);
      else console.log(`âœ… Membership ${m.id} migrated!`);
    }
  }
}

runProfilesAndMemberships();
