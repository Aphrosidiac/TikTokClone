# TikTok Clone

A full-featured TikTok clone built with Next.js, Supabase, and TailwindCSS.

## Features

- **User Authentication** - Register/login with email & password
- **Video Feed** - Vertical scrolling video feed (For You & Following)
- **Video Upload** - Drag & drop or select video files (up to 500MB)
- **Like, Comment, Bookmark, Share** - Full interaction features on videos
- **Comments Panel** - Slide-up comments with likes and replies
- **Follow System** - Follow/unfollow creators
- **User Profiles** - View videos, liked videos, and bookmarks
- **Explore/Search** - Search for users and videos, trending section
- **Dark Theme** - TikTok-style dark UI

## Tech Stack

- **Next.js 16** (App Router)
- **TypeScript**
- **TailwindCSS v4**
- **Supabase** (Auth, Database, Storage)
- **Zustand** (State management)
- **Lucide React** (Icons)

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the schema file at `src/lib/supabase/schema.sql`
3. Go to **Storage** and verify the `videos` and `avatars` buckets were created
4. Copy your project URL and anon key from **Settings > API**

### 3. Configure environment variables

Edit `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/
│   ├── layout.tsx          # Root layout with sidebar
│   ├── page.tsx            # Home feed (For You)
│   ├── login/              # Login page
│   ├── register/           # Registration page
│   ├── upload/             # Video upload page
│   ├── explore/            # Search & trending
│   ├── following/          # Following feed
│   ├── profile/[username]/ # User profile
│   ├── video/[id]/         # Single video view
│   ├── friends/            # Friends page
│   ├── live/               # Live streams (placeholder)
│   ├── messages/           # Messages (placeholder)
│   └── activity/           # Notifications (placeholder)
├── components/
│   ├── AuthProvider.tsx     # Auth state management
│   ├── Sidebar.tsx          # Left navigation sidebar
│   ├── VideoFeed.tsx        # Scrollable video feed
│   ├── VideoCard.tsx        # Individual video with interactions
│   └── CommentsPanel.tsx    # Slide-up comments panel
└── lib/
    ├── store.ts             # Zustand stores
    ├── types.ts             # TypeScript types
    ├── utils.ts             # Utility functions
    └── supabase/
        ├── client.ts        # Browser Supabase client
        ├── server.ts        # Server Supabase client
        ├── middleware.ts     # Auth session middleware
        └── schema.sql       # Database schema
```

## Database Schema

The app uses the following tables:
- **profiles** - User profiles (auto-created on signup)
- **videos** - Uploaded videos with metadata
- **likes** - Video likes
- **comments** - Video comments
- **comment_likes** - Comment likes
- **bookmarks** - Saved/bookmarked videos
- **follows** - User follow relationships
