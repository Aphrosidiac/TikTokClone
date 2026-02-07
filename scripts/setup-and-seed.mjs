import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

const SUPABASE_URL = "https://ebpeyvngdzowkzfpssnt.supabase.co";
const SUPABASE_SERVICE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicGV5dm5nZHpvd2t6ZnBzc250Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDQwODk5NywiZXhwIjoyMDg1OTg0OTk3fQ.GtPWhbIeGa2OY-Zo4YI6SduuTNH2y3p3pX9yz0GmyDM";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicGV5dm5nZHpvd2t6ZnBzc250Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0MDg5OTcsImV4cCI6MjA4NTk4NDk5N30.XnP4zK2KAAQE95VneTdRjKkIqa1tx-scSWnwANCJZDk";

// Admin client with service role key (bypasses RLS)
const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const VIDEO_DIR = "c:\\dev\\KiteLMS\\StockPlaceholder\\Videos";

const USERS = [
  {
    email: "alexrivers@gmail.com",
    password: "password123",
    username: "alexrivers",
    display_name: "Alex Rivers",
    bio: "Adventure seeker 🌍 | Content creator | Living life one video at a time",
  },
  {
    email: "mayachen88@gmail.com",
    password: "password123",
    username: "mayachen",
    display_name: "Maya Chen",
    bio: "✨ Lifestyle & Travel | NYC based | DM for collabs",
  },
  {
    email: "jordanbeatsmusic@gmail.com",
    password: "password123",
    username: "jordanbeats",
    display_name: "Jordan Beats",
    bio: "🎵 Music producer | Making beats daily | New track every week",
  },
  {
    email: "sarahwildlife@gmail.com",
    password: "password123",
    username: "sarahwild",
    display_name: "Sarah Wild",
    bio: "Nature lover 🌿 | Photography | Outdoor adventures",
  },
];

const CAPTIONS = [
  "POV: You found the perfect spot 🌅 #nature #vibes #fyp",
  "This view is unreal 😍 #travel #adventure #explore",
  "When the moment hits just right ✨ #mood #aesthetic #trending",
  "Can't believe this is real life 🤯 #beautiful #amazing #viral",
  "Living for moments like these 🙌 #lifestyle #blessed #foryou",
  "Nature really said 'hold my beer' 🍃 #outdoors #scenery #wow",
  "This is what happiness looks like 💫 #happy #goodvibes #life",
  "Take me back to this moment 🔄 #throwback #memories #love",
];

const MUSIC_NAMES = [
  "Original Sound - alexrivers",
  "Chill Vibes - LoFi Beats",
  "Summer Days - Tropical Mix",
  "Golden Hour - Sunset Sounds",
  "Feel Good Inc. - Remix",
  "Dreaming - Ambient Waves",
  "Adventure Time - Epic Score",
  "Peaceful Moments - Piano",
];

// ─── Step 1: Apply schema via SQL ───────────────────────────────────────────

async function applySchema() {
  console.log("📦 Applying database schema...\n");

  const statements = [
    // Enable UUID extension
    `create extension if not exists "uuid-ossp"`,

    // Profiles table
    `create table if not exists public.profiles (
      id uuid references auth.users on delete cascade primary key,
      username text unique not null,
      display_name text not null default '',
      avatar_url text,
      bio text default '',
      followers_count int default 0,
      following_count int default 0,
      likes_count int default 0,
      created_at timestamptz default now()
    )`,

    // Videos table
    `create table if not exists public.videos (
      id uuid default uuid_generate_v4() primary key,
      user_id uuid references public.profiles(id) on delete cascade not null,
      video_url text not null,
      thumbnail_url text,
      caption text default '',
      music_name text,
      likes_count int default 0,
      comments_count int default 0,
      shares_count int default 0,
      bookmarks_count int default 0,
      views_count int default 0,
      created_at timestamptz default now()
    )`,

    // Likes table
    `create table if not exists public.likes (
      id uuid default uuid_generate_v4() primary key,
      user_id uuid references public.profiles(id) on delete cascade not null,
      video_id uuid references public.videos(id) on delete cascade not null,
      created_at timestamptz default now(),
      unique(user_id, video_id)
    )`,

    // Comments table
    `create table if not exists public.comments (
      id uuid default uuid_generate_v4() primary key,
      video_id uuid references public.videos(id) on delete cascade not null,
      user_id uuid references public.profiles(id) on delete cascade not null,
      content text not null,
      likes_count int default 0,
      created_at timestamptz default now()
    )`,

    // Comment likes table
    `create table if not exists public.comment_likes (
      id uuid default uuid_generate_v4() primary key,
      user_id uuid references public.profiles(id) on delete cascade not null,
      comment_id uuid references public.comments(id) on delete cascade not null,
      created_at timestamptz default now(),
      unique(user_id, comment_id)
    )`,

    // Bookmarks table
    `create table if not exists public.bookmarks (
      id uuid default uuid_generate_v4() primary key,
      user_id uuid references public.profiles(id) on delete cascade not null,
      video_id uuid references public.videos(id) on delete cascade not null,
      created_at timestamptz default now(),
      unique(user_id, video_id)
    )`,

    // Follows table
    `create table if not exists public.follows (
      id uuid default uuid_generate_v4() primary key,
      follower_id uuid references public.profiles(id) on delete cascade not null,
      following_id uuid references public.profiles(id) on delete cascade not null,
      created_at timestamptz default now(),
      unique(follower_id, following_id)
    )`,
  ];

  for (const sql of statements) {
    const tableName = sql.match(/public\.(\w+)/)?.[1] || "extension";
    const { error } = await admin.rpc("exec_sql", { query: sql }).maybeSingle();
    // rpc might not exist, try raw SQL via postgrest
    if (error) {
      // Use the SQL endpoint directly
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_SERVICE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query: sql }),
      });
      if (!res.ok) {
        // Fallback: use the pg_net or just note it
        console.log(`  ⚠️  ${tableName}: RPC not available, will try direct approach`);
      } else {
        console.log(`  ✅ ${tableName}`);
      }
    } else {
      console.log(`  ✅ ${tableName}`);
    }
  }
}

// ─── Step 2: Apply schema via Supabase Management API SQL endpoint ──────────

async function applySchemaViaSQL() {
  console.log("📦 Applying database schema via SQL endpoint...\n");

  const schemaSQL = fs.readFileSync(
    path.join("src", "lib", "supabase", "schema.sql"),
    "utf-8"
  );

  // Split into individual statements, handling the function bodies
  // We'll send the whole thing at once via the SQL API
  const res = await fetch(`${SUPABASE_URL}/pg`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: schemaSQL }),
  });

  if (!res.ok) {
    // Try the /sql endpoint used by Supabase Studio
    const res2 = await fetch(`${SUPABASE_URL}/rest/v1/rpc/`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({}),
    });
    console.log("  Fallback status:", res2.status);
  }
}

// ─── Main: Create tables directly using admin client ────────────────────────

async function createTablesDirectly() {
  console.log("📦 Creating tables using admin client...\n");

  // Check if profiles table exists
  const { error: checkErr } = await admin.from("profiles").select("id").limit(1);

  if (checkErr && checkErr.message.includes("Could not find")) {
    console.log("  Tables don't exist yet. You need to run the schema SQL.");
    console.log("  Attempting to create via Supabase SQL API...\n");

    // Use the Supabase project SQL execution endpoint
    const schemaSQL = fs.readFileSync(
      path.join("src", "lib", "supabase", "schema.sql"),
      "utf-8"
    );

    // Try multiple SQL API endpoints
    const endpoints = [
      "/pg/query",
      "/rest/v1/rpc/exec_sql",
    ];

    let applied = false;
    for (const endpoint of endpoints) {
      try {
        const res = await fetch(`${SUPABASE_URL}${endpoint}`, {
          method: "POST",
          headers: {
            apikey: SUPABASE_SERVICE_KEY,
            Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ query: schemaSQL }),
        });
        if (res.ok) {
          console.log(`  ✅ Schema applied via ${endpoint}`);
          applied = true;
          break;
        } else {
          const body = await res.text();
          console.log(`  ❌ ${endpoint}: ${res.status} - ${body.substring(0, 100)}`);
        }
      } catch (e) {
        console.log(`  ❌ ${endpoint}: ${e.message}`);
      }
    }

    if (!applied) {
      console.log("\n  ⚠️  Could not apply schema via API.");
      console.log("  Please run the SQL manually in the Supabase SQL Editor.");
      console.log("  Dashboard: https://supabase.com/dashboard/project/ebpeyvngdzowkzfpssnt/sql/new");
      console.log("  File: src/lib/supabase/schema.sql\n");
      process.exit(1);
    }

    // Wait for PostgREST to pick up the new schema
    console.log("  Waiting for schema cache to refresh...");
    await new Promise((r) => setTimeout(r, 5000));
  } else {
    console.log("  ✅ Tables already exist.\n");
  }
}

// ─── Create users using admin auth ──────────────────────────────────────────

async function createUsers() {
  console.log("👤 Creating users...\n");
  const createdUsers = [];

  for (const user of USERS) {
    console.log(`  Creating: ${user.username} (${user.email})`);

    // Use admin API to create user (bypasses email verification & rate limits)
    const { data, error } = await admin.auth.admin.createUser({
      email: user.email,
      password: user.password,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        username: user.username,
        display_name: user.display_name,
      },
    });

    if (error) {
      if (error.message.includes("already been registered")) {
        console.log(`    ⚠️  Already exists, fetching...`);
        // List users to find this one
        const { data: listData } = await admin.auth.admin.listUsers();
        const existing = listData?.users?.find((u) => u.email === user.email);
        if (existing) {
          createdUsers.push({ id: existing.id, ...user });
          console.log(`    ✅ Found: ${existing.id}`);
        } else {
          console.log(`    ❌ Could not find existing user`);
        }
      } else {
        console.log(`    ❌ Error: ${error.message}`);
      }
    } else if (data?.user) {
      createdUsers.push({ id: data.user.id, ...user });
      console.log(`    ✅ Created: ${data.user.id}`);
    }

    await new Promise((r) => setTimeout(r, 200));
  }

  // Update bios
  console.log("\n  Updating profiles...");
  for (const user of createdUsers) {
    const { error } = await admin
      .from("profiles")
      .update({ bio: user.bio, display_name: user.display_name })
      .eq("id", user.id);
    if (error) {
      console.log(`    ⚠️  ${user.username} profile update: ${error.message}`);
    } else {
      console.log(`    ✅ ${user.username} profile updated`);
    }
  }

  return createdUsers;
}

// ─── Upload videos ──────────────────────────────────────────────────────────

async function uploadVideos(users) {
  console.log("\n📹 Uploading videos...\n");

  const videoFiles = fs
    .readdirSync(VIDEO_DIR)
    .filter((f) => f.endsWith(".mp4"))
    .sort();

  console.log(`  Found ${videoFiles.length} video files.\n`);

  for (let i = 0; i < videoFiles.length; i++) {
    const videoFile = videoFiles[i];
    const user = users[i % users.length];
    const caption = CAPTIONS[i % CAPTIONS.length];
    const musicName = MUSIC_NAMES[i % MUSIC_NAMES.length];

    console.log(
      `  [${i + 1}/${videoFiles.length}] "${videoFile}" → @${user.username}`
    );

    // Read file
    const filePath = path.join(VIDEO_DIR, videoFile);
    const fileBuffer = fs.readFileSync(filePath);
    const fileName = `${user.id}/${Date.now()}_${i}.mp4`;

    // Upload to storage using admin client
    const { error: uploadError } = await admin.storage
      .from("videos")
      .upload(fileName, fileBuffer, {
        contentType: "video/mp4",
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      console.log(`    ❌ Upload failed: ${uploadError.message}`);
      continue;
    }

    // Get public URL
    const {
      data: { publicUrl },
    } = admin.storage.from("videos").getPublicUrl(fileName);

    // Create video record with random stats
    const likes = Math.floor(Math.random() * 50000) + 500;
    const comments = Math.floor(Math.random() * 5000) + 50;
    const shares = Math.floor(Math.random() * 10000) + 100;
    const bookmarks = Math.floor(Math.random() * 8000) + 50;
    const views = Math.floor(Math.random() * 500000) + 5000;

    const { error: dbError } = await admin.from("videos").insert({
      user_id: user.id,
      video_url: publicUrl,
      caption,
      music_name: musicName,
      likes_count: likes,
      comments_count: comments,
      shares_count: shares,
      bookmarks_count: bookmarks,
      views_count: views,
    });

    if (dbError) {
      console.log(`    ❌ DB insert failed: ${dbError.message}`);
      continue;
    }

    console.log(`    ✅ Uploaded (${(fileBuffer.length / 1024 / 1024).toFixed(1)}MB, ${views.toLocaleString()} views)`);
    await new Promise((r) => setTimeout(r, 300));
  }
}

// ─── Create follow relationships ────────────────────────────────────────────

async function createFollows(users) {
  console.log("\n👥 Creating follow relationships...\n");

  // Each user follows the next two users (circular)
  for (let i = 0; i < users.length; i++) {
    for (let j = 1; j <= 2; j++) {
      const follower = users[i];
      const following = users[(i + j) % users.length];

      const { error } = await admin.from("follows").insert({
        follower_id: follower.id,
        following_id: following.id,
      });

      if (error && !error.message.includes("duplicate")) {
        console.log(`  ❌ ${follower.username} → ${following.username}: ${error.message}`);
      } else {
        console.log(`  ✅ ${follower.username} → follows → ${following.username}`);
      }
    }

    // Update follower/following counts
    await admin
      .from("profiles")
      .update({ following_count: 2 })
      .eq("id", users[i].id);
  }

  // Update followers_count for each user
  for (const user of users) {
    const { count } = await admin
      .from("follows")
      .select("*", { count: "exact", head: true })
      .eq("following_id", user.id);
    await admin
      .from("profiles")
      .update({ followers_count: count || 0 })
      .eq("id", user.id);
  }
}

// ─── Create some sample comments ───────────────────────────────────────────

async function createComments(users) {
  console.log("\n💬 Adding sample comments...\n");

  const { data: videos } = await admin
    .from("videos")
    .select("id, user_id")
    .order("created_at", { ascending: false });

  if (!videos || videos.length === 0) {
    console.log("  No videos found to comment on.");
    return;
  }

  const commentTexts = [
    "This is amazing! 🔥",
    "Love this content ❤️",
    "So beautiful 😍",
    "Where is this?? I need to go!",
    "Wow incredible shot 📸",
    "This made my day 🙌",
    "Absolutely stunning!",
    "Following for more! ✨",
    "The vibes are immaculate 💫",
    "Can't stop watching this 🔄",
    "This is everything 💯",
    "Goals!! 🎯",
  ];

  let commentCount = 0;
  for (const video of videos) {
    // Add 2-4 comments per video from random users
    const numComments = Math.floor(Math.random() * 3) + 2;
    for (let j = 0; j < numComments; j++) {
      const commenter = users[Math.floor(Math.random() * users.length)];
      const text = commentTexts[Math.floor(Math.random() * commentTexts.length)];

      const { error } = await admin.from("comments").insert({
        video_id: video.id,
        user_id: commenter.id,
        content: text,
        likes_count: Math.floor(Math.random() * 500),
      });

      if (!error) commentCount++;
    }
  }

  console.log(`  ✅ Added ${commentCount} comments across ${videos.length} videos.`);
}

// ─── Main ───────────────────────────────────────────────────────────────────

async function main() {
  console.log("🚀 TikTok Clone - Setup & Seed\n");
  console.log("=".repeat(50) + "\n");

  // Step 1: Check/create tables
  await createTablesDirectly();

  // Step 2: Create users
  const users = await createUsers();
  if (users.length === 0) {
    console.error("\n❌ No users created. Cannot continue.");
    process.exit(1);
  }

  // Step 3: Upload videos
  await uploadVideos(users);

  // Step 4: Create follows
  await createFollows(users);

  // Step 5: Add comments
  await createComments(users);

  // Done
  console.log("\n" + "=".repeat(50));
  console.log("\n🎉 Seed complete!\n");
  console.log("📋 Test accounts (all use password: password123):");
  for (const user of users) {
    console.log(`   📧 ${user.email}  →  @${user.username}`);
  }
  console.log("\n🌐 Open http://localhost:3000 to see the app!\n");

  process.exit(0);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
