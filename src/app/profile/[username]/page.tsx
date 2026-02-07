"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Settings,
  Share2,
  Grid3X3,
  Heart,
  Bookmark,
  Lock,
  Edit,
  LogOut,
  UserPlus,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore } from "@/lib/store";
import { formatCount } from "@/lib/utils";
import type { Profile, Video } from "@/lib/types";
import { cn } from "@/lib/utils";
import EditProfileModal from "@/components/EditProfileModal";

type Tab = "videos" | "liked" | "bookmarked";

export default function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = use(params);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>("videos");
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const { user, isAuthenticated, logout } = useAuthStore();
  const supabase = createClient();
  const router = useRouter();

  const isOwnProfile = user?.username === username;

  useEffect(() => {
    fetchProfile();
  }, [username]);

  useEffect(() => {
    if (profile) fetchVideos();
  }, [profile, activeTab]);

  const fetchProfile = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", username)
      .single();

    if (data) {
      setProfile(data);

      if (user && user.id !== data.id) {
        const { data: followData } = await supabase
          .from("follows")
          .select("id")
          .match({ follower_id: user.id, following_id: data.id })
          .single();
        setIsFollowing(!!followData);
      }
    }
    setLoading(false);
  };

  const fetchVideos = async () => {
    if (!profile) return;

    if (activeTab === "videos") {
      const { data } = await supabase
        .from("videos")
        .select("*")
        .eq("user_id", profile.id)
        .order("created_at", { ascending: false });
      setVideos(data || []);
    } else if (activeTab === "liked") {
      const { data: likes } = await supabase
        .from("likes")
        .select("video_id")
        .eq("user_id", profile.id);
      if (likes && likes.length > 0) {
        const { data } = await supabase
          .from("videos")
          .select("*")
          .in("id", likes.map((l: { video_id: string }) => l.video_id))
          .order("created_at", { ascending: false });
        setVideos(data || []);
      } else {
        setVideos([]);
      }
    } else if (activeTab === "bookmarked" && isOwnProfile) {
      const { data: bookmarks } = await supabase
        .from("bookmarks")
        .select("video_id")
        .eq("user_id", profile.id);
      if (bookmarks && bookmarks.length > 0) {
        const { data } = await supabase
          .from("videos")
          .select("*")
          .in("id", bookmarks.map((b: { video_id: string }) => b.video_id))
          .order("created_at", { ascending: false });
        setVideos(data || []);
      } else {
        setVideos([]);
      }
    }
  };

  const handleFollow = async () => {
    if (!user || !profile) return;
    const newFollowing = !isFollowing;
    setIsFollowing(newFollowing);

    // Optimistic UI update
    setProfile((prev) =>
      prev
        ? { ...prev, followers_count: prev.followers_count + (newFollowing ? 1 : -1) }
        : prev
    );

    if (newFollowing) {
      await supabase.from("follows").insert({
        follower_id: user.id,
        following_id: profile.id,
      });
      await supabase.rpc("increment_count", { table_name: "profiles", column_name: "followers_count", row_id: profile.id, amount: 1 });
      await supabase.rpc("increment_count", { table_name: "profiles", column_name: "following_count", row_id: user.id, amount: 1 });
    } else {
      await supabase
        .from("follows")
        .delete()
        .match({ follower_id: user.id, following_id: profile.id });
      await supabase.rpc("increment_count", { table_name: "profiles", column_name: "followers_count", row_id: profile.id, amount: -1 });
      await supabase.rpc("increment_count", { table_name: "profiles", column_name: "following_count", row_id: user.id, amount: -1 });
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    logout();
    window.location.href = "/";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-black">
        <div className="w-12 h-12 border-3 border-white/20 border-t-[#fe2c55] rounded-full animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-black text-white">
        <h2 className="text-xl font-bold mb-2">User not found</h2>
        <p className="text-white/40 mb-4">@{username}</p>
        <Link href="/" className="text-[#fe2c55] hover:underline">
          Go home
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black overflow-y-auto">
      <div className="max-w-[700px] mx-auto px-4 py-8">
        {/* Profile header */}
        <div className="flex items-start gap-6 mb-6">
          {/* Avatar */}
          <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-700 flex-shrink-0">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.username}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white text-3xl font-bold">
                {profile.username[0].toUpperCase()}
              </div>
            )}
          </div>

          <div className="flex-1">
            <h1 className="text-xl font-bold text-white mb-0.5">
              {profile.display_name || profile.username}
            </h1>
            <p className="text-white/60 text-sm mb-4">@{profile.username}</p>

            {/* Stats */}
            <div className="flex items-center gap-6 mb-4">
              <div className="text-center">
                <span className="text-white font-bold text-lg">
                  {formatCount(profile.following_count)}
                </span>
                <span className="text-white/40 text-sm ml-1">Following</span>
              </div>
              <div className="text-center">
                <span className="text-white font-bold text-lg">
                  {formatCount(profile.followers_count)}
                </span>
                <span className="text-white/40 text-sm ml-1">Followers</span>
              </div>
              <div className="text-center">
                <span className="text-white font-bold text-lg">
                  {formatCount(profile.likes_count)}
                </span>
                <span className="text-white/40 text-sm ml-1">Likes</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3">
              {isOwnProfile ? (
                <>
                  <button
                    onClick={() => setShowEditModal(true)}
                    className="flex items-center gap-2 px-6 py-2 border border-white/20 rounded-lg text-white text-sm font-semibold hover:bg-white/5 transition-colors"
                  >
                    <Edit size={16} />
                    Edit profile
                  </button>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-4 py-2 border border-white/20 rounded-lg text-white/60 text-sm hover:bg-white/5 transition-colors"
                  >
                    <LogOut size={16} />
                  </button>
                </>
              ) : isAuthenticated ? (
                <>
                  <button
                    onClick={handleFollow}
                    className={cn(
                      "flex items-center gap-2 px-6 py-2 rounded-lg text-sm font-semibold transition-colors",
                      isFollowing
                        ? "border border-white/20 text-white hover:bg-white/5"
                        : "bg-[#fe2c55] text-white hover:bg-[#fe2c55]/90"
                    )}
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck size={16} />
                        Following
                      </>
                    ) : (
                      <>
                        <UserPlus size={16} />
                        Follow
                      </>
                    )}
                  </button>
                  <button className="p-2 border border-white/20 rounded-lg text-white hover:bg-white/5 transition-colors">
                    <Share2 size={16} />
                  </button>
                </>
              ) : null}
            </div>

            {/* Bio */}
            {profile.bio && (
              <p className="text-white text-sm mt-4 whitespace-pre-wrap">
                {profile.bio}
              </p>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/10 mb-4">
          <button
            onClick={() => setActiveTab("videos")}
            className={cn(
              "flex items-center gap-2 px-6 py-3 text-sm font-semibold border-b-2 transition-colors",
              activeTab === "videos"
                ? "border-white text-white"
                : "border-transparent text-white/40 hover:text-white/60"
            )}
          >
            <Grid3X3 size={16} />
            Videos
          </button>
          <button
            onClick={() => setActiveTab("liked")}
            className={cn(
              "flex items-center gap-2 px-6 py-3 text-sm font-semibold border-b-2 transition-colors",
              activeTab === "liked"
                ? "border-white text-white"
                : "border-transparent text-white/40 hover:text-white/60"
            )}
          >
            <Heart size={16} />
            Liked
          </button>
          {isOwnProfile && (
            <button
              onClick={() => setActiveTab("bookmarked")}
              className={cn(
                "flex items-center gap-2 px-6 py-3 text-sm font-semibold border-b-2 transition-colors",
                activeTab === "bookmarked"
                  ? "border-white text-white"
                  : "border-transparent text-white/40 hover:text-white/60"
              )}
            >
              <Bookmark size={16} />
              Bookmarked
            </button>
          )}
        </div>

        {/* Video grid */}
        {videos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-white/30">
            {activeTab === "bookmarked" ? (
              <Lock size={48} className="mb-4" />
            ) : (
              <Grid3X3 size={48} className="mb-4" />
            )}
            <p className="text-sm">No videos yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {videos.map((video) => (
              <Link
                key={video.id}
                href={`/video/${video.id}`}
                className="relative aspect-[9/16] rounded-md overflow-hidden bg-white/5 group"
              >
                <video
                  src={video.video_url}
                  className="w-full h-full object-cover"
                  muted
                  preload="metadata"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                <div className="absolute bottom-2 left-2 flex items-center gap-1 text-white text-xs font-semibold">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                    <polygon points="5,3 19,12 5,21" />
                  </svg>
                  {formatCount(video.views_count)}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {showEditModal && profile && (
        <EditProfileModal
          profile={profile}
          onClose={() => setShowEditModal(false)}
          onSaved={(updated) => {
            setProfile(updated);
            // If username changed, redirect to new profile URL
            if (updated.username !== username) {
              window.location.href = `/profile/${updated.username}`;
            }
          }}
        />
      )}
    </div>
  );
}
