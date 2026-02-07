"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Compass,
  Users,
  UserCheck,
  Radio,
  MessageSquare,
  Bell,
  Upload,
  User,
  MoreHorizontal,
  LogIn,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "For You", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/following", label: "Following", icon: UserCheck, auth: true },
  { href: "/friends", label: "Friends", icon: Users, auth: true },
  { href: "/live", label: "LIVE", icon: Radio },
  { href: "/messages", label: "Messages", icon: MessageSquare, auth: true },
  { href: "/activity", label: "Activity", icon: Bell, auth: true },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { isAuthenticated, user } = useAuthStore();

  return (
    <aside className="fixed left-0 top-0 h-full w-[240px] bg-black border-r border-white/10 flex flex-col z-40 overflow-y-auto">
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 px-4 py-5">
        <div className="flex items-center">
          <svg width="118" height="32" viewBox="0 0 118 32" fill="none">
            <text x="0" y="26" fill="white" fontSize="24" fontWeight="bold" fontFamily="Arial, sans-serif">
              🎵 TikTok
            </text>
          </svg>
        </div>
      </Link>

      {/* Search */}
      <div className="px-3 mb-2">
        <Link
          href="/explore"
          className="flex items-center gap-2 bg-white/5 rounded-full px-4 py-2.5 text-sm text-white/50 hover:bg-white/10 transition-colors"
        >
          <Compass size={18} />
          <span>Search</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-1 py-2">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          const href = item.auth && !isAuthenticated ? "/login" : item.href;
          return (
            <Link
              key={item.href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium transition-colors mx-1",
                isActive
                  ? "text-[#fe2c55] font-bold"
                  : "text-white hover:bg-white/5"
              )}
            >
              <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {/* Upload */}
        {isAuthenticated && (
          <Link
            href="/upload"
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium transition-colors mx-1",
              pathname === "/upload"
                ? "text-[#fe2c55] font-bold"
                : "text-white hover:bg-white/5"
            )}
          >
            <Upload size={22} />
            <span>Upload</span>
          </Link>
        )}

        {/* Profile */}
        {isAuthenticated && (
          <Link
            href={`/profile/${user?.username}`}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium transition-colors mx-1",
              pathname.startsWith("/profile")
                ? "text-[#fe2c55] font-bold"
                : "text-white hover:bg-white/5"
            )}
          >
            <User size={22} />
            <span>Profile</span>
          </Link>
        )}

        {/* More */}
        <button className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium text-white hover:bg-white/5 transition-colors mx-1 w-full">
          <MoreHorizontal size={22} />
          <span>More</span>
        </button>
      </nav>

      {/* Login prompt or Following accounts */}
      {!isAuthenticated ? (
        <div className="px-4 py-4 border-t border-white/10">
          <p className="text-sm text-white/60 mb-3">
            Log in to follow creators, like videos, and view comments.
          </p>
          <Link
            href="/login"
            className="flex items-center justify-center gap-2 w-full py-2.5 border border-[#fe2c55] text-[#fe2c55] rounded-md text-base font-semibold hover:bg-[#fe2c55]/10 transition-colors"
          >
            <LogIn size={18} />
            Log in
          </Link>
        </div>
      ) : (
        <div className="px-4 py-4 border-t border-white/10">
          <p className="text-sm font-semibold text-white mb-1">Following accounts</p>
          <p className="text-xs text-white/40">Accounts you follow will appear here</p>
        </div>
      )}

      {/* Footer */}
      <div className="px-4 py-3 text-xs text-white/30">
        <p>Company</p>
        <p>Program</p>
        <p>Terms & Policies</p>
        <p className="mt-2">© 2026 TikTok</p>
      </div>
    </aside>
  );
}
