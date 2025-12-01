"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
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
import { History, Plus, RefreshCw, Trash2, MessageSquarePlus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface HistorySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNewChat?: () => void;
}

export function HistorySheet({ open, onOpenChange, onNewChat }: HistorySheetProps) {
  const router = useRouter();
  const [deleteThreadId, setDeleteThreadId] = useState<string | null>(null);
  const { threads, isLoading, error, fetchThreads, deleteThread } = useThreads({
    autoFetch: open,
  });

  const handleRefresh = useCallback(() => {
    fetchThreads();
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

  const handleThreadSelect = useCallback(
    (threadId: string) => {
      router.push(`/?thread=${threadId}`);
      onOpenChange(false);
    },
    [router, onOpenChange]
  );

  const handleNewChat = useCallback(() => {
    onNewChat?.();
    onOpenChange(false);
  }, [onNewChat, onOpenChange]);

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="left" className="w-full sm:max-w-md p-0">
          <SheetHeader className="px-6 pt-6 pb-4 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-muted">
                  <History className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <SheetTitle>History</SheetTitle>
                  <SheetDescription>Your conversations</SheetDescription>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleRefresh}
                  disabled={isLoading}
                >
                  <RefreshCw
                    className={cn("h-4 w-4", isLoading && "animate-spin")}
                  />
                </Button>
                <Button variant="ghost" size="icon" onClick={handleNewChat}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </SheetHeader>

          <ScrollArea className="flex-1 h-[calc(100vh-120px)]">
            <div className="p-4 space-y-3">
              {isLoading ? (
                <div className="flex justify-center py-16">
                  <Loader />
                </div>
              ) : error ? (
                <div className="flex flex-col items-center justify-center gap-4 py-12">
                  <p className="text-muted-foreground text-sm">
                    Failed to load conversations
                  </p>
                  <Button variant="outline" size="sm" onClick={handleRefresh}>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Try again
                  </Button>
                </div>
              ) : threads.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-4 py-12 px-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                    <MessageSquarePlus className="h-7 w-7 text-muted-foreground" />
                  </div>
                  <div className="text-center">
                    <p className="font-medium text-sm">No conversations yet</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Start a new chat to see your history here.
                    </p>
                  </div>
                  <Button size="sm" onClick={handleNewChat}>
                    <Plus className="mr-2 h-4 w-4" />
                    New Chat
                  </Button>
                </div>
              ) : (
                threads.map((thread) => (
                  <div
                    key={thread.thread_id}
                    onClick={() => handleThreadSelect(thread.thread_id)}
                    className="cursor-pointer"
                  >
                    <ThreadCard
                      thread={thread}
                      onDelete={handleDeleteClick}
                      compact
                    />
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Delete confirmation dialog */}
      <AlertDialog
        open={!!deleteThreadId}
        onOpenChange={(open) => !open && setDeleteThreadId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone.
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
    </>
  );
}

// History trigger button component
interface HistoryButtonProps {
  onClick: () => void;
  className?: string;
}

export function HistoryButton({ onClick, className }: HistoryButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={onClick}
      className={cn(
        "fixed left-4 top-1/2 -translate-y-1/2 z-40",
        "h-10 w-10 rounded-xl",
        "bg-background/80 backdrop-blur-sm border border-border/50",
        "shadow-sm hover:shadow-md transition-all duration-200",
        "hover:scale-105",
        className
      )}
    >
      <History className="h-5 w-5" />
    </Button>
  );
}
