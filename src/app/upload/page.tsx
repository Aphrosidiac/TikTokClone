"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Upload,
  X,
  Music,
  Hash,
  Globe,
  Lock,
  Users,
  CloudUpload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore } from "@/lib/store";
import { v4 as uuidv4 } from "uuid";
import { cn } from "@/lib/utils";

type Privacy = "public" | "friends" | "private";

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [musicName, setMusicName] = useState("");
  const [privacy, setPrivacy] = useState<Privacy>("public");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const supabase = createClient();

  const handleFileSelect = useCallback((selectedFile: File) => {
    if (!selectedFile.type.startsWith("video/")) {
      setError("Please select a video file");
      return;
    }

    if (selectedFile.size > 500 * 1024 * 1024) {
      setError("File size must be less than 500MB");
      return;
    }

    setError("");
    setFile(selectedFile);
    const url = URL.createObjectURL(selectedFile);
    setPreview(url);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) handleFileSelect(droppedFile);
    },
    [handleFileSelect]
  );

  const handleUpload = async () => {
    if (!file || !user || !isAuthenticated) return;
    setUploading(true);
    setUploadProgress(0);
    setError("");

    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/${uuidv4()}.${fileExt}`;

      // Upload video to Supabase Storage
      setUploadProgress(20);
      const { error: uploadError } = await supabase.storage
        .from("videos")
        .upload(fileName, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      setUploadProgress(70);

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("videos")
        .getPublicUrl(fileName);

      // Create video record
      const { error: dbError } = await supabase.from("videos").insert({
        user_id: user.id,
        video_url: urlData.publicUrl,
        caption: caption.trim(),
        music_name: musicName.trim() || null,
      });

      if (dbError) throw dbError;

      setUploadProgress(100);

      // Redirect to home
      setTimeout(() => {
        window.location.href = "/";
      }, 500);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Upload failed. Please try again.";
      setError(errorMessage);
      setUploading(false);
    }
  };

  const removeFile = () => {
    setFile(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-white text-xl font-bold mb-4">Log in to upload</h2>
          <a
            href="/login"
            className="inline-block bg-[#fe2c55] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[#fe2c55]/90 transition-colors"
          >
            Log in
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black overflow-y-auto">
      <div className="max-w-[900px] mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold text-white mb-8">Upload video</h1>

        <div className="flex gap-8">
          {/* Left: Upload area / Preview */}
          <div className="flex-shrink-0 w-[260px]">
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileSelect(f);
                e.target.value = "";
              }}
              className="hidden"
            />
            {!file ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                className={cn(
                  "w-full aspect-[9/16] rounded-lg border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-colors",
                  dragOver
                    ? "border-[#fe2c55] bg-[#fe2c55]/5"
                    : "border-white/20 hover:border-white/40 bg-white/5"
                )}
                onClick={() => fileInputRef.current?.click()}
              >
                <CloudUpload size={48} className="text-white/30 mb-4" />
                <p className="text-white font-semibold text-sm mb-1">
                  Select video to upload
                </p>
                <p className="text-white/40 text-xs mb-1">Or drag and drop</p>
                <div className="text-white/30 text-xs mt-4 space-y-1 text-center">
                  <p>MP4 or WebM</p>
                  <p>Up to 10 minutes</p>
                  <p>Less than 500 MB</p>
                </div>
                <div className="mt-6 bg-[#fe2c55] text-white px-6 py-2 rounded-md text-sm font-semibold">
                  Select file
                </div>
              </div>
            ) : (
              <div className="relative w-full aspect-[9/16] rounded-lg overflow-hidden bg-black">
                <video
                  src={preview || undefined}
                  className="w-full h-full object-cover"
                  controls
                  muted
                  autoPlay
                  loop
                />
                <button
                  onClick={removeFile}
                  className="absolute top-2 right-2 p-1.5 bg-black/60 rounded-full hover:bg-black/80 transition-colors"
                >
                  <X size={16} className="text-white" />
                </button>
              </div>
            )}
          </div>

          {/* Right: Form */}
          <div className="flex-1 space-y-6">
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-red-400 text-sm">
                {error}
              </div>
            )}

            {/* Caption */}
            <div>
              <label className="flex items-center gap-2 text-white font-semibold text-sm mb-2">
                <Hash size={16} />
                Caption
              </label>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write a caption... Add #hashtags to help people discover your video"
                maxLength={2200}
                rows={4}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 outline-none focus:border-white/30 transition-colors resize-none text-sm"
              />
              <p className="text-white/30 text-xs mt-1 text-right">
                {caption.length}/2200
              </p>
            </div>

            {/* Music */}
            <div>
              <label className="flex items-center gap-2 text-white font-semibold text-sm mb-2">
                <Music size={16} />
                Music name (optional)
              </label>
              <input
                type="text"
                value={musicName}
                onChange={(e) => setMusicName(e.target.value)}
                placeholder="Add music name"
                maxLength={100}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 outline-none focus:border-white/30 transition-colors text-sm"
              />
            </div>

            {/* Privacy */}
            <div>
              <label className="text-white font-semibold text-sm mb-3 block">
                Who can watch this video
              </label>
              <div className="flex gap-3">
                {[
                  { value: "public" as Privacy, label: "Everyone", icon: Globe },
                  { value: "friends" as Privacy, label: "Friends", icon: Users },
                  { value: "private" as Privacy, label: "Private", icon: Lock },
                ].map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    onClick={() => setPrivacy(value)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors border",
                      privacy === value
                        ? "bg-white/10 border-white/30 text-white"
                        : "bg-white/5 border-white/10 text-white/50 hover:bg-white/10"
                    )}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Upload progress */}
            {uploading && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-white/60">Uploading...</span>
                  <span className="text-white font-semibold">{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#fe2c55] rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <button
                onClick={() => router.back()}
                className="px-8 py-3 border border-white/20 text-white rounded-lg font-semibold hover:bg-white/5 transition-colors"
              >
                Discard
              </button>
              <button
                onClick={handleUpload}
                disabled={!file || uploading}
                className="flex items-center gap-2 px-8 py-3 bg-[#fe2c55] text-white rounded-lg font-semibold hover:bg-[#fe2c55]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Upload size={18} />
                {uploading ? "Uploading..." : "Post"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
