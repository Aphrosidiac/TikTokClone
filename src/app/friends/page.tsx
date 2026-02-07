"use client";

import { useAuthStore } from "@/lib/store";
import Link from "next/link";
import { Users } from "lucide-react";

export default function FriendsPage() {
  const { isAuthenticated } = useAuthStore();

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-black text-white">
        <h2 className="text-xl font-bold mb-2">Log in to see friends</h2>
        <p className="text-white/40 mb-6 text-sm">Find and connect with friends</p>
        <Link
          href="/login"
          className="bg-[#fe2c55] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[#fe2c55]/90 transition-colors"
        >
          Log in
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-black text-white">
      <Users size={64} className="text-white/20 mb-4" />
      <h2 className="text-xl font-bold mb-2">Friends</h2>
      <p className="text-white/40 text-sm">Find friends and see their videos</p>
    </div>
  );
}
