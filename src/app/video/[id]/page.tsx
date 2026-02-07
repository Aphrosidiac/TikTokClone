"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore } from "@/lib/store";
import type { Video } from "@/lib/types";
import VideoCard from "@/components/VideoCard";

export default function VideoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [video, setVideo] = useState<Video | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();
  const supabase = createClient();

  useEffect(() => {
    fetchVideo();
  }, [id, user?.id]);

  const fetchVideo = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("videos")
      .select("*, profile:profiles(*)")
      .eq("id", id)
      .single();

    if (data) {
      let videoData = data as Video;

      if (user) {
        const [likeRes, bookmarkRes, followRes] = await Promise.all([
          supabase
            .from("likes")
            .select("id")
            .match({ user_id: user.id, video_id: id })
            .single(),
          supabase
            .from("bookmarks")
            .select("id")
            .match({ user_id: user.id, video_id: id })
            .single(),
          supabase
            .from("follows")
            .select("id")
            .match({ follower_id: user.id, following_id: data.user_id })
            .single(),
        ]);

        videoData = {
          ...videoData,
          is_liked: !!likeRes.data,
          is_bookmarked: !!bookmarkRes.data,
          is_following: !!followRes.data,
        };
      }

      // Increment view count
      await supabase.rpc("increment_count", {
        table_name: "videos",
        column_name: "views_count",
        row_id: id,
        amount: 1,
      });

      setVideo(videoData);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-black">
        <div className="w-12 h-12 border-3 border-white/20 border-t-[#fe2c55] rounded-full animate-spin" />
      </div>
    );
  }

  if (!video) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-black text-white">
        <h2 className="text-xl font-bold mb-2">Video not found</h2>
        <Link href="/" className="text-[#fe2c55] hover:underline mt-4">
          Go home
        </Link>
      </div>
    );
  }

  return (
    <div className="relative h-screen bg-black">
      <Link
        href="/"
        className="absolute top-4 left-4 z-50 p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
      >
        <ArrowLeft size={20} className="text-white" />
      </Link>
      <div className="h-full flex items-center justify-center">
        <VideoCard video={video} isActive={true} />
      </div>
    </div>
  );
}
