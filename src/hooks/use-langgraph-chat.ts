"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage, type FileUIPart } from "ai";
import { useCallback, useState, useEffect, useMemo, useRef } from "react";
import { nanoid } from "nanoid";

interface UseLangGraphChatOptions {
  initialThreadId?: string;
  initialMessages?: UIMessage[];
  onThreadCreated?: (threadId: string) => void;
}

// Branches state: maps user message ID to array of assistant responses
export type BranchesState = Record<string, UIMessage[]>;
// Track which branch is currently selected for each user message
export type BranchIndexState = Record<string, number>;

export function useLangGraphChat({
  initialThreadId,
  initialMessages = [],
  onThreadCreated,
}: UseLangGraphChatOptions = {}) {
  // Generate a stable chat ID - only use initialThreadId if provided at mount time
  // This prevents the chatId from changing when thread is created during conversation
  const chatIdRef = useRef<string>(initialThreadId || nanoid());

  // Update the ref only when loading a completely different thread (e.g., from history)
  // This happens when initialThreadId changes AND it's different from current threadId
  const [threadId, setThreadId] = useState<string | undefined>(initialThreadId);

  // Track if this is a "load existing thread" vs "continue current conversation"
  const isLoadingNewThread = useRef(false);

  // When initialThreadId changes to a different value (loading from history),
  // update the chatId to match
  useEffect(() => {
    if (initialThreadId && initialThreadId !== threadId && initialThreadId !== chatIdRef.current) {
      // Loading a different thread from history
      chatIdRef.current = initialThreadId;
      isLoadingNewThread.current = true;
    }
  }, [initialThreadId, threadId]);

  const chatId = chatIdRef.current;
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Separate state for showing the loading skeleton with minimum display time
  const [showLoadingSkeleton, setShowLoadingSkeleton] = useState(false);
  const loadingStartTimeRef = useRef<number>(0);
  const loadingHideRequestedRef = useRef<boolean>(false);
  const MINIMUM_LOADING_TIME = 500; // ms

  // Helper to show loading skeleton
  const showLoading = useCallback(() => {
    loadingStartTimeRef.current = Date.now();
    loadingHideRequestedRef.current = false;
    setShowLoadingSkeleton(true);
  }, []);

  // Helper to hide loading skeleton with minimum display time
  const hideLoading = useCallback(() => {
    if (loadingHideRequestedRef.current) return;
    loadingHideRequestedRef.current = true;

    const elapsed = Date.now() - loadingStartTimeRef.current;
    const remaining = MINIMUM_LOADING_TIME - elapsed;
    if (remaining > 0) {
      setTimeout(() => setShowLoadingSkeleton(false), remaining);
    } else {
      setShowLoadingSkeleton(false);
    }
  }, []);

  // Helper to set regenerating state and skeleton visibility
  const setIsRegeneratingWithMinTime = useCallback((value: boolean) => {
    setIsRegenerating(value);
    if (value) {
      showLoading();
    } else {
      hideLoading();
    }
  }, [showLoading, hideLoading]);

  // Helper to set editing state and skeleton visibility
  const setIsEditingWithMinTime = useCallback((value: boolean) => {
    setIsEditing(value);
    if (value) {
      showLoading();
    } else {
      hideLoading();
    }
  }, [showLoading, hideLoading]);

  // Branching state: stores alternative responses for each user message (assistant branches)
  const [branches, setBranches] = useState<BranchesState>({});
  const [branchIndices, setBranchIndices] = useState<BranchIndexState>({});

  // Ref to access branches without stale closure issues
  const branchesRef = useRef<BranchesState>({});
  useEffect(() => {
    branchesRef.current = branches;
  }, [branches]);

  // Human message branches: tracks different versions of user messages
  // Key is the "position" (index of human message in conversation), value is array of message versions
  const [humanBranches, setHumanBranches] = useState<BranchesState>({});
  const [humanBranchIndices, setHumanBranchIndices] = useState<BranchIndexState>({});

  // Ref to access humanBranches without stale closure issues
  const humanBranchesRef = useRef<BranchesState>({});
  useEffect(() => {
    humanBranchesRef.current = humanBranches;
  }, [humanBranches]);

  // Sync threadId state when initialThreadId prop changes
  useEffect(() => {
    setThreadId(initialThreadId);
  }, [initialThreadId]);

  // Use ref to access threadId in transport without causing recreations
  const langGraphThreadIdRef = useRef(threadId);
  useEffect(() => {
    langGraphThreadIdRef.current = threadId;
  }, [threadId]);

  // Refs to avoid stale closures in transport
  const onThreadCreatedRef = useRef(onThreadCreated);
  useEffect(() => {
    onThreadCreatedRef.current = onThreadCreated;
  }, [onThreadCreated]);

  // Ref to capture threadId from response header
  const setThreadIdRef = useRef((newThreadId: string) => {
    setThreadId(newThreadId);
    onThreadCreatedRef.current?.(newThreadId);
  });

  // Custom fetch that captures X-Thread-Id header
  const customFetch = useCallback(async (url: RequestInfo | URL, init?: RequestInit) => {
    const response = await fetch(url, init);

    // Capture thread ID from response header
    const responseThreadId = response.headers.get("X-Thread-Id");
    if (responseThreadId && responseThreadId !== langGraphThreadIdRef.current) {
      setThreadIdRef.current(responseThreadId);
    }

    return response;
  }, []);

  // Memoize transport to prevent recreation on every render
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        fetch: customFetch,
        prepareSendMessagesRequest: ({ messages, body, headers, credentials, api }) => {
          // Get the last user message
          const lastMessage = messages[messages.length - 1];
          const text =
            lastMessage?.parts
              ?.filter((p): p is { type: "text"; text: string } => p.type === "text")
              .map((p) => p.text)
              .join("") || "";

          // Get file parts
          const fileParts = lastMessage?.parts?.filter(
            (p): p is FileUIPart => p.type === "file"
          );

          return {
            body: {
              ...body,
              threadId: langGraphThreadIdRef.current,
              message: {
                text,
                files: fileParts?.map((f) => ({
                  url: f.url,
                  mediaType: f.mediaType,
                  filename: f.filename,
                })),
              },
            },
            headers,
            credentials,
            api,
          };
        },
      }),
    [customFetch]
  );

  // Use thread-based chat ID for proper session management
  // When switching threads, the ID changes and useChat loads the correct session
  const chat = useChat({
    id: chatId,
    messages: initialMessages, // In AI SDK V5+, use 'messages' instead of 'initialMessages'
    transport,
    onError: (error) => {
      console.error("[LangGraph Chat] Error:", error);
    },
  });

  // Update messages when initialMessages prop changes (for loading thread history)
  useEffect(() => {
    if (initialMessages.length > 0 && chat.setMessages) {
      chat.setMessages(initialMessages);
    }
  }, [initialMessages, chat.setMessages]);

  const startNewChat = useCallback(() => {
    setThreadId(undefined);
    // Clear messages
    chat.setMessages([]);
    // Clear branches
    branchesRef.current = {};
    setBranches({});
    setBranchIndices({});
    humanBranchesRef.current = {};
    setHumanBranches({});
    setHumanBranchIndices({});
    // Generate new chat ID for fresh session
    chatIdRef.current = nanoid();
  }, [chat]);

  const loadThread = useCallback((newThreadId: string, messages: UIMessage[] = []) => {
    setThreadId(newThreadId);
    // Note: To properly reload messages, we'd need to reinitialize the hook
    // This is a simplified version
  }, []);

  // Helper to find the user message ID that precedes an assistant message
  const findPrecedingUserMessageId = useCallback((messages: UIMessage[], assistantIndex: number): string | undefined => {
    for (let i = assistantIndex - 1; i >= 0; i--) {
      if (messages[i].role === "user") {
        return messages[i].id;
      }
    }
    return undefined;
  }, []);

  // Regenerate the last assistant message using LangGraph checkpoints
  const regenerate = useCallback(async () => {
    const { messages, setMessages } = chat;

    if (messages.length < 2) {
      console.log("Cannot regenerate: need at least one user message and one assistant response");
      return;
    }

    if (!threadId) {
      console.log("Cannot regenerate: no thread ID");
      return;
    }

    // Find the last user message and assistant message
    let lastUserMessageIndex = -1;
    let lastAssistantIndex = -1;

    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant" && lastAssistantIndex === -1) {
        lastAssistantIndex = i;
      }
      if (messages[i].role === "user" && lastUserMessageIndex === -1) {
        lastUserMessageIndex = i;
      }
      if (lastUserMessageIndex !== -1 && lastAssistantIndex !== -1) break;
    }

    if (lastUserMessageIndex === -1 || lastAssistantIndex === -1) {
      console.log("Cannot regenerate: missing user or assistant message");
      return;
    }

    const lastUserMessage = messages[lastUserMessageIndex];
    const lastAssistantMessage = messages[lastAssistantIndex];
    const userMessageId = lastUserMessage.id;

    // Save the current assistant response as a branch (if not already saved)
    const existingBranches = branches[userMessageId] || [];
    const originalAlreadySaved = existingBranches.some(b => b.id === lastAssistantMessage.id);

    if (!originalAlreadySaved) {
      setBranches(prev => {
        const prevBranches = prev[userMessageId] || [];
        return {
          ...prev,
          [userMessageId]: [...prevBranches, lastAssistantMessage],
        };
      });
    }

    // IMPORTANT: First remove the assistant message, then show loading skeleton
    // This ensures the skeleton appears in place of the removed message
    const newMessages = messages.slice(0, lastAssistantIndex);
    setMessages(newMessages);

    // Show loading state AFTER removing message so skeleton replaces it
    setIsRegeneratingWithMinTime(true);

    // Give React a chance to render the loading state before continuing with async work
    // This ensures the skeleton is visible to the user
    await new Promise(resolve => setTimeout(resolve, 0));

    try {
      // Fetch checkpoint history to find the checkpoint before the AI response
      const historyResponse = await fetch(`/api/threads/${threadId}/history?limit=10`);
      if (!historyResponse.ok) {
        throw new Error("Failed to fetch checkpoint history");
      }
      const { history } = await historyResponse.json();

      // Find checkpoint where the last message is from the user (before AI responded)
      // Checkpoints are ordered newest first, so we look for one with user as last message
      let targetCheckpointId: string | null = null;
      for (const checkpoint of history) {
        const checkpointMessages = checkpoint.values?.messages || [];
        if (checkpointMessages.length > 0) {
          const lastMsg = checkpointMessages[checkpointMessages.length - 1];
          if (lastMsg.type === "human") {
            targetCheckpointId = checkpoint.checkpoint_id;
            break;
          }
        }
      }

      if (!targetCheckpointId) {
        console.error("Could not find suitable checkpoint for regeneration");
        setIsRegeneratingWithMinTime(false);
        return;
      }

      // Note: assistant message already removed above, newMessages already set

      // Call regenerate API with the checkpoint
      const response = await fetch("/api/chat/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId,
          checkpointId: targetCheckpointId,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error("Regenerate request failed");
      }

      // Process the stream
      const newMessageId = nanoid();
      let accumulatedText = "";

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || ""; // Keep incomplete line in buffer

        for (const line of lines) {
          if (!line.trim()) continue;

          // SSE format: "data: {...json...}" or "data: [DONE]"
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6); // Remove "data: " prefix
          if (jsonStr === "[DONE]") continue;

          try {
            const parsed = JSON.parse(jsonStr);

            if (parsed.type === "text-delta" && parsed.delta) {
              // Hide skeleton once text starts streaming
              if (accumulatedText === "") {
                setIsRegeneratingWithMinTime(false);
              }

              accumulatedText += parsed.delta;

              // Update messages with accumulated text
              setMessages([
                ...newMessages,
                {
                  id: newMessageId,
                  role: "assistant" as const,
                  parts: [{ type: "text" as const, text: accumulatedText }],
                },
              ]);
            }
          } catch {
            // Skip unparseable lines
          }
        }
      }

      // Add the new response to branches
      const newAssistantMessage: UIMessage = {
        id: newMessageId,
        role: "assistant",
        parts: [{ type: "text", text: accumulatedText }],
      };

      setBranches(prev => {
        const prevBranches = prev[userMessageId] || [];
        return {
          ...prev,
          [userMessageId]: [...prevBranches, newAssistantMessage],
        };
      });

      // Update branch index to point to the new response
      // Calculate the correct index based on what we added:
      // - If original was already saved: we only added 1 new message, so index = existingBranches.length
      // - If original wasn't saved: we added 2 messages (original + new), so index = existingBranches.length + 1
      const newBranchIndex = originalAlreadySaved
        ? existingBranches.length
        : existingBranches.length + 1;

      setBranchIndices(prev => ({
        ...prev,
        [userMessageId]: newBranchIndex,
      }));

    } catch (error) {
      console.error("Regenerate error:", error);
    } finally {
      setIsRegeneratingWithMinTime(false);
    }
  }, [chat, threadId, branches, setIsRegeneratingWithMinTime]);

  // Select a specific branch for a user message
  const selectBranch = useCallback((userMessageId: string, branchIndex: number) => {
    // Use ref to get current branches to avoid stale closure issues
    const branchMessages = branchesRef.current[userMessageId];
    if (!branchMessages || branchIndex >= branchMessages.length) {
      return;
    }

    setBranchIndices(prev => ({
      ...prev,
      [userMessageId]: branchIndex,
    }));

    // Update the displayed message to show the selected branch
    const { messages, setMessages } = chat;
    const newMessages = messages.map((msg, idx) => {
      // Find if this is an assistant message following the user message
      if (msg.role === "assistant") {
        const precedingUserId = findPrecedingUserMessageId(messages, idx);
        if (precedingUserId === userMessageId) {
          return branchMessages[branchIndex];
        }
      }
      return msg;
    });

    setMessages(newMessages);
  }, [chat, findPrecedingUserMessageId]);

  // Get branches for a specific user message
  const getBranches = useCallback((userMessageId: string) => {
    return branches[userMessageId] || [];
  }, [branches]);

  // Get current branch index for a user message
  const getBranchIndex = useCallback((userMessageId: string) => {
    return branchIndices[userMessageId] || 0;
  }, [branchIndices]);

  // Load branches from checkpoint history when loading a thread
  const loadBranchesFromHistory = useCallback(async (loadThreadId: string) => {
    try {
      const response = await fetch(`/api/threads/${loadThreadId}/history?limit=50`);
      if (!response.ok) return;

      const { history } = await response.json();
      if (!history || history.length === 0) return;

      // History is returned newest-first; work oldest-first so branch arrays match conversation order
      const chronologicalHistory = [...history].reverse();

      // Group checkpoints by human message count AND the content of the human message at that position
      // This ensures AI responses are only grouped with their specific human message variant
      const checkpointsByHumanKey: Record<string, Array<{
        checkpointId: string;
        messages: Array<{ type: string; content: string; id?: string }>;
        humanContent: string;
      }>> = {};

      for (const checkpoint of chronologicalHistory) {
        const messages = checkpoint.values?.messages || [];
        const humanMessages = messages.filter((m: { type: string }) => m.type === "human");
        const humanCount = humanMessages.length;

        if (humanCount === 0) continue;

        // Get the content of the last human message to use as part of the grouping key
        const lastHumanMsg = humanMessages[humanCount - 1];
        const humanContent = typeof lastHumanMsg.content === "string"
          ? lastHumanMsg.content
          : JSON.stringify(lastHumanMsg.content);

        // Create a key that combines position AND content
        const groupKey = `${humanCount}::${humanContent}`;

        if (!checkpointsByHumanKey[groupKey]) {
          checkpointsByHumanKey[groupKey] = [];
        }
        checkpointsByHumanKey[groupKey].push({
          checkpointId: checkpoint.checkpoint_id,
          messages,
          humanContent,
        });
      }

      // Also track unique human messages at each position for human branching
      const humanMessagesByPosition: Record<number, Set<string>> = {};
      const latestHumanContentByPosition: Record<number, string> = {};
      for (const checkpoint of chronologicalHistory) {
        const messages = checkpoint.values?.messages || [];
        const humanMessages = messages.filter((m: { type: string }) => m.type === "human");

        humanMessages.forEach((msg: { content: string | object }, index: number) => {
          const position = index + 1;
          const content = typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content);

          if (!humanMessagesByPosition[position]) {
            humanMessagesByPosition[position] = new Set();
          }
          humanMessagesByPosition[position].add(content);
          latestHumanContentByPosition[position] = content;
        });
      }

      // Find AI branches (multiple checkpoints with same human message = regenerations)
      const newBranches: BranchesState = {};
      const newBranchIndices: BranchIndexState = {};

      for (const [groupKey, checkpoints] of Object.entries(checkpointsByHumanKey)) {
        if (checkpoints.length <= 1) continue;

        const humanCount = parseInt(groupKey.split("::")[0], 10);
        const positionKey = `human-${humanCount}`;

        // Use the latest checkpoint for stable user message IDs (matches the currently displayed run)
        const latestCheckpoint = checkpoints[checkpoints.length - 1];
        const humanMessages = latestCheckpoint.messages.filter((m: { type: string }) => m.type === "human");
        const lastHumanMsg = humanMessages[humanMessages.length - 1];
        const userMessageId = lastHumanMsg.id || positionKey;

        // Track the latest AI response content so we can set the correct active index
        const latestAiMessages = latestCheckpoint.messages.filter((m: { type: string }) => m.type === "ai");
        const latestAiMsg = latestAiMessages[latestAiMessages.length - 1];
        const latestAiContent = latestAiMsg
          ? (typeof latestAiMsg.content === "string"
              ? latestAiMsg.content
              : JSON.stringify(latestAiMsg.content))
          : null;

        // Extract unique AI responses from each checkpoint as branches
        const branchResponses: UIMessage[] = [];
        const seenAiContents = new Set<string>();

        for (const cp of checkpoints) {
          const aiMessages = cp.messages.filter((m: { type: string }) => m.type === "ai");
          if (aiMessages.length === 0) continue;

          const lastAiMsg = aiMessages[aiMessages.length - 1];
          const content = typeof lastAiMsg.content === "string"
            ? lastAiMsg.content
            : JSON.stringify(lastAiMsg.content);

          // Skip duplicates
          if (seenAiContents.has(content)) continue;
          seenAiContents.add(content);

          branchResponses.push({
            id: lastAiMsg.id || `ai-${cp.checkpointId}`,
            role: "assistant",
            parts: [{ type: "text", text: content }],
          });
        }

        if (branchResponses.length > 1) {
          newBranches[userMessageId] = branchResponses;

          if (latestAiContent) {
            const matchingIndex = branchResponses.findIndex(branch =>
              branch.parts.some(
                (p): p is { type: "text"; text: string } => p.type === "text" && p.text === latestAiContent
              )
            );
            newBranchIndices[userMessageId] = matchingIndex >= 0 ? matchingIndex : branchResponses.length - 1;
          } else {
            newBranchIndices[userMessageId] = branchResponses.length - 1;
          }
        }
      }

      // Find human message branches (different human messages at the same position)
      const newHumanBranches: BranchesState = {};
      const newHumanIndices: BranchIndexState = {};

      for (const [positionStr, contents] of Object.entries(humanMessagesByPosition)) {
        if (contents.size <= 1) continue;

        const position = parseInt(positionStr, 10);
        const positionKey = `human-${position}`;

        const humanBranchResponses: UIMessage[] = [];
        const orderedContents = Array.from(contents);
        orderedContents.forEach(content => {
          humanBranchResponses.push({
            id: `human-${position}-${content.slice(0, 20)}`,
            role: "user",
            parts: [{ type: "text", text: content }],
          });
        });

        newHumanBranches[positionKey] = humanBranchResponses;

        const latestContentForPosition = latestHumanContentByPosition[position];
        if (latestContentForPosition) {
          const matchingIndex = humanBranchResponses.findIndex(branch =>
            branch.parts.some(
              (p): p is { type: "text"; text: string } => p.type === "text" && p.text === latestContentForPosition
            )
          );
          newHumanIndices[positionKey] = matchingIndex >= 0 ? matchingIndex : humanBranchResponses.length - 1;
        } else {
          newHumanIndices[positionKey] = humanBranchResponses.length - 1;
        }
      }

      if (Object.keys(newBranches).length > 0) {
        // Update ref synchronously so callbacks can use it immediately
        branchesRef.current = newBranches;
        setBranches(newBranches);
        // Set indices to show the branch that matches the latest checkpoint
        setBranchIndices(newBranchIndices);
      }

      if (Object.keys(newHumanBranches).length > 0) {
        // Update ref synchronously so callbacks can use it immediately
        humanBranchesRef.current = newHumanBranches;
        setHumanBranches(newHumanBranches);
        // Set indices to show the branch that matches the latest checkpoint
        setHumanBranchIndices(newHumanIndices);
      }
    } catch (error) {
      console.error("Failed to load branches from history:", error);
    }
  }, []);

  // Edit a user message and re-submit (creates a branch)
  const editMessage = useCallback(async (messageId: string, newText: string) => {
    const { messages, setMessages } = chat;

    // Find the message being edited
    const messageIndex = messages.findIndex(m => m.id === messageId);
    if (messageIndex === -1) {
      console.error("Message not found:", messageId);
      return;
    }

    const message = messages[messageIndex];
    if (message.role !== "user") {
      console.error("Can only edit user messages");
      return;
    }

    // Calculate the position key for this human message (which human message is it in order)
    const humanMessagePosition = messages.slice(0, messageIndex + 1).filter(m => m.role === "user").length;
    const positionKey = `human-${humanMessagePosition}`;

    // Save the original user message as a branch (if not already saved)
    const existingHumanBranches = humanBranches[positionKey] || [];
    const originalHumanAlreadySaved = existingHumanBranches.some(b => b.id === message.id);

    if (!originalHumanAlreadySaved) {
      setHumanBranches(prev => {
        const prevBranches = prev[positionKey] || [];
        const newState = {
          ...prev,
          [positionKey]: [...prevBranches, message],
        };
        humanBranchesRef.current = newState;
        return newState;
      });
    }

    // Truncate messages and show loading state BEFORE async operations
    // This ensures the skeleton is visible immediately when user saves edit
    const truncatedMessages = messages.slice(0, messageIndex);
    setMessages(truncatedMessages);
    setIsEditingWithMinTime(true);

    // Give React a chance to render the loading state
    await new Promise(resolve => setTimeout(resolve, 0));

    // Find checkpoint to restore to (before this user message)
    if (threadId) {
      try {
        const historyResponse = await fetch(`/api/threads/${threadId}/history?limit=20`);
        if (historyResponse.ok) {
          const { history } = await historyResponse.json();

          // Count how many human messages come before the one we're editing
          const humanMessagesBefore = messages.slice(0, messageIndex).filter(m => m.role === "user").length;

          // Find checkpoint with that many human messages
          let targetCheckpointId: string | null = null;
          for (const checkpoint of history) {
            const checkpointMessages = checkpoint.values?.messages || [];
            const humanCount = checkpointMessages.filter((m: { type: string }) => m.type === "human").length;
            if (humanCount === humanMessagesBefore) {
              targetCheckpointId = checkpoint.checkpoint_id;
              break;
            }
          }

          if (targetCheckpointId) {
            // Note: messages already truncated above

            // Send the edited message with the checkpoint
            const response = await fetch("/api/chat", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                threadId,
                checkpointId: targetCheckpointId,
                message: { text: newText },
              }),
            });

            if (!response.ok || !response.body) {
              setIsEditingWithMinTime(false);
              throw new Error("Edit request failed");
            }

            // Capture thread ID from response if present
            const responseThreadId = response.headers.get("X-Thread-Id");
            if (responseThreadId) {
              setThreadId(responseThreadId);
            }

            // Add the edited user message
            const newUserMessageId = nanoid();
            const newUserMessage: UIMessage = {
              id: newUserMessageId,
              role: "user",
              parts: [{ type: "text", text: newText }],
            };

            // Add the new user message to human branches
            setHumanBranches(prev => {
              const prevBranches = prev[positionKey] || [];
              const newState = {
                ...prev,
                [positionKey]: [...prevBranches, newUserMessage],
              };
              humanBranchesRef.current = newState;
              return newState;
            });

            // Update branch index to point to the new version
            // Calculate the correct index based on what we added:
            // - If original was already saved: we only added 1 new message, so index = existingHumanBranches.length
            // - If original wasn't saved: we added 2 messages (original + new), so index = existingHumanBranches.length + 1
            const newHumanBranchIndex = originalHumanAlreadySaved
              ? existingHumanBranches.length
              : existingHumanBranches.length + 1;

            setHumanBranchIndices(prev => ({
              ...prev,
              [positionKey]: newHumanBranchIndex,
            }));

            // Process the stream
            const newAssistantMessageId = nanoid();
            let accumulatedText = "";

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = "";

            // Add user message immediately
            setMessages([...truncatedMessages, newUserMessage]);

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;

              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split("\n");
              buffer = lines.pop() || "";

              for (const line of lines) {
                if (!line.trim()) continue;
                if (!line.startsWith("data: ")) continue;

                const jsonStr = line.slice(6);
                if (jsonStr === "[DONE]") continue;

                try {
                  const parsed = JSON.parse(jsonStr);
                  if (parsed.type === "text-delta" && parsed.delta) {
                    // Hide loading indicator once text starts streaming
                    if (accumulatedText === "") {
                      setIsEditingWithMinTime(false);
                    }
                    accumulatedText += parsed.delta;
                    setMessages([
                      ...truncatedMessages,
                      newUserMessage,
                      {
                        id: newAssistantMessageId,
                        role: "assistant" as const,
                        parts: [{ type: "text" as const, text: accumulatedText }],
                      },
                    ]);
                  }
                } catch {
                  // Skip unparseable lines
                }
              }
            }

            setIsEditingWithMinTime(false);
            return;
          }
        }
      } catch (error) {
        console.error("Failed to edit with checkpoint:", error);
        setIsEditingWithMinTime(false);
      }
    }

    // Fallback: just update the message locally and re-submit
    // Note: messages already truncated above, use that reference
    const editedMessage: UIMessage = {
      ...message,
      parts: [{ type: "text", text: newText }],
    };

    setMessages([...truncatedMessages, editedMessage]);

    // Re-submit using the chat's sendMessage - this will trigger isSubmitted state
    // which shows the skeleton via the standard AI SDK flow
    setIsEditingWithMinTime(false);
    chat.sendMessage({
      role: "user",
      parts: [{ type: "text", text: newText }],
    });
  }, [chat, threadId, humanBranches, setIsEditingWithMinTime]);

  // Select a specific human message branch - loads conversation from that checkpoint
  const selectHumanBranch = useCallback(async (positionKey: string, branchIndex: number) => {
    // Use ref to get current humanBranches to avoid stale closure issues
    const branchMessages = humanBranchesRef.current[positionKey];
    if (!branchMessages || branchIndex >= branchMessages.length || !threadId) {
      return;
    }

    setHumanBranchIndices(prev => ({
      ...prev,
      [positionKey]: branchIndex,
    }));

    // Find the position number from the key (e.g., "human-1" -> 1)
    const positionMatch = positionKey.match(/human-(\d+)/);
    if (!positionMatch) return;
    const targetHumanCount = parseInt(positionMatch[1], 10);

    try {
      // Fetch checkpoint history to find the checkpoint for this branch
      const historyResponse = await fetch(`/api/threads/${threadId}/history?limit=50`);
      if (!historyResponse.ok) return;

      const { history } = await historyResponse.json();
      if (!history || history.length === 0) return;

      // Find the checkpoint that matches this human message branch
      const targetMessage = branchMessages[branchIndex];
      const targetContent = targetMessage.parts
        .filter((p): p is { type: "text"; text: string } => p.type === "text")
        .map(p => p.text)
        .join("");

      // Look for checkpoint with matching human message at this position
      for (const checkpoint of history) {
        const checkpointMessages = checkpoint.values?.messages || [];
        const humanMessages = checkpointMessages.filter((m: { type: string }) => m.type === "human");

        if (humanMessages.length >= targetHumanCount) {
          const humanMsgAtPosition = humanMessages[targetHumanCount - 1];
          const humanContent = typeof humanMsgAtPosition.content === "string"
            ? humanMsgAtPosition.content
            : JSON.stringify(humanMsgAtPosition.content);

          if (humanContent === targetContent) {
            // Found the checkpoint - load conversation from it
            const { transformLangGraphMessages } = await import("@/lib/stream-adapter");
            const uiMessages = transformLangGraphMessages(checkpointMessages);
            chat.setMessages(uiMessages);
            return;
          }
        }
      }
    } catch (error) {
      console.error("Failed to load branch:", error);
    }
  }, [chat, threadId]);

  return {
    ...chat,
    threadId,
    setThreadId,
    startNewChat,
    loadThread,
    regenerate,
    isRegenerating,
    isEditing,
    editMessage,
    showLoadingSkeleton, // For displaying loading indicator with minimum visible time
    // Branching (assistant)
    branches,
    branchIndices,
    selectBranch,
    getBranches,
    getBranchIndex,
    loadBranchesFromHistory,
    // Branching (human)
    humanBranches,
    humanBranchIndices,
    selectHumanBranch,
  };
}
