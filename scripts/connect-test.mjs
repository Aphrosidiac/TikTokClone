import pg from "pg";

const PROJECT_REF = "ebpeyvngdzowkzfpssnt";
const DB_PASSWORD = process.argv[2] || "Charizard1";

// Try explicit config objects instead of connection strings
const configs = [
  {
    label: "Direct connection",
    host: `db.${PROJECT_REF}.supabase.co`,
    port: 5432,
    database: "postgres",
    user: "postgres",
    password: DB_PASSWORD,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 8000,
  },
  {
    label: "Direct connection (port 6543)",
    host: `db.${PROJECT_REF}.supabase.co`,
    port: 6543,
    database: "postgres",
    user: "postgres",
    password: DB_PASSWORD,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 8000,
  },
  {
    label: "Pooler (ap-southeast-1, session)",
    host: `aws-0-ap-southeast-1.pooler.supabase.com`,
    port: 5432,
    database: "postgres",
    user: `postgres.${PROJECT_REF}`,
    password: DB_PASSWORD,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 8000,
  },
  {
    label: "Pooler (ap-southeast-1, transaction)",
    host: `aws-0-ap-southeast-1.pooler.supabase.com`,
    port: 6543,
    database: "postgres",
    user: `postgres.${PROJECT_REF}`,
    password: DB_PASSWORD,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 8000,
  },
];

// Also try to discover the region from the Supabase REST API
async function discoverRegion() {
  try {
    const res = await fetch(`https://${PROJECT_REF}.supabase.co/rest/v1/`, {
      headers: {
        apikey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicGV5dm5nZHpvd2t6ZnBzc250Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0MDg5OTcsImV4cCI6MjA4NTk4NDk5N30.XnP4zK2KAAQE95VneTdRjKkIqa1tx-scSWnwANCJZDk",
      },
    });
    const headers = Object.fromEntries(res.headers.entries());
    console.log("API response headers (looking for region hints):");
    for (const [k, v] of Object.entries(headers)) {
      if (k.includes("region") || k.includes("server") || k.includes("cf") || k.includes("fly")) {
        console.log(`  ${k}: ${v}`);
      }
    }
    // Check cf-ray for region
    if (headers["cf-ray"]) console.log(`  cf-ray: ${headers["cf-ray"]}`);
    if (headers["server"]) console.log(`  server: ${headers["server"]}`);
  } catch (e) {
    console.log("Could not discover region:", e.message);
  }
}

async function main() {
  console.log(`Testing connections with password: ${DB_PASSWORD}\n`);
  
  await discoverRegion();
  console.log();

  for (const config of configs) {
    const { label, ...pgConfig } = config;
    console.log(`Trying: ${label} (${pgConfig.host}:${pgConfig.port})...`);
    const client = new pg.Client(pgConfig);
    try {
      await client.connect();
      console.log(`  ✅ SUCCESS! Connected.\n`);
      
      // Quick test query
      const res = await client.query("SELECT current_database(), current_user, version()");
      console.log(`  DB: ${res.rows[0].current_database}`);
      console.log(`  User: ${res.rows[0].current_user}`);
      
      await client.end();
      return label;
    } catch (err) {
      console.log(`  ❌ ${err.message}`);
      try { await client.end(); } catch {}
    }
  }
  
  console.log("\n❌ All connections failed.");
  return null;
}

main();
