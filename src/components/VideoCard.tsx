"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Music,
  Volume2,
  VolumeX,
  Plus,
  Check,
} from "lucide-react";
import Link from "next/link";
import { formatCount, cn } from "@/lib/utils";
import { useAuthStore, useUIStore } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";
import type { Video } from "@/lib/types";
import CommentsPanel from "./CommentsPanel";

interface VideoCardProps {
  video: Video;
  isActive: boolean;
}

export default function VideoCard({ video, isActive }: VideoCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [liked, setLiked] = useState(video.is_liked || false);
  const [bookmarked, setBookmarked] = useState(video.is_bookmarked || false);
  const [following, setFollowing] = useState(video.is_following || false);
  const [likesCount, setLikesCount] = useState(video.likes_count);
  const [commentsCount, setCommentsCount] = useState(video.comments_count);
  const [bookmarksCount, setBookmarksCount] = useState(video.bookmarks_count);
  const [showComments, setShowComments] = useState(false);

  const { isMuted, toggleMute } = useUIStore();
  const { isAuthenticated, user } = useAuthStore();
  const supabase = createClient();

  // Sync local state when video prop updates (e.g. after auth loads and feed re-fetches)
  useEffect(() => {
    setLiked(video.is_liked || false);
    setBookmarked(video.is_bookmarked || false);
    setFollowing(video.is_following || false);
    setLikesCount(video.likes_count);
    setCommentsCount(video.comments_count);
    setBookmarksCount(video.bookmarks_count);
  }, [video.id, video.is_liked, video.is_bookmarked, video.is_following, video.likes_count, video.comments_count, video.bookmarks_count]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    if (isActive) {
      el.currentTime = 0;
      el.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      el.pause();
      setIsPlaying(false);
    }
  }, [isActive]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      el.pause();
      setIsPlaying(false);
    }
  }, []);

  const handleLike = async () => {
    if (!isAuthenticated || !user) { window.location.href = "/login"; return; }
    const newLiked = !liked;
    setLiked(newLiked);
    setLikesCount((c) => c + (newLiked ? 1 : -1));

    if (newLiked) {
      const { error } = await supabase.from("likes").insert({ user_id: user.id, video_id: video.id });
      if (error) {
        // Already liked (unique constraint) — revert optimistic update
        setLiked(false);
        setLikesCount(video.likes_count);
        return;
      }
      await supabase.rpc("increment_count", {
        table_name: "videos",
        column_name: "likes_count",
        row_id: video.id,
        amount: 1,
      });
    } else {
      await supabase.from("likes").delete().match({ user_id: user.id, video_id: video.id });
      await supabase.rpc("increment_count", {
        table_name: "videos",
        column_name: "likes_count",
        row_id: video.id,
        amount: -1,
      });
    }
  };

  const handleBookmark = async () => {
    if (!isAuthenticated || !user) { window.location.href = "/login"; return; }
    const newBookmarked = !bookmarked;
    setBookmarked(newBookmarked);
    setBookmarksCount((c) => c + (newBookmarked ? 1 : -1));

    if (newBookmarked) {
      const { error } = await supabase.from("bookmarks").insert({ user_id: user.id, video_id: video.id });
      if (error) {
        // Already bookmarked (unique constraint) — revert optimistic update
        setBookmarked(false);
        setBookmarksCount(video.bookmarks_count);
        return;
      }
      await supabase.rpc("increment_count", {
        table_name: "videos",
        column_name: "bookmarks_count",
        row_id: video.id,
        amount: 1,
      });
    } else {
      await supabase.from("bookmarks").delete().match({ user_id: user.id, video_id: video.id });
      await supabase.rpc("increment_count", {
        table_name: "videos",
        column_name: "bookmarks_count",
        row_id: video.id,
        amount: -1,
      });
    }
  };

  const handleFollow = async () => {
    if (!isAuthenticated || !user) { window.location.href = "/login"; return; }
    if (user.id === video.user_id) return;
    const newFollowing = !following;
    setFollowing(newFollowing);

    if (newFollowing) {
      await supabase.from("follows").insert({ follower_id: user.id, following_id: video.user_id });
    } else {
      await supabase.from("follows").delete().match({ follower_id: user.id, following_id: video.user_id });
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: video.caption,
        url: `/video/${video.id}`,
      });
    } else {
      await navigator.clipboard.writeText(`${window.location.origin}/video/${video.id}`);
    }
  };

  const isOwnVideo = user?.id === video.user_id;

  return (
    <div className="relative flex items-center justify-center h-screen snap-start snap-always">
      {/* Video Container */}
      <div className="relative h-[calc(100vh-20px)] max-h-[800px] aspect-[9/16] rounded-lg overflow-hidden bg-black/50 cursor-pointer group">
        <video
          ref={videoRef}
          src={video.video_url}
          className="w-full h-full object-cover"
          loop
          playsInline
          muted={isMuted}
          onClick={togglePlay}
          preload="auto"
        />

        {/* Play/Pause overlay */}
        {!isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                <polygon points="5,3 19,12 5,21" />
              </svg>
            </div>
          </div>
        )}

        {/* Mute button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleMute();
          }}
          className="absolute top-4 left-4 p-2 bg-black/40 rounded-full hover:bg-black/60 transition-colors"
        >
          {isMuted ? <VolumeX size={18} className="text-white" /> : <Volume2 size={18} className="text-white" />}
        </button>

        {/* Bottom info */}
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
          <div className="flex items-center gap-2 mb-2">
            <Link
              href={`/profile/${video.profile?.username || "user"}`}
              onClick={(e) => e.stopPropagation()}
              className="font-bold text-white text-base hover:underline"
            >
              @{video.profile?.username || "user"}
            </Link>
          </div>
          {video.caption && (
            <p className="text-white text-sm mb-2 line-clamp-2">{video.caption}</p>
          )}
          {video.music_name && (
            <div className="flex items-center gap-2 text-white text-xs">
              <Music size={14} className="animate-spin" style={{ animationDuration: "3s" }} />
              <span className="truncate max-w-[200px]">{video.music_name}</span>
            </div>
          )}
        </div>
      </div>

      {/* Right action buttons */}
      <div className="flex flex-col items-center gap-4 ml-4">
        {/* Avatar + Follow */}
        <div className="relative mb-2">
          <Link href={`/profile/${video.profile?.username || "user"}`} className="block w-12 h-12 rounded-full overflow-hidden border-2 border-white">
            {video.profile?.avatar_url ? (
              <img
                src={video.profile.avatar_url}
                alt={video.profile.username}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gray-600 flex items-center justify-center text-white text-lg font-bold">
                {(video.profile?.username || "U")[0].toUpperCase()}
              </div>
            )}
          </Link>
          {!isOwnVideo && (
            <button
              onClick={handleFollow}
              className={cn(
                "absolute -bottom-2 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full flex items-center justify-center transition-colors",
                following ? "bg-white/20" : "bg-[#fe2c55]"
              )}
            >
              {following ? (
                <Check size={12} className="text-white" />
              ) : (
                <Plus size={14} className="text-white" />
              )}
            </button>
          )}
        </div>

        {/* Like */}
        <button onClick={handleLike} className="flex flex-col items-center gap-1">
          <div
            className={cn(
              "w-12 h-12 rounded-full flex items-center justify-center transition-colors",
              liked ? "bg-transparent" : "bg-white/10 hover:bg-white/20"
            )}
          >
            <Heart
              size={26}
              className={cn(
                "transition-colors",
                liked ? "fill-[#fe2c55] text-[#fe2c55]" : "text-white"
              )}
            />
          </div>
          <span className="text-white text-xs font-semibold">{formatCount(likesCount)}</span>
        </button>

        {/* Comments */}
        <button
          onClick={() => setShowComments(true)}
          className="flex flex-col items-center gap-1"
        >
          <div className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
            <MessageCircle size={26} className="text-white" />
          </div>
          <span className="text-white text-xs font-semibold">{formatCount(commentsCount)}</span>
        </button>

        {/* Bookmark */}
        <button onClick={handleBookmark} className="flex flex-col items-center gap-1">
          <div
            className={cn(
              "w-12 h-12 rounded-full flex items-center justify-center transition-colors",
              bookmarked ? "bg-transparent" : "bg-white/10 hover:bg-white/20"
            )}
          >
            <Bookmark
              size={26}
              className={cn(
                "transition-colors",
                bookmarked ? "fill-[#f8d61c] text-[#f8d61c]" : "text-white"
              )}
            />
          </div>
          <span className="text-white text-xs font-semibold">{formatCount(bookmarksCount)}</span>
        </button>

        {/* Share */}
        <button onClick={handleShare} className="flex flex-col items-center gap-1">
          <div className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
            <Share2 size={26} className="text-white" />
          </div>
          <span className="text-white text-xs font-semibold">{formatCount(video.shares_count)}</span>
        </button>

        {/* Spinning music disc */}
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-800 to-gray-600 border-4 border-gray-700 animate-spin mt-2" style={{ animationDuration: "3s" }}>
          <div className="w-full h-full rounded-full flex items-center justify-center">
            <div className="w-3 h-3 rounded-full bg-gray-500" />
          </div>
        </div>
      </div>

      {/* Comments Panel */}
      {showComments && (
        <CommentsPanel
          videoId={video.id}
          onClose={() => setShowComments(false)}
          onCommentAdded={() => setCommentsCount((c) => c + 1)}
        />
      )}
    </div>
  );
}
