import fs from "fs";
import path from "path";

const PROJECT_REF = "ebpeyvngdzowkzfpssnt";
const SUPABASE_SERVICE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicGV5dm5nZHpvd2t6ZnBzc250Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDQwODk5NywiZXhwIjoyMDg1OTg0OTk3fQ.GtPWhbIeGa2OY-Zo4YI6SduuTNH2y3p3pX9yz0GmyDM";

// The Supabase pg-meta SQL endpoint
const SQL_URL = `https://${PROJECT_REF}.supabase.co/pg/query`;

async function runSQL(sql) {
  const res = await fetch(SQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      "x-connection-encrypted": "true",
    },
    body: JSON.stringify({ query: sql }),
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`SQL failed (${res.status}): ${text}`);
  }
  return JSON.parse(text);
}

async function main() {
  console.log("📦 Applying database schema...\n");

  const schemaPath = path.join("src", "lib", "supabase", "schema.sql");
  const schemaSQL = fs.readFileSync(schemaPath, "utf-8");

  // Split schema into individual statements
  // Handle $$ delimited function bodies
  const statements = [];
  let current = "";
  let inDollarQuote = false;

  for (const line of schemaSQL.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("--") || trimmed === "") {
      current += line + "\n";
      continue;
    }

    if (trimmed.includes("$$")) {
      const count = (trimmed.match(/\$\$/g) || []).length;
      if (count === 1) {
        inDollarQuote = !inDollarQuote;
      }
      // If count is 2, we opened and closed in same line
    }

    current += line + "\n";

    if (!inDollarQuote && trimmed.endsWith(";")) {
      const stmt = current.trim();
      if (stmt && !stmt.startsWith("--")) {
        statements.push(stmt);
      }
      current = "";
    }
  }

  if (current.trim()) {
    statements.push(current.trim());
  }

  console.log(`  Found ${statements.length} SQL statements.\n`);

  // Execute each statement
  let success = 0;
  let failed = 0;
  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i];
    const preview = stmt.substring(0, 80).replace(/\n/g, " ");
    try {
      await runSQL(stmt);
      console.log(`  ✅ [${i + 1}/${statements.length}] ${preview}...`);
      success++;
    } catch (err) {
      // Some errors are OK (e.g., "already exists")
      const msg = err.message;
      if (msg.includes("already exists") || msg.includes("duplicate")) {
        console.log(`  ⚠️  [${i + 1}/${statements.length}] Already exists: ${preview}...`);
        success++;
      } else {
        console.log(`  ❌ [${i + 1}/${statements.length}] ${preview}...`);
        console.log(`      Error: ${msg.substring(0, 150)}`);
        failed++;
      }
    }
  }

  console.log(`\n  Done: ${success} succeeded, ${failed} failed.\n`);

  // Verify tables
  console.log("  Verifying tables...");
  try {
    const result = await runSQL(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
    );
    console.log("  Tables:", JSON.stringify(result));
  } catch (e) {
    console.log("  Could not verify:", e.message.substring(0, 100));
  }
}

main().catch((err) => {
  console.error("Fatal:", err.message);
  process.exit(1);
});
