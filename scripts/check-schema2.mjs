import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://ebpeyvngdzowkzfpssnt.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicGV5dm5nZHpvd2t6ZnBzc250Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0MDg5OTcsImV4cCI6MjA4NTk4NDk5N30.XnP4zK2KAAQE95VneTdRjKkIqa1tx-scSWnwANCJZDk";

// Try direct REST call to check if PostgREST sees the tables
async function check() {
  // Try to reload schema cache by hitting the endpoint with Accept-Profile
  const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles?select=*&limit=1`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
  });
  console.log("profiles status:", res.status);
  const body = await res.text();
  console.log("profiles response:", body.substring(0, 200));

  // Also try signup to see if the trigger works
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data, error } = await supabase.auth.signUp({
    email: "testuser1tiktok@gmail.com",
    password: "testpass123",
    options: {
      data: {
        username: "testuser1",
        display_name: "Test User 1",
      },
    },
  });
  console.log("\nSignup result:");
  if (error) console.log("  Error:", error.message);
  if (data?.user) console.log("  User ID:", data.user.id);
}

check();
