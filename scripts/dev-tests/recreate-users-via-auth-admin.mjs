import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;

// We can set user passwords using Admin API or updateUserById
// Let's use service key or update user via auth.admin API if available or reset password.
