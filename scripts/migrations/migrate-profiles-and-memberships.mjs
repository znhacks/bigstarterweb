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

const userIdMap = {
  "3756802a-7e66-41e2-9442-4d664c95cc28": "1813ca0d-b1d2-4ffa-857f-41f023f5e9f1", // jxsnigger@gmail.com
  "ff8b3ac4-b698-4249-8cd4-a13463038f58": "6a03aa40-b875-4209-81cb-84f8028c9fdc"  // hydrogz7@gmail.com
};

async function runProfilesAndMemberships() {
  console.log("=== MIGRATING PROFILES AND MEMBERSHIPS ===");

  // 1. Migrate Profiles
  const { data: profiles } = await sourceSupabase.from("profiles").select("*");
  if (profiles && profiles.length > 0) {
    console.log(`📦 Fetched ${profiles.length} profiles from source.`);
    for (const p of profiles) {
      const mappedId = userIdMap[p.id] || p.id;
      const payload = { ...p, id: mappedId };
      const { error } = await destSupabase.from("profiles").upsert(payload, { onConflict: "id" });
      if (error) console.error(`❌ Profile ${p.id} (${p.full_name}) error:`, error.message);
      else console.log(`✅ Profile ${p.full_name || mappedId} migrated successfully!`);
    }
  }

  // 2. Migrate Memberships
  const { data: memberships } = await sourceSupabase.from("memberships").select("*");
  if (memberships && memberships.length > 0) {
    console.log(`📦 Fetched ${memberships.length} memberships from source.`);
    for (const m of memberships) {
      const mappedUserId = userIdMap[m.user_id] || m.user_id;
      const payload = { ...m, user_id: mappedUserId };
      const { error } = await destSupabase.from("memberships").upsert(payload, { onConflict: "id" });
      if (error) console.error(`❌ Membership ${m.id} error:`, error.message);
      else console.log(`✅ Membership ${m.id} (user: ${mappedUserId}, tenant: ${m.tenant_id}) migrated!`);
    }
  }
}

runProfilesAndMemberships();
