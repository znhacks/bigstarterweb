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

async function startMigration() {
  console.log("=========================================");
  console.log("STARTING DATA MIGRATION: JMPANEL -> JURNALMENGAJAR");
  console.log("=========================================\n");

  const tableConfigs = [
    { name: "roles", conflict: "id" },
    { name: "permissions", conflict: "id" },
    { name: "role_permissions", conflict: "role_id, permission_id" },
    { name: "tenants", conflict: "id" },
    { name: "profiles", conflict: "id" },
    { name: "memberships", conflict: "id" },
    { name: "tenant_schools", conflict: "id" },
    { name: "subscriptions", conflict: "id" }
  ];

  for (const cfg of tableConfigs) {
    const table = cfg.name;
    console.log(`\n---> Migrating table: [${table}]`);
    
    // 1. Fetch data from source
    const { data: rows, error: fetchErr } = await sourceSupabase.from(table).select("*");
    if (fetchErr) {
      console.error(`❌ [${table}] Fetch error from source:`, fetchErr.message);
      continue;
    }

    if (!rows || rows.length === 0) {
      console.log(`ℹ️ [${table}] No rows found in source database.`);
      continue;
    }

    console.log(`📦 [${table}] Fetched ${rows.length} rows from source.`);

    // 2. Upsert data into destination
    const { data: inserted, error: insertErr } = await destSupabase.from(table).upsert(rows, { onConflict: cfg.conflict });
    if (insertErr) {
      console.error(`❌ [${table}] Insert error in destination:`, insertErr.message);
      let successCount = 0;
      for (const row of rows) {
        const { error: singleErr } = await destSupabase.from(table).upsert(row, { onConflict: cfg.conflict });
        if (!singleErr) successCount++;
      }
      console.log(`⚠️ [${table}] Fallback single insert completed: ${successCount}/${rows.length} rows inserted.`);
    } else {
      console.log(`✅ [${table}] Successfully migrated ${rows.length} rows to destination!`);
    }
  }

  console.log("\n=========================================");
  console.log("MIGRATION FINISHED!");
  console.log("=========================================");
}

startMigration();
