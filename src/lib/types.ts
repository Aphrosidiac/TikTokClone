export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  followers_count: number;
  following_count: number;
  likes_count: number;
}

export interface Video {
  id: string;
  user_id: string;
  video_url: string;
  thumbnail_url: string | null;
  caption: string;
  music_name: string | null;
  likes_count: number;
  comments_count: number;
  shares_count: number;
  bookmarks_count: number;
  views_count: number;
  created_at: string;
  profile?: Profile;
  is_liked?: boolean;
  is_bookmarked?: boolean;
  is_following?: boolean;
}

export interface Comment {
  id: string;
  video_id: string;
  user_id: string;
  content: string;
  likes_count: number;
  created_at: string;
  profile?: Profile;
  is_liked?: boolean;
}

export interface Follow {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
}
