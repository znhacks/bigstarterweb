import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

const supabase = createClient(url, key);

async function testPlans() {
  console.log("Fetching plans from public.plans in egcxjuudphnbjwqhhbra...");
  const { data: plans, error } = await supabase
    .from("plans")
    .select("*")
    .eq("is_active", true);

  if (error) {
    console.error("âŒ Error fetching plans:", error.message);
  } else {
    console.log(`ðŸŽ‰ SUCCESS! Fetched ${plans?.length} active plans:`);
    plans?.forEach((p) => {
      console.log(`- [${p.id}] ${p.name?.id || p.name?.en} (sort: ${p.sort_order})`);
    });
  }
}

testPlans();
