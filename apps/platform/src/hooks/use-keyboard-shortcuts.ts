"use client";

import { useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

export interface KeyboardShortcut {
  key: string;
  modifiers: {
    meta?: boolean; // Cmd on Mac, Ctrl on Windows
    shift?: boolean;
    alt?: boolean;
  };
  description: string;
  action: () => void;
  category: "navigation" | "chat" | "general";
}

// Check if the event target is an editable element
function isEditableElement(target: EventTarget | null): boolean {
  if (!target) return false;
  if (target instanceof HTMLInputElement) return true;
  if (target instanceof HTMLTextAreaElement) return true;
  if (target instanceof HTMLElement && target.isContentEditable) return true;
  return false;
}

// Format shortcut for display (e.g., "⌥1")
export function formatShortcut(shortcut: KeyboardShortcut): string {
  const parts: string[] = [];
  if (shortcut.modifiers.alt) parts.push("⌥");
  if (shortcut.modifiers.meta) parts.push("⌘");
  if (shortcut.modifiers.shift) parts.push("⇧");
  parts.push(shortcut.key.toUpperCase());
  return parts.join("");
}

// Format shortcut for display with full text (e.g., "Option+1")
export function formatShortcutFull(shortcut: KeyboardShortcut): string {
  const parts: string[] = [];
  if (shortcut.modifiers.alt) parts.push("Option");
  if (shortcut.modifiers.meta) parts.push("Cmd");
  if (shortcut.modifiers.shift) parts.push("Shift");
  parts.push(shortcut.key.toUpperCase());
  return parts.join("+");
}

interface UseKeyboardShortcutsOptions {
  shortcuts: KeyboardShortcut[];
  enabled?: boolean;
}

export function useKeyboardShortcuts({
  shortcuts,
  enabled = true,
}: UseKeyboardShortcutsOptions) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!enabled) return;

      // Don't trigger shortcuts when typing in editable elements
      // Exception: shortcuts with Shift+Meta can still trigger (like Shift+Cmd+O for new chat)
      const isEditable = isEditableElement(e.target);

      for (const shortcut of shortcuts) {
        const metaMatch = shortcut.modifiers.meta
          ? e.metaKey || e.ctrlKey
          : !e.metaKey && !e.ctrlKey;
        const shiftMatch = shortcut.modifiers.shift ? e.shiftKey : !e.shiftKey;
        const altMatch = shortcut.modifiers.alt ? e.altKey : !e.altKey;

        // Use e.code for keys that produce special chars with Option on Mac
        // Option+H produces "˙", Option+N produces "˜", etc.
        const keyFromCode = e.code.startsWith("Digit")
          ? e.code.replace("Digit", "")
          : e.code.startsWith("Key")
          ? e.code.replace("Key", "").toLowerCase()
          : null;
        const keyMatch = keyFromCode
          ? keyFromCode === shortcut.key.toLowerCase()
          : e.key.toLowerCase() === shortcut.key.toLowerCase();

        if (metaMatch && shiftMatch && altMatch && keyMatch) {
          // For shortcuts without alt or shift+meta, skip if in editable element
          if (isEditable && !shortcut.modifiers.alt && !(shortcut.modifiers.shift && shortcut.modifiers.meta)) {
            continue;
          }
          e.preventDefault();
          e.stopPropagation();
          shortcut.action();
          return;
        }
      }
    },
    [shortcuts, enabled]
  );

  useEffect(() => {
    if (!enabled) return;
    // Use capture phase to handle shortcuts before input elements
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [handleKeyDown, enabled]);
}

// Global shortcuts that work throughout the app
export function useGlobalShortcuts() {
  const router = useRouter();

  const shortcuts: KeyboardShortcut[] = [
    // Navigation shortcuts (Cmd+1, 2, 3 are handled in top-nav.tsx)
    {
      key: "n",
      modifiers: { alt: true },
      description: "Start a new chat",
      action: () => router.push("/"),
      category: "chat",
    },
    {
      key: "k",
      modifiers: { meta: true },
      description: "Focus chat input",
      action: () => {
        const input = document.querySelector<HTMLTextAreaElement>(
          'textarea[placeholder*="message"], textarea[data-chat-input]'
        );
        input?.focus();
      },
      category: "chat",
    },
    {
      key: "h",
      modifiers: { alt: true },
      description: "Open help",
      action: () => router.push("/help"),
      category: "general",
    },
    {
      key: "Escape",
      modifiers: {},
      description: "Stop generation / Close modal",
      action: () => {
        // This is handled at component level, but documented here
        // Individual components listen for Escape
      },
      category: "general",
    },
  ];

  useKeyboardShortcuts({ shortcuts });

  return shortcuts;
}

// All documented shortcuts for the help page (including those handled elsewhere)
export function getAllShortcuts(): KeyboardShortcut[] {
  return [
    // Navigation
    {
      key: "1",
      modifiers: { alt: true },
      description: "Go to Today",
      action: () => {},
      category: "navigation",
    },
    {
      key: "2",
      modifiers: { alt: true },
      description: "Go to Folio (home)",
      action: () => {},
      category: "navigation",
    },
    {
      key: "3",
      modifiers: { alt: true },
      description: "Go to Menu",
      action: () => {},
      category: "navigation",
    },
    {
      key: "h",
      modifiers: { alt: true },
      description: "Open help",
      action: () => {},
      category: "general",
    },
    // Chat
    {
      key: "n",
      modifiers: { alt: true },
      description: "Start a new chat",
      action: () => {},
      category: "chat",
    },
    {
      key: "k",
      modifiers: { meta: true },
      description: "Focus chat input",
      action: () => {},
      category: "chat",
    },
    {
      key: "Enter",
      modifiers: {},
      description: "Send message",
      action: () => {},
      category: "chat",
    },
    {
      key: "Enter",
      modifiers: { shift: true },
      description: "New line in message",
      action: () => {},
      category: "chat",
    },
    {
      key: "Escape",
      modifiers: {},
      description: "Stop generation / Cancel edit",
      action: () => {},
      category: "general",
    },
  ];
}
