"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { ThreadListItem } from "@/types";
import { MessageSquare, Trash2, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface ThreadCardProps {
  thread: ThreadListItem;
  onDelete?: (threadId: string) => void;
}

export function ThreadCard({ thread, onDelete }: ThreadCardProps) {
  const createdAt = new Date(thread.created_at);
  const timeAgo = formatDistanceToNow(createdAt, { addSuffix: true });

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onDelete?.(thread.thread_id);
  };

  return (
    <Link href={`/?thread=${thread.thread_id}`} className="group block">
      <div className="relative flex h-full flex-col rounded-xl border border-border/50 bg-card p-5 transition-all duration-200 hover:border-border hover:bg-muted/30 hover:shadow-lg hover:shadow-black/5">
        {/* Delete button */}
        <Button
          variant="secondary"
          size="icon"
          className="absolute right-3 top-3 h-8 w-8 opacity-0 transition-all group-hover:opacity-100 hover:bg-destructive hover:text-destructive-foreground"
          onClick={handleDelete}
        >
          <Trash2 className="h-4 w-4" />
        </Button>

        {/* Icon and title */}
        <div className="flex items-start gap-3 pr-8">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <MessageSquare className="h-5 w-5" />
          </div>
          <h3 className="line-clamp-2 flex-1 pt-1 text-sm font-medium leading-snug text-foreground">
            {thread.preview || "New conversation"}
          </h3>
        </div>

        {/* Timestamp */}
        <div className="mt-auto flex items-center gap-1.5 pt-4 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          <span>{timeAgo}</span>
        </div>
      </div>
    </Link>
  );
}
