-- Run this SQL in your Supabase SQL Editor to set up the database

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Profiles table (extends auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null,
  display_name text not null default '',
  avatar_url text,
  bio text default '',
  followers_count int default 0,
  following_count int default 0,
  likes_count int default 0,
  created_at timestamptz default now()
);

-- Videos table
create table public.videos (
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
);

-- Likes table
create table public.likes (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  video_id uuid references public.videos(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique(user_id, video_id)
);

-- Comments table
create table public.comments (
  id uuid default uuid_generate_v4() primary key,
  video_id uuid references public.videos(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  content text not null,
  likes_count int default 0,
  created_at timestamptz default now()
);

-- Comment likes table
create table public.comment_likes (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  comment_id uuid references public.comments(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique(user_id, comment_id)
);

-- Bookmarks table
create table public.bookmarks (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  video_id uuid references public.videos(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique(user_id, video_id)
);

-- Follows table
create table public.follows (
  id uuid default uuid_generate_v4() primary key,
  follower_id uuid references public.profiles(id) on delete cascade not null,
  following_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique(follower_id, following_id)
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;
alter table public.bookmarks enable row level security;
alter table public.follows enable row level security;

-- Profiles policies
create policy "Public profiles are viewable by everyone" on public.profiles
  for select using (true);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

-- Videos policies
create policy "Videos are viewable by everyone" on public.videos
  for select using (true);

create policy "Authenticated users can upload videos" on public.videos
  for insert with check (auth.uid() = user_id);

create policy "Users can delete own videos" on public.videos
  for delete using (auth.uid() = user_id);

create policy "Users can update own videos" on public.videos
  for update using (auth.uid() = user_id);

-- Likes policies
create policy "Likes are viewable by everyone" on public.likes
  for select using (true);

create policy "Authenticated users can like" on public.likes
  for insert with check (auth.uid() = user_id);

create policy "Users can unlike" on public.likes
  for delete using (auth.uid() = user_id);

-- Comments policies
create policy "Comments are viewable by everyone" on public.comments
  for select using (true);

create policy "Authenticated users can comment" on public.comments
  for insert with check (auth.uid() = user_id);

create policy "Users can delete own comments" on public.comments
  for delete using (auth.uid() = user_id);

-- Comment likes policies
create policy "Comment likes are viewable by everyone" on public.comment_likes
  for select using (true);

create policy "Authenticated users can like comments" on public.comment_likes
  for insert with check (auth.uid() = user_id);

create policy "Users can unlike comments" on public.comment_likes
  for delete using (auth.uid() = user_id);

-- Bookmarks policies
create policy "Users can view own bookmarks" on public.bookmarks
  for select using (auth.uid() = user_id);

create policy "Authenticated users can bookmark" on public.bookmarks
  for insert with check (auth.uid() = user_id);

create policy "Users can remove bookmarks" on public.bookmarks
  for delete using (auth.uid() = user_id);

-- Follows policies
create policy "Follows are viewable by everyone" on public.follows
  for select using (true);

create policy "Authenticated users can follow" on public.follows
  for insert with check (auth.uid() = follower_id);

create policy "Users can unfollow" on public.follows
  for delete using (auth.uid() = follower_id);

-- Function to handle new user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to auto-create profile on signup
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Function to increment/decrement counts
create or replace function public.increment_count(table_name text, column_name text, row_id uuid, amount int)
returns void as $$
begin
  execute format('update public.%I set %I = %I + $1 where id = $2', table_name, column_name, column_name)
  using amount, row_id;
end;
$$ language plpgsql security definer;

-- Storage bucket for videos
insert into storage.buckets (id, name, public) values ('videos', 'videos', true)
on conflict do nothing;

-- Storage bucket for avatars
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true)
on conflict do nothing;

-- Storage policies for videos
create policy "Anyone can view videos" on storage.objects
  for select using (bucket_id = 'videos');

create policy "Authenticated users can upload videos" on storage.objects
  for insert with check (bucket_id = 'videos' and auth.role() = 'authenticated');

create policy "Users can delete own videos" on storage.objects
  for delete using (bucket_id = 'videos' and auth.uid()::text = (storage.foldername(name))[1]);

-- Storage policies for avatars
create policy "Anyone can view avatars" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "Authenticated users can upload avatars" on storage.objects
  for insert with check (bucket_id = 'avatars' and auth.role() = 'authenticated');

create policy "Users can update own avatar" on storage.objects
  for update using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
