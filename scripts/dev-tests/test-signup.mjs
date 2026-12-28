import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

const supabase = createClient(url, key);

async function testSignUp() {
  console.log("Testing signUp on egcxjuudphnbjwqhhbra...");
  const testEmail = `testuser_${Date.now()}@example.com`;
  const { data, error } = await supabase.auth.signUp({
    email: testEmail,
    password: "TestPassword123!"
  });

  console.log("SignUp error:", error);
  console.log("SignUp data:", data);

  if (data?.user) {
    console.log("Testing signInWithPassword with newly created user...");
    const loginRes = await supabase.auth.signInWithPassword({
      email: testEmail,
      password: "TestPassword123!"
    });
    console.log("Newly created user login error:", loginRes.error);
    console.log("Newly created user login data:", loginRes.data);
  }
}

testSignUp();
