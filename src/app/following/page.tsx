"use client";

import { useAuthStore } from "@/lib/store";
import VideoFeed from "@/components/VideoFeed";
import Link from "next/link";

export default function FollowingPage() {
  const { isAuthenticated } = useAuthStore();

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-black text-white">
        <h2 className="text-xl font-bold mb-2">Log in to see videos</h2>
        <p className="text-white/40 mb-6 text-sm">
          Follow accounts to see their latest videos
        </p>
        <Link
          href="/login"
          className="bg-[#fe2c55] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[#fe2c55]/90 transition-colors"
        >
          Log in
        </Link>
      </div>
    );
  }

  return <VideoFeed feedType="following" />;
}
