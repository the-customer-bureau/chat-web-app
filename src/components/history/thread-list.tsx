"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ThreadCard } from "./thread-card";
import { useThreads } from "@/hooks/use-threads";
import { Loader } from "@/components/ai-elements/loader";
import { Search, RefreshCw, MessageSquarePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

export function ThreadList() {
  const [searchQuery, setSearchQuery] = useState("");
  const { threads, isLoading, error, fetchThreads, searchThreads, deleteThread, deleteAllThreads } =
    useThreads({ autoFetch: true });

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      await searchThreads(searchQuery);
    } else {
      await fetchThreads();
    }
  };

  const handleDelete = async (threadId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );
    if (confirmed) {
      const success = await deleteThread(threadId);
      if (success) {
        toast.success("Conversation deleted");
      } else {
        toast.error("Failed to delete conversation");
      }
    }
  };

  const handleRefresh = () => {
    setSearchQuery("");
    fetchThreads();
  };

  const handleDeleteAll = async () => {
    if (threads.length === 0) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete all ${threads.length} conversation${threads.length === 1 ? "" : "s"}? This cannot be undone.`
    );
    if (confirmed) {
      const success = await deleteAllThreads();
      if (success) {
        toast.success("All conversations deleted");
      } else {
        toast.error("Failed to delete conversations");
      }
    }
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-12">
        <p className="text-muted-foreground">Failed to load conversations</p>
        <Button variant="outline" onClick={handleRefresh}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search and actions */}
      <div className="flex items-center gap-4">
        <form onSubmit={handleSearch} className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>
        <Button variant="outline" size="icon" onClick={handleRefresh}>
          <RefreshCw className="h-4 w-4" />
        </Button>
        {threads.length > 0 && (
          <Button variant="outline" size="icon" onClick={handleDeleteAll} title="Delete all conversations">
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Thread list */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader />
        </div>
      ) : threads.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 py-12">
          <MessageSquarePlus className="h-12 w-12 text-muted-foreground" />
          <div className="text-center">
            <p className="font-medium">No conversations yet</p>
            <p className="text-sm text-muted-foreground">
              Start a new chat to see your conversation history here.
            </p>
          </div>
          <Link href="/">
            <Button>
              <MessageSquarePlus className="mr-2 h-4 w-4" />
              New Chat
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {threads.map((thread) => (
            <ThreadCard
              key={thread.thread_id}
              thread={thread}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
