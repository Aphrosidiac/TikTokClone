"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore, useUIStore } from "@/lib/store";
import type { Video } from "@/lib/types";
import VideoCard from "./VideoCard";

interface VideoFeedProps {
  feedType?: "foryou" | "following";
}

export default function VideoFeed({ feedType = "foryou" }: VideoFeedProps) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const { user } = useAuthStore();
  const { setActiveVideoId } = useUIStore();
  const supabase = createClient();

  useEffect(() => {
    fetchVideos();
  }, [feedType, user?.id]);

  const fetchVideos = async () => {
    setLoading(true);
    let query = supabase
      .from("videos")
      .select("*, profile:profiles(*)")
      .order("created_at", { ascending: false })
      .limit(20);

    if (feedType === "following" && user) {
      const { data: followingData } = await supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", user.id);

      const followingIds = followingData?.map((f: { following_id: string }) => f.following_id) || [];
      if (followingIds.length > 0) {
        query = query.in("user_id", followingIds);
      } else {
        setVideos([]);
        setLoading(false);
        return;
      }
    }

    const { data } = await query;

    if (data && data.length > 0) {
      let videosWithState = data as Video[];

      if (user) {
        const videoIds = data.map((v: Video) => v.id);
        const userIds = [...new Set(data.map((v: Video) => v.user_id))];

        const [likesRes, bookmarksRes, followsRes] = await Promise.all([
          supabase.from("likes").select("video_id").eq("user_id", user.id).in("video_id", videoIds),
          supabase.from("bookmarks").select("video_id").eq("user_id", user.id).in("video_id", videoIds),
          supabase.from("follows").select("following_id").eq("follower_id", user.id).in("following_id", userIds),
        ]);

        const likedIds = new Set(likesRes.data?.map((l: { video_id: string }) => l.video_id) || []);
        const bookmarkedIds = new Set(bookmarksRes.data?.map((b: { video_id: string }) => b.video_id) || []);
        const followingIds = new Set(followsRes.data?.map((f: { following_id: string }) => f.following_id) || []);

        videosWithState = videosWithState.map((v) => ({
          ...v,
          is_liked: likedIds.has(v.id),
          is_bookmarked: bookmarkedIds.has(v.id),
          is_following: followingIds.has(v.user_id),
        }));
      }

      setVideos(videosWithState);
      if (videosWithState.length > 0) {
        setActiveVideoId(videosWithState[0].id);
      }
    }
    setLoading(false);
  };

  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const scrollTop = container.scrollTop;
    const viewportHeight = container.clientHeight;
    const newIndex = Math.round(scrollTop / viewportHeight);
    if (newIndex !== activeIndex && newIndex >= 0 && newIndex < videos.length) {
      setActiveIndex(newIndex);
      setActiveVideoId(videos[newIndex].id);
    }
  }, [activeIndex, videos, setActiveVideoId]);

  const scrollToIndex = (index: number) => {
    if (index < 0 || index >= videos.length) return;
    containerRef.current?.scrollTo({
      top: index * containerRef.current.clientHeight,
      behavior: "smooth",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-12 h-12 border-3 border-white/20 border-t-[#fe2c55] rounded-full animate-spin" />
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-screen text-white/40">
        <p className="text-lg font-semibold mb-2">No videos yet</p>
        <p className="text-sm">
          {feedType === "following"
            ? "Follow some creators to see their videos here"
            : "Be the first to upload a video!"}
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-screen">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="h-full overflow-y-scroll snap-y snap-mandatory scrollbar-hide"
      >
        {videos.map((video, index) => (
          <VideoCard key={video.id} video={video} isActive={index === activeIndex} />
        ))}
      </div>

      {/* Navigation arrows */}
      <div className="fixed right-6 top-1/2 -translate-y-1/2 flex flex-col gap-2 z-30">
        <button
          onClick={() => scrollToIndex(activeIndex - 1)}
          disabled={activeIndex === 0}
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
        >
          <ChevronUp size={20} className="text-white" />
        </button>
        <button
          onClick={() => scrollToIndex(activeIndex + 1)}
          disabled={activeIndex === videos.length - 1}
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
        >
          <ChevronDown size={20} className="text-white" />
        </button>
      </div>
    </div>
  );
}
