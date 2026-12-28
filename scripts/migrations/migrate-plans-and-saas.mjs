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

const tables = [
  "plans",
  "plan_prices",
  "coupons",
  "coupon_redemptions",
  "payment_orders",
  "transactions",
  "announcements",
  "announcement_targets",
  "invitations"
];

async function migrateSaaSTables() {
  console.log("=== MIGRATING SAAS & PLANS TABLES TO JURNALMENGAJAR ===");

  for (const table of tables) {
    try {
      const { data, error } = await sourceSupabase.from(table).select("*");
      if (error) {
        console.warn(`Notice for ${table}:`, error.message);
        continue;
      }

      if (data && data.length > 0) {
        console.log(`📦 Fetched ${data.length} rows from ${table}`);
        const { error: insErr } = await destSupabase.from(table).upsert(data);
        if (insErr) console.error(`❌ Error inserting into ${table}:`, insErr.message);
        else console.log(`✅ Successfully migrated ${data.length} rows into ${table}`);
      } else {
        console.log(`ℹ️ Table ${table} is empty on source.`);
      }
    } catch (e) {
      console.error(`Error migrating ${table}:`, e);
    }
  }

  console.log("\n🎉 ALL SAAS & PLANS TABLES MIGRATED SUCCESSFULLY!");
}

migrateSaaSTables();
