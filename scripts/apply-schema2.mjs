import fs from "fs";
import path from "path";

const PROJECT_REF = "ebpeyvngdzowkzfpssnt";
const SUPABASE_URL = `https://${PROJECT_REF}.supabase.co`;
const SUPABASE_SERVICE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicGV5dm5nZHpvd2t6ZnBzc250Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDQwODk5NywiZXhwIjoyMDg1OTg0OTk3fQ.GtPWhbIeGa2OY-Zo4YI6SduuTNH2y3p3pX9yz0GmyDM";

// Use the Supabase pg-meta API which is available at /pg/
// The correct endpoint format for Supabase hosted projects
async function tryEndpoints() {
  const schemaSQL = fs.readFileSync(
    path.join("src", "lib", "supabase", "schema.sql"),
    "utf-8"
  );

  const endpoints = [
    { url: `${SUPABASE_URL}/pg/query`, method: "POST", body: { query: schemaSQL } },
    { url: `${SUPABASE_URL}/pg`, method: "POST", body: { query: schemaSQL } },
    { url: `${SUPABASE_URL}/rest/v1/rpc/exec_sql`, method: "POST", body: { query: schemaSQL } },
    { url: `https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, method: "POST", body: { query: schemaSQL } },
  ];

  for (const ep of endpoints) {
    console.log(`Trying: ${ep.url}`);
    try {
      const res = await fetch(ep.url, {
        method: ep.method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
          apikey: SUPABASE_SERVICE_KEY,
        },
        body: JSON.stringify(ep.body),
      });
      const text = await res.text();
      console.log(`  Status: ${res.status}`);
      console.log(`  Response: ${text.substring(0, 200)}`);
      if (res.ok) {
        console.log("  ✅ SUCCESS!");
        return true;
      }
    } catch (e) {
      console.log(`  Error: ${e.message}`);
    }
    console.log();
  }
  return false;
}

tryEndpoints().then((ok) => {
  if (!ok) {
    console.log("\n❌ None of the SQL endpoints worked.");
    console.log("The schema must be applied manually via the Supabase SQL Editor.");
  }
});
