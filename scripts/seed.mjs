import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

const SUPABASE_URL = "https://ebpeyvngdzowkzfpssnt.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicGV5dm5nZHpvd2t6ZnBzc250Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0MDg5OTcsImV4cCI6MjA4NTk4NDk5N30.XnP4zK2KAAQE95VneTdRjKkIqa1tx-scSWnwANCJZDk";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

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

const VIDEO_DIR = "c:\\dev\\KiteLMS\\StockPlaceholder\\Videos";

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

async function seed() {
  console.log("🚀 Starting seed process...\n");

  // Step 1: Create users
  console.log("👤 Creating users...");
  const userIds = [];

  for (const user of USERS) {
    console.log(`  Creating user: ${user.username}`);
    const { data, error } = await supabase.auth.signUp({
      email: user.email,
      password: user.password,
      options: {
        data: {
          username: user.username,
          display_name: user.display_name,
        },
      },
    });

    if (error) {
      if (error.message.includes("already registered")) {
        console.log(`  ⚠️  User ${user.email} already exists, logging in...`);
        const { data: loginData, error: loginError } =
          await supabase.auth.signInWithPassword({
            email: user.email,
            password: user.password,
          });
        if (loginError) {
          console.error(`  ❌ Failed to login ${user.email}:`, loginError.message);
          continue;
        }
        userIds.push({ id: loginData.user.id, ...user });
      } else {
        console.error(`  ❌ Failed to create ${user.email}:`, error.message);
        continue;
      }
    } else if (data.user) {
      userIds.push({ id: data.user.id, ...user });
      console.log(`  ✅ Created: ${user.username} (${data.user.id})`);
    }

    // Small delay to avoid rate limiting
    await new Promise((r) => setTimeout(r, 500));
  }

  if (userIds.length === 0) {
    console.error("❌ No users created. Exiting.");
    process.exit(1);
  }

  console.log(`\n✅ ${userIds.length} users ready.\n`);

  // Update bios for each user
  for (const user of userIds) {
    // Sign in as the user to update their profile
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: user.password,
    });
    if (!loginError) {
      await supabase
        .from("profiles")
        .update({ bio: user.bio, display_name: user.display_name })
        .eq("id", user.id);
      console.log(`  📝 Updated bio for ${user.username}`);
    }
  }

  // Step 2: Upload videos
  console.log("\n📹 Uploading videos...");
  const videoFiles = fs
    .readdirSync(VIDEO_DIR)
    .filter((f) => f.endsWith(".mp4"))
    .sort();

  console.log(`  Found ${videoFiles.length} video files.\n`);

  for (let i = 0; i < videoFiles.length; i++) {
    const videoFile = videoFiles[i];
    const user = userIds[i % userIds.length]; // Distribute videos across users
    const caption = CAPTIONS[i % CAPTIONS.length];
    const musicName = MUSIC_NAMES[i % MUSIC_NAMES.length];

    console.log(
      `  [${i + 1}/${videoFiles.length}] Uploading "${videoFile}" as ${user.username}...`
    );

    // Sign in as the user
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: user.password,
    });

    if (loginError) {
      console.error(`  ❌ Login failed for ${user.email}:`, loginError.message);
      continue;
    }

    // Read file
    const filePath = path.join(VIDEO_DIR, videoFile);
    const fileBuffer = fs.readFileSync(filePath);
    const fileName = `${user.id}/${Date.now()}_${i}.mp4`;

    // Upload to storage
    const { error: uploadError } = await supabase.storage
      .from("videos")
      .upload(fileName, fileBuffer, {
        contentType: "video/mp4",
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      console.error(`  ❌ Upload failed:`, uploadError.message);
      continue;
    }

    // Get public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from("videos").getPublicUrl(fileName);

    // Create video record with some random stats
    const likes = Math.floor(Math.random() * 50000) + 100;
    const comments = Math.floor(Math.random() * 5000) + 10;
    const shares = Math.floor(Math.random() * 10000) + 50;
    const bookmarks = Math.floor(Math.random() * 8000) + 20;
    const views = Math.floor(Math.random() * 500000) + 1000;

    const { error: dbError } = await supabase.from("videos").insert({
      user_id: user.id,
      video_url: publicUrl,
      caption: caption,
      music_name: musicName,
      likes_count: likes,
      comments_count: comments,
      shares_count: shares,
      bookmarks_count: bookmarks,
      views_count: views,
    });

    if (dbError) {
      console.error(`  ❌ DB insert failed:`, dbError.message);
      continue;
    }

    console.log(`  ✅ Uploaded: ${videoFile} → ${user.username} (${views} views)`);

    // Small delay
    await new Promise((r) => setTimeout(r, 300));
  }

  // Step 3: Create some follow relationships
  console.log("\n👥 Creating follow relationships...");
  for (let i = 0; i < userIds.length; i++) {
    const follower = userIds[i];
    const following = userIds[(i + 1) % userIds.length];

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: follower.email,
      password: follower.password,
    });

    if (!loginError) {
      await supabase.from("follows").insert({
        follower_id: follower.id,
        following_id: following.id,
      });
      console.log(`  ✅ ${follower.username} → follows → ${following.username}`);
    }
  }

  console.log("\n🎉 Seed complete!");
  console.log("\n📋 Test accounts:");
  for (const user of userIds) {
    console.log(`  Email: ${user.email} | Password: password123 | Username: @${user.username}`);
  }

  process.exit(0);
}

seed().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
