"use client";

import { useState, useCallback, useEffect } from "react";
import type { ThreadListItem } from "@/types";

interface UseThreadsOptions {
  autoFetch?: boolean;
}

export function useThreads({ autoFetch = true }: UseThreadsOptions = {}) {
  const [threads, setThreads] = useState<ThreadListItem[]>([]);
  const [isLoading, setIsLoading] = useState(false); // Initial load only
  const [isSearching, setIsSearching] = useState(false); // Search/filter operations
  const [error, setError] = useState<string | null>(null);

  const fetchThreads = useCallback(async (options?: { silent?: boolean }) => {
    // Use silent mode for refreshes after initial load
    if (!options?.silent) {
      setIsLoading(true);
    }
    setIsSearching(true);
    setError(null);

    try {
      const response = await fetch("/api/threads");
      if (!response.ok) {
        throw new Error("Failed to fetch threads");
      }
      const data = await response.json();
      setThreads(data.threads || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
      setIsSearching(false);
    }
  }, []);

  const searchThreads = useCallback(async (query: string) => {
    // Don't show full loading state - keep current results visible
    setIsSearching(true);
    setError(null);

    try {
      const response = await fetch("/api/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "search", query }),
      });
      if (!response.ok) {
        throw new Error("Failed to search threads");
      }
      const data = await response.json();
      setThreads(data.threads || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsSearching(false);
    }
  }, []);

  const deleteThread = useCallback(async (threadId: string) => {
    try {
      const response = await fetch("/api/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", threadId }),
      });
      if (!response.ok) {
        throw new Error("Failed to delete thread");
      }
      // Remove from local state
      setThreads((prev) => prev.filter((t) => t.thread_id !== threadId));
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
      return false;
    }
  }, []);

  const deleteAllThreads = useCallback(async () => {
    try {
      const response = await fetch("/api/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "deleteAll" }),
      });
      if (!response.ok) {
        throw new Error("Failed to delete all threads");
      }
      // Clear local state
      setThreads([]);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
      return false;
    }
  }, []);

  const createThread = useCallback(async () => {
    try {
      const response = await fetch("/api/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create" }),
      });
      if (!response.ok) {
        throw new Error("Failed to create thread");
      }
      const data = await response.json();
      return data.thread;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
      return null;
    }
  }, []);

  const getThreadState = useCallback(async (threadId: string) => {
    try {
      const response = await fetch("/api/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "get", threadId }),
      });
      if (!response.ok) {
        throw new Error("Failed to get thread state");
      }
      const data = await response.json();
      return data.state;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
      return null;
    }
  }, []);

  useEffect(() => {
    if (autoFetch) {
      fetchThreads();
    }
  }, [autoFetch, fetchThreads]);

  return {
    threads,
    isLoading,
    isSearching,
    error,
    fetchThreads,
    searchThreads,
    deleteThread,
    deleteAllThreads,
    createThread,
    getThreadState,
  };
}
