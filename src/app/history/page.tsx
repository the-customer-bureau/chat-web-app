"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageToolbar } from "@/components/layout/page-toolbar";
import { ThreadCard } from "@/components/history/thread-card";
import { useThreads } from "@/hooks/use-threads";
import { Loader } from "@/components/ai-elements/loader";
import { Input } from "@/components/ui/input";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ChevronLeft,
  Plus,
  RefreshCw,
  Trash2,
  MessageSquarePlus,
  Search,
  HelpCircle,
  X,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function HistoryPage() {
  const router = useRouter();
  const [deleteThreadId, setDeleteThreadId] = useState<string | null>(null);
  const [showDeleteAllDialog, setShowDeleteAllDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchSpinner, setShowSearchSpinner] = useState(false);
  const { threads, isLoading, isSearching, error, fetchThreads, searchThreads, deleteThread, deleteAllThreads } =
    useThreads({ autoFetch: true });

  // Only show spinner after 400ms delay to avoid flash for fast searches
  const spinnerDelayRef = useRef<NodeJS.Timeout | null>(null);
  useEffect(() => {
    if (isSearching) {
      spinnerDelayRef.current = setTimeout(() => {
        setShowSearchSpinner(true);
      }, 400);
    } else {
      if (spinnerDelayRef.current) {
        clearTimeout(spinnerDelayRef.current);
      }
      setShowSearchSpinner(false);
    }
    return () => {
      if (spinnerDelayRef.current) {
        clearTimeout(spinnerDelayRef.current);
      }
    };
  }, [isSearching]);

  const handleRefresh = useCallback(() => {
    setSearchQuery("");
    fetchThreads();
  }, [fetchThreads]);

  const handleSearch = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (searchQuery.trim()) {
        await searchThreads(searchQuery);
      } else {
        await fetchThreads();
      }
    },
    [searchQuery, searchThreads, fetchThreads]
  );

  // Debounce timer ref
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Clean up debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Search as you type with debounce
  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setSearchQuery(value);

      // Clear existing timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      // Debounce the search
      debounceTimerRef.current = setTimeout(() => {
        if (value.trim()) {
          searchThreads(value);
        } else {
          fetchThreads({ silent: true });
        }
      }, 300);
    },
    [searchThreads, fetchThreads]
  );

  // Clear search on Escape key
  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Escape" && searchQuery) {
        e.preventDefault();
        setSearchQuery("");
        fetchThreads();
      }
    },
    [searchQuery, fetchThreads]
  );

  // Clear search handler
  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
    fetchThreads({ silent: true });
  }, [fetchThreads]);

  const handleDeleteClick = useCallback((threadId: string) => {
    setDeleteThreadId(threadId);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteThreadId) return;
    const success = await deleteThread(deleteThreadId);
    if (success) {
      toast.success("Conversation deleted");
    } else {
      toast.error("Failed to delete conversation");
    }
    setDeleteThreadId(null);
  }, [deleteThreadId, deleteThread]);

  const handleDeleteAllClick = useCallback(() => {
    if (threads.length === 0) return;
    setShowDeleteAllDialog(true);
  }, [threads.length]);

  const handleDeleteAllConfirm = useCallback(async () => {
    const success = await deleteAllThreads();
    if (success) {
      toast.success("All conversations deleted");
    } else {
      toast.error("Failed to delete conversations");
    }
    setShowDeleteAllDialog(false);
  }, [deleteAllThreads]);

  const handleNewChat = useCallback(() => {
    router.push("/");
  }, [router]);

  // Build toolbar buttons - always show all buttons to prevent layout shift
  const toolbarButtons = [
    {
      icon: <ChevronLeft className="h-4 w-4" />,
      label: "Back",
      href: "/",
    },
    {
      icon: <Plus className="h-4 w-4" />,
      label: "New Chat",
      onClick: handleNewChat,
    },
    {
      icon: <RefreshCw className="h-4 w-4" />,
      label: "Refresh",
      onClick: handleRefresh,
    },
    {
      icon: <Trash2 className="h-4 w-4" />,
      label: "Delete All",
      onClick: handleDeleteAllClick,
      variant: "destructive" as const,
      disabled: threads.length === 0,
    },
    {
      icon: <HelpCircle className="h-4 w-4" />,
      label: "Help",
      href: "/help",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col pt-20">
      {/* Toolbar beneath nav */}
      <PageToolbar buttons={toolbarButtons} />

      <main className="flex-1 p-6">
        <div className="mx-auto max-w-5xl">
          {/* Search bar */}
          <form onSubmit={handleSearch} className="mb-6">
            <div className="flex gap-2">
              <div className="relative flex-1">
                {showSearchSpinner ? (
                  <Loader2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground animate-spin" />
                ) : (
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                )}
                <Input
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onKeyDown={handleSearchKeyDown}
                  className="pl-10 pr-10"
                  autoFocus
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button type="submit" variant="secondary">
                      Search
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Searches the first message of each conversation</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </form>

          {/* Content */}
          {isLoading ? (
            <div className="flex justify-center py-16">
              <Loader />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center gap-4 py-12">
              <p className="text-muted-foreground">Failed to load conversations</p>
              <Button variant="outline" onClick={handleRefresh}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Try again
              </Button>
            </div>
          ) : threads.length === 0 && searchQuery.trim() ? (
            <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border/50 py-16">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <div className="text-center">
                <p className="font-medium">No results found</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  No conversations match &quot;{searchQuery}&quot;
                </p>
              </div>
              <Button variant="outline" onClick={handleClearSearch}>
                Clear search
              </Button>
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
            <>
              {/* Thread count */}
              <p className="mb-4 text-sm text-muted-foreground">
                {threads.length} conversation{threads.length === 1 ? "" : "s"}
              </p>

              {/* Thread grid */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {threads.map((thread) => (
                  <ThreadCard
                    key={thread.thread_id}
                    thread={thread}
                    onDelete={handleDeleteClick}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </main>

      {/* Delete single thread dialog */}
      <AlertDialog
        open={!!deleteThreadId}
        onOpenChange={(open) => !open && setDeleteThreadId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this conversation? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete all threads dialog */}
      <AlertDialog open={showDeleteAllDialog} onOpenChange={setShowDeleteAllDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all conversations?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete all {threads.length} conversation
              {threads.length === 1 ? "" : "s"}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteAllConfirm}>Delete all</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
