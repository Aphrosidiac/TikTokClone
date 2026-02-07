"use client";

import { Radio } from "lucide-react";

export default function LivePage() {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-black text-white">
      <Radio size={64} className="text-white/20 mb-4" />
      <h2 className="text-xl font-bold mb-2">LIVE</h2>
      <p className="text-white/40 text-sm">Live streams will appear here</p>
    </div>
  );
}
