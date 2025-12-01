"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";

export interface ChatSettings {
  /** Enable branching and message editing (default: true) */
  branchingEnabled: boolean;
  /** Show tool call components (default: false) */
  toolCallsVisible: boolean;
  /** Show reasoning/thinking components (default: false) */
  reasoningVisible: boolean;
}

const DEFAULT_SETTINGS: ChatSettings = {
  branchingEnabled: false,
  toolCallsVisible: false,
  reasoningVisible: false,
};

const STORAGE_KEY = "chat-settings";

interface ChatSettingsContextValue {
  settings: ChatSettings;
  updateSetting: <K extends keyof ChatSettings>(
    key: K,
    value: ChatSettings[K]
  ) => void;
}

const ChatSettingsContext = createContext<ChatSettingsContextValue | null>(
  null
);

export function ChatSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<ChatSettings>(DEFAULT_SETTINGS);
  const [isHydrated, setIsHydrated] = useState(false);

  // Load settings from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<ChatSettings>;
        setSettings({ ...DEFAULT_SETTINGS, ...parsed });
      }
    } catch {
      // Ignore localStorage errors
    }
    setIsHydrated(true);
  }, []);

  // Persist settings to localStorage
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore localStorage errors
    }
  }, [settings, isHydrated]);

  const updateSetting = useCallback(
    <K extends keyof ChatSettings>(key: K, value: ChatSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  return (
    <ChatSettingsContext.Provider value={{ settings, updateSetting }}>
      {children}
    </ChatSettingsContext.Provider>
  );
}

export function useChatSettings() {
  const context = useContext(ChatSettingsContext);
  if (!context) {
    throw new Error(
      "useChatSettings must be used within a ChatSettingsProvider"
    );
  }
  return context;
}
