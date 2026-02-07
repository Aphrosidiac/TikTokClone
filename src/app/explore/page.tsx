"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Search, TrendingUp, Hash } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatCount } from "@/lib/utils";
import type { Video, Profile } from "@/lib/types";

export default function ExplorePage() {
  const [query, setQuery] = useState("");
  const [videos, setVideos] = useState<Video[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchMode, setSearchMode] = useState<"trending" | "results">("trending");
  const supabase = createClient();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetchTrending();
  }, []);

  // Live search as user types
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query.trim()) {
      setSearchMode("trending");
      setUsers([]);
      fetchTrending();
      return;
    }
    debounceRef.current = setTimeout(() => {
      performSearch(query.trim());
    }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  const fetchTrending = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("videos")
      .select("*, profile:profiles(*)")
      .order("views_count", { ascending: false })
      .limit(12);
    setVideos(data || []);
    setLoading(false);
  };

  const performSearch = async (q: string) => {
    setLoading(true);
    setSearchMode("results");

    const [videosRes, usersRes] = await Promise.all([
      supabase
        .from("videos")
        .select("*, profile:profiles(*)")
        .ilike("caption", `%${q}%`)
        .order("views_count", { ascending: false })
        .limit(12),
      supabase
        .from("profiles")
        .select("*")
        .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
        .limit(10),
    ]);

    setVideos(videosRes.data || []);
    setUsers(usersRes.data || []);
    setLoading(false);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      setSearchMode("trending");
      fetchTrending();
      return;
    }
    performSearch(query.trim());
  };

  return (
    <div className="min-h-screen bg-black overflow-y-auto">
      <div className="max-w-[900px] mx-auto px-6 py-6">
        {/* Search bar */}
        <form onSubmit={handleSearch} className="mb-8">
          <div className="relative">
            <Search
              size={20}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search accounts and videos"
              className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-3 pl-12 pr-24 text-white placeholder-white/30 outline-none focus:border-white/30 transition-colors"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-1.5 bg-[#fe2c55] text-white rounded-full text-sm font-semibold hover:bg-[#fe2c55]/90 transition-colors"
            >
              Search
            </button>
          </div>
        </form>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 border-3 border-white/20 border-t-[#fe2c55] rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* User results */}
            {searchMode === "results" && users.length > 0 && (
              <div className="mb-8">
                <h2 className="text-white font-bold text-lg mb-4">Accounts</h2>
                <div className="space-y-3">
                  {users.map((u) => (
                    <Link
                      key={u.id}
                      href={`/profile/${u.username}`}
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors"
                    >
                      <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-700 flex-shrink-0">
                        {u.avatar_url ? (
                          <img
                            src={u.avatar_url}
                            alt={u.username}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-white text-lg font-bold">
                            {u.username[0].toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-white font-semibold text-sm">
                          {u.display_name || u.username}
                        </p>
                        <p className="text-white/40 text-xs">
                          @{u.username} · {formatCount(u.followers_count)} followers
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Videos */}
            <div>
              <h2 className="flex items-center gap-2 text-white font-bold text-lg mb-4">
                {searchMode === "trending" ? (
                  <>
                    <TrendingUp size={20} />
                    Trending
                  </>
                ) : (
                  <>
                    <Hash size={20} />
                    Videos
                  </>
                )}
              </h2>

              {videos.length === 0 ? (
                <div className="text-center py-16 text-white/30">
                  <p>No videos found</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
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
                      <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/60 to-transparent">
                        <p className="text-white text-xs line-clamp-2">
                          {video.caption}
                        </p>
                        <div className="flex items-center gap-1 text-white/60 text-[10px] mt-1">
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="white"
                          >
                            <polygon points="5,3 19,12 5,21" />
                          </svg>
                          {formatCount(video.views_count)}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
