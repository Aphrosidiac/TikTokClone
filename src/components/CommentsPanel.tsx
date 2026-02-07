"use client";

import { useState, useEffect, useRef } from "react";
import { X, Heart, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore } from "@/lib/store";
import { formatCount, timeAgo } from "@/lib/utils";
import type { Comment } from "@/lib/types";

interface CommentsPanelProps {
  videoId: string;
  onClose: () => void;
  onCommentAdded: () => void;
}

export default function CommentsPanel({ videoId, onClose, onCommentAdded }: CommentsPanelProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { user, isAuthenticated } = useAuthStore();
  const supabase = createClient();

  useEffect(() => {
    fetchComments();
  }, [videoId]);

  const fetchComments = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("comments")
      .select("*, profile:profiles(*)")
      .eq("video_id", videoId)
      .order("created_at", { ascending: false });

    if (data) {
      let commentsWithLikes = data as Comment[];
      if (user) {
        const { data: likedComments } = await supabase
          .from("comment_likes")
          .select("comment_id")
          .eq("user_id", user.id)
          .in("comment_id", data.map((c: Comment) => c.id));

        const likedIds = new Set(likedComments?.map((l: { comment_id: string }) => l.comment_id) || []);
        commentsWithLikes = commentsWithLikes.map((c) => ({
          ...c,
          is_liked: likedIds.has(c.id),
        }));
      }
      setComments(commentsWithLikes);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !isAuthenticated || !user || submitting) return;

    setSubmitting(true);
    const { data, error } = await supabase
      .from("comments")
      .insert({
        video_id: videoId,
        user_id: user.id,
        content: newComment.trim(),
      })
      .select("*, profile:profiles(*)")
      .single();

    if (!error && data) {
      setComments((prev) => [data as Comment, ...prev]);
      setNewComment("");
      onCommentAdded();
      await supabase.rpc("increment_count", {
        table_name: "videos",
        column_name: "comments_count",
        row_id: videoId,
        amount: 1,
      });
    }
    setSubmitting(false);
  };

  const handleLikeComment = async (comment: Comment) => {
    if (!isAuthenticated || !user) return;
    const newLiked = !comment.is_liked;

    setComments((prev) =>
      prev.map((c) =>
        c.id === comment.id
          ? { ...c, is_liked: newLiked, likes_count: c.likes_count + (newLiked ? 1 : -1) }
          : c
      )
    );

    if (newLiked) {
      await supabase.from("comment_likes").insert({ user_id: user.id, comment_id: comment.id });
    } else {
      await supabase.from("comment_likes").delete().match({ user_id: user.id, comment_id: comment.id });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50" />
      <div
        className="relative w-full max-w-[500px] h-[60vh] bg-[#1e1e1e] rounded-t-2xl flex flex-col animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <span className="text-white font-semibold text-base">
            {comments.length} comments
          </span>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition-colors">
            <X size={20} className="text-white" />
          </button>
        </div>

        {/* Comments list */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            </div>
          ) : comments.length === 0 ? (
            <div className="flex items-center justify-center h-full text-white/40 text-sm">
              No comments yet. Be the first!
            </div>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="flex gap-3">
                <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 bg-gray-600">
                  {comment.profile?.avatar_url ? (
                    <img
                      src={comment.profile.avatar_url}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white text-sm font-bold">
                      {(comment.profile?.username || "U")[0].toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white/60 text-xs font-semibold">
                    {comment.profile?.username || "user"}
                  </p>
                  <p className="text-white text-sm mt-0.5 break-words">{comment.content}</p>
                  <div className="flex items-center gap-4 mt-1">
                    <span className="text-white/40 text-xs">{timeAgo(comment.created_at)}</span>
                    <button className="text-white/40 text-xs hover:text-white/60">Reply</button>
                  </div>
                </div>
                <button
                  onClick={() => handleLikeComment(comment)}
                  className="flex flex-col items-center gap-0.5 flex-shrink-0 pt-2"
                >
                  <Heart
                    size={16}
                    className={
                      comment.is_liked
                        ? "fill-[#fe2c55] text-[#fe2c55]"
                        : "text-white/40 hover:text-white/60"
                    }
                  />
                  <span className="text-white/40 text-[10px]">
                    {comment.likes_count > 0 ? formatCount(comment.likes_count) : ""}
                  </span>
                </button>
              </div>
            ))
          )}
        </div>

        {/* Comment input */}
        <div className="px-4 py-3 border-t border-white/10">
          {isAuthenticated ? (
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 bg-white/10 rounded-full px-4 py-2.5 text-sm text-white placeholder-white/40 outline-none focus:bg-white/15 transition-colors"
                maxLength={500}
              />
              <button
                type="submit"
                disabled={!newComment.trim() || submitting}
                className="p-2.5 rounded-full bg-[#fe2c55] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#fe2c55]/80 transition-colors"
              >
                <Send size={18} className="text-white" />
              </button>
            </form>
          ) : (
            <p className="text-center text-white/40 text-sm">
              <a href="/login" className="text-[#fe2c55] hover:underline">Log in</a> to comment
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
