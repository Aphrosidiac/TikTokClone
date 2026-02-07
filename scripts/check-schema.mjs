import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://ebpeyvngdzowkzfpssnt.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicGV5dm5nZHpvd2t6ZnBzc250Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0MDg5OTcsImV4cCI6MjA4NTk4NDk5N30.XnP4zK2KAAQE95VneTdRjKkIqa1tx-scSWnwANCJZDk";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function check() {
  console.log("Checking if tables exist...");
  
  const tables = ["profiles", "videos", "likes", "comments", "bookmarks", "follows"];
  for (const table of tables) {
    const { data, error } = await supabase.from(table).select("*").limit(1);
    if (error) {
      console.log(`  ❌ ${table}: ${error.message}`);
    } else {
      console.log(`  ✅ ${table}: exists (${data.length} rows)`);
    }
  }

  // Check storage buckets
  const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
  if (bucketsError) {
    console.log(`\n  ❌ Storage buckets: ${bucketsError.message}`);
  } else {
    console.log(`\n  Storage buckets: ${buckets.map(b => b.name).join(", ") || "none"}`);
  }
}

check();
