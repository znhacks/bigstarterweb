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

async function inspectSchema() {
  console.log("=== INSPECTING JURNALMENGAJAR TABLES ===");
  const testTables = [
    "profiles", "users", "tenants", "organizations", "memberships",
    "roles", "permissions", "subscriptions", "schools", "school_code",
    "jurnal", "jurnals", "absensi", "guru", "siswa"
  ];

  for (const t of testTables) {
    const { data, error } = await destSupabase.from(t).select("*").limit(1);
    if (error) {
      console.log(`❌ Table [${t}]: ${error.message}`);
    } else {
      console.log(`✅ Table [${t}]: EXISTS (${data?.length} sample row)`);
    }
  }

  console.log("\n=== INSPECTING JMPANEL DATA TO MIGRATE ===");
  const sourceTables = ["tenants", "profiles", "memberships", "roles", "permissions", "role_permissions", "tenant_schools", "subscriptions", "inquiries"];
  for (const t of sourceTables) {
    const { data, error, count } = await sourceSupabase.from(t).select("*", { count: "exact" });
    if (error) {
      console.log(`❌ Source [${t}]: ${error.message}`);
    } else {
      console.log(`📦 Source [${t}]: ${data?.length} rows`);
      if (data && data.length > 0) {
        console.log(`   Sample row keys:`, Object.keys(data[0]));
      }
    }
  }
}

inspectSchema();
