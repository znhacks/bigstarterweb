import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

const supabase = createClient(url, key);

async function testLogin() {
  console.log("Testing signInWithPassword on egcxjuudphnbjwqhhbra...");
  
  // Test email login
  const { data, error } = await supabase.auth.signInWithPassword({
    email: "jordy@bigstarter.com",
    password: "wrongpassword"
  });

  console.log("Response error:", error);
  console.log("Response data:", data);
}

testLogin();
