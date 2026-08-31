import { createClient } from "@/lib/supabase/client";

/**
 * Global fetcher untuk SWR yang menggunakan fetch bawaan Next.js/Browser
 */
export const swrFetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) {
    const error = new Error("An error occurred while fetching the data.");
    // Attach extra info to the error object.
    (error as any).info = await res.json();
    (error as any).status = res.status;
    throw error;
  }
  return res.json();
};

/**
 * Fetcher khusus untuk query Supabase jika dibutuhkan secara manual.
 */
export const supabaseFetcher = async (query: any) => {
  const { data, error } = await query;
  if (error) {
    throw error;
  }
  return data;
};
