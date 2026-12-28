import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

const supabase = createClient(url, key);

async function testStorageUpload() {
  console.log("Testing upload to avatars bucket on egcxjuudphnbjwqhhbra...");
  const dummyBuffer = Buffer.from("test image buffer");
  const testPath = `test/test_${Date.now()}.txt`;

  const { data, error } = await supabase.storage
    .from("avatars")
    .upload(testPath, dummyBuffer, { contentType: "text/plain", upsert: true });

  if (error) {
    console.error("âŒ Storage upload failed:", error.message);
  } else {
    console.log("ðŸŽ‰ STORAGE UPLOAD SUCCESSFUL!", data.path);
    const { data: pubData } = supabase.storage.from("avatars").getPublicUrl(testPath);
    console.log("Public URL:", pubData.publicUrl);

    // Clean up
    await supabase.storage.from("avatars").remove([testPath]);
    console.log("Cleaned up test file.");
  }
}

testStorageUpload();
