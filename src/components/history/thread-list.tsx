"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ThreadCard } from "./thread-card";
import { useThreads } from "@/hooks/use-threads";
import { Loader } from "@/components/ai-elements/loader";
import { Search, RefreshCw, MessageSquarePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

export function ThreadList() {
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteThreadId, setDeleteThreadId] = useState<string | null>(null);
  const [showDeleteAllDialog, setShowDeleteAllDialog] = useState(false);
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

  const handleDeleteClick = (threadId: string) => {
    setDeleteThreadId(threadId);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteThreadId) return;
    const success = await deleteThread(deleteThreadId);
    if (success) {
      toast.success("Conversation deleted");
    } else {
      toast.error("Failed to delete conversation");
    }
    setDeleteThreadId(null);
  };

  const handleRefresh = () => {
    setSearchQuery("");
    fetchThreads();
  };

  const handleDeleteAllClick = () => {
    if (threads.length === 0) return;
    setShowDeleteAllDialog(true);
  };

  const handleDeleteAllConfirm = async () => {
    const success = await deleteAllThreads();
    if (success) {
      toast.success("All conversations deleted");
    } else {
      toast.error("Failed to delete conversations");
    }
    setShowDeleteAllDialog(false);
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
    <div className="space-y-8">
      {/* Search and actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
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
        <TooltipProvider>
          <div className="flex gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon" onClick={handleRefresh}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Refresh</p>
              </TooltipContent>
            </Tooltip>
            {threads.length > 0 && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleDeleteAllClick}
                    className="hover:!bg-destructive hover:!text-destructive-foreground hover:!border-destructive dark:hover:!bg-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Delete all</p>
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        </TooltipProvider>
      </div>

      {/* Thread count */}
      {!isLoading && threads.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {threads.length} conversation{threads.length === 1 ? "" : "s"}
        </p>
      )}

      {/* Thread list */}
      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader />
        </div>
      ) : threads.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border/50 py-16">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <MessageSquarePlus className="h-8 w-8 text-muted-foreground" />
          </div>
          <div className="text-center">
            <p className="font-medium">No conversations yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Start a new chat to see your conversation history here.
            </p>
          </div>
          <Link href="/">
            <Button className="mt-2">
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
              onDelete={handleDeleteClick}
            />
          ))}
        </div>
      )}

      {/* Delete single thread dialog */}
      <AlertDialog open={!!deleteThreadId} onOpenChange={(open) => !open && setDeleteThreadId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this conversation? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete all threads dialog */}
      <AlertDialog open={showDeleteAllDialog} onOpenChange={setShowDeleteAllDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all conversations?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete all {threads.length} conversation{threads.length === 1 ? "" : "s"}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteAllConfirm}>
              Delete all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
