"use client";

import { useState, useEffect } from "react";
import {
  ChevronLeft,
  HelpCircle,
  GitBranch,
  Wrench,
  Brain,
  Palette,
  User,
  Bell,
  Shield,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";
import { useTheme } from "next-themes";
import { PageToolbar } from "@/components/layout/page-toolbar";
import { useChatSettings } from "@/contexts/chat-settings-context";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export default function MenuPage() {
  const { settings, updateSetting } = useChatSettings();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch by only rendering theme selector after mount
  useEffect(() => {
    setMounted(true);
  }, []);

  const themeOptions = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ];

  const toolbarButtons = [
    {
      icon: <ChevronLeft className="h-4 w-4" />,
      label: "Back",
      href: "/",
    },
    {
      icon: <HelpCircle className="h-4 w-4" />,
      label: "Help",
      href: "/help",
    },
  ];

  const displaySettings = [
    {
      icon: GitBranch,
      label: "Branching & Editing",
      description: "Enable message editing and conversation branching",
      key: "branchingEnabled" as const,
    },
    {
      icon: Wrench,
      label: "Tool Calls",
      description: "Show tool call details in messages",
      key: "toolCallsVisible" as const,
    },
    {
      icon: Brain,
      label: "Reasoning",
      description: "Show AI reasoning and thinking process",
      key: "reasoningVisible" as const,
    },
  ];

  const otherSettings = [
    { icon: User, label: "Profile", description: "Manage your account" },
    { icon: Bell, label: "Notifications", description: "Alerts and sounds" },
    { icon: Shield, label: "Privacy", description: "Data and security" },
  ];

  return (
    <div className="flex min-h-screen flex-col pt-20">
      {/* Toolbar beneath nav */}
      <PageToolbar buttons={toolbarButtons} />

      <main className="flex-1 p-6">
        <div className="mx-auto max-w-lg">
          {/* Display Settings Section */}
          <div className="mb-8">
            <h2 className="text-sm font-medium text-muted-foreground mb-4 px-1">
              Display Settings
            </h2>
            <div className="flex flex-col gap-2">
              {displaySettings.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border/50"
                >
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted">
                    <item.icon className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{item.label}</div>
                    <div className="text-xs text-muted-foreground">
                      {item.description}
                    </div>
                  </div>
                  <Switch
                    checked={settings[item.key]}
                    onCheckedChange={(checked) => updateSetting(item.key, checked)}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Appearance Section */}
          <div className="mb-8">
            <h2 className="text-sm font-medium text-muted-foreground mb-4 px-1">
              Appearance
            </h2>
            <div className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border/50">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted">
                <Palette className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium">Theme</div>
                <div className="text-xs text-muted-foreground">
                  Choose your preferred color scheme
                </div>
              </div>
              <div className="flex gap-1 p-1 rounded-lg bg-muted">
                {themeOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setTheme(option.value)}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
                      mounted && theme === option.value
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <option.icon className="h-3.5 w-3.5" />
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Other Settings Section */}
          <div>
            <h2 className="text-sm font-medium text-muted-foreground mb-4 px-1">
              Other Settings
            </h2>
            <div className="flex flex-col gap-2">
              {otherSettings.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border/50 opacity-50"
                >
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted">
                    <item.icon className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium">{item.label}</div>
                    <div className="text-xs text-muted-foreground">
                      {item.description}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Coming soon badge */}
            <div className="flex justify-center mt-6">
              <div className="px-3 py-1.5 rounded-full bg-muted text-muted-foreground text-xs font-medium">
                More settings coming soon
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
