import pg from "pg";
import fs from "fs";
import path from "path";

// Try multiple connection string formats
const DB_PASSWORD = process.argv[2];
const PROJECT_REF = "ebpeyvngdzowkzfpssnt";

const ENCODED_PW = encodeURIComponent(DB_PASSWORD);

const REGIONS = [
  "ap-southeast-1", "us-east-1", "us-west-1", "eu-west-1", "eu-central-1",
  "ap-northeast-1", "ap-south-1", "sa-east-1", "us-east-2", "eu-west-2",
];

const CONNECTION_STRINGS = [
  // Direct connection (port 5432)
  { url: `postgresql://postgres:${ENCODED_PW}@db.${PROJECT_REF}.supabase.co:5432/postgres`, label: "Direct (port 5432)" },
  // Direct connection (port 6543)
  { url: `postgresql://postgres:${ENCODED_PW}@db.${PROJECT_REF}.supabase.co:6543/postgres`, label: "Direct (port 6543)" },
  // Pooler connections for all regions
  ...REGIONS.flatMap(region => [
    { url: `postgresql://postgres.${PROJECT_REF}:${ENCODED_PW}@aws-0-${region}.pooler.supabase.com:5432/postgres`, label: `Pooler ${region} :5432` },
    { url: `postgresql://postgres.${PROJECT_REF}:${ENCODED_PW}@aws-0-${region}.pooler.supabase.com:6543/postgres`, label: `Pooler ${region} :6543` },
  ]),
];

async function tryConnect(connStr, label) {
  const client = new pg.Client({ connectionString: connStr, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 10000 });
  try {
    await client.connect();
    return client;
  } catch (err) {
    console.log(`  ❌ ${label}: ${err.message}`);
    return null;
  }
}

async function main() {
  if (!DB_PASSWORD) {
    console.log("Usage: node apply-schema-pg.mjs <database_password>");
    process.exit(1);
  }

  console.log("📦 Trying to connect to database...\n");

  let client = null;
  for (const { url, label } of CONNECTION_STRINGS) {
    client = await tryConnect(url, label);
    if (client) {
      console.log(`  ✅ Connected via: ${label}\n`);
      break;
    }
  }

  if (!client) {
    console.error("❌ Could not connect with any connection string.");
    process.exit(1);
  }

  try {
    const schemaSQL = fs.readFileSync(
      path.join("src", "lib", "supabase", "schema.sql"),
      "utf-8"
    );

    console.log("📦 Applying schema...");
    await client.query(schemaSQL);
    console.log("  ✅ Schema applied!\n");

    const res = await client.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
    );
    console.log("📋 Tables created:");
    for (const row of res.rows) {
      console.log(`  ✅ ${row.table_name}`);
    }

    const buckets = await client.query("SELECT id, name, public FROM storage.buckets");
    console.log("\n📦 Storage buckets:");
    for (const row of buckets.rows) {
      console.log(`  ✅ ${row.name} (public: ${row.public})`);
    }
  } catch (err) {
    console.error("❌ Error:", err.message);
    process.exit(1);
  } finally {
    await client.end();
  }

  console.log("\n🎉 Schema setup complete!");
}

main();
