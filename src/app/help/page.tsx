"use client";

import {
  ChevronLeft,
  MessageSquare,
  Keyboard,
  Navigation,
  Command,
  Sparkles,
  BookOpen,
  ExternalLink,
  Lightbulb,
  Zap,
  ImageIcon,
  GitBranch,
} from "lucide-react";
import { PageToolbar } from "@/components/layout/page-toolbar";
import { Kbd } from "@/components/ui/kbd";
import {
  getAllShortcuts,
  formatShortcut,
  type KeyboardShortcut,
} from "@/hooks/use-keyboard-shortcuts";

function ShortcutRow({ shortcut }: { shortcut: KeyboardShortcut }) {
  return (
    <div className="flex items-center justify-between py-2.5">
      <span className="text-sm text-foreground">{shortcut.description}</span>
      <Kbd>{formatShortcut(shortcut)}</Kbd>
    </div>
  );
}

function ShortcutSection({
  title,
  icon: Icon,
  shortcuts,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  shortcuts: KeyboardShortcut[];
}) {
  return (
    <div className="rounded-xl bg-card border border-border/50 overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border/50 bg-muted/30">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-medium">{title}</span>
      </div>
      <div className="px-4 divide-y divide-border/50">
        {shortcuts.map((shortcut, index) => (
          <ShortcutRow key={index} shortcut={shortcut} />
        ))}
      </div>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-4 p-4 rounded-xl bg-card border border-border/50">
      <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted shrink-0">
        <Icon className="h-5 w-5 text-muted-foreground" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium">{title}</div>
        <div className="text-xs text-muted-foreground mt-0.5">{description}</div>
      </div>
    </div>
  );
}

function TipCard({
  icon: Icon,
  tip,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tip: string;
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 border border-border/50">
      <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
      <p className="text-xs text-muted-foreground">{tip}</p>
    </div>
  );
}

export default function HelpPage() {
  const toolbarButtons = [
    {
      icon: <ChevronLeft className="h-4 w-4" />,
      label: "Back",
      href: "/",
    },
  ];

  const allShortcuts = getAllShortcuts();

  const navigationShortcuts = allShortcuts.filter(
    (s) => s.category === "navigation"
  );
  const chatShortcuts = allShortcuts.filter((s) => s.category === "chat");
  const generalShortcuts = allShortcuts.filter((s) => s.category === "general");

  const features = [
    {
      icon: MessageSquare,
      title: "Natural Conversations",
      description:
        "Chat naturally with the AI. Ask questions, request help with tasks, or have creative discussions.",
    },
    {
      icon: ImageIcon,
      title: "Image Understanding",
      description:
        "Attach images to your messages. The AI can analyze, describe, and answer questions about them.",
    },
    {
      icon: GitBranch,
      title: "Branching & Editing",
      description:
        "Edit previous messages to explore different conversation paths. Enable in Settings.",
    },
    {
      icon: Zap,
      title: "Streaming Responses",
      description:
        "Responses stream in real-time. You can stop generation at any time with the Escape key.",
    },
  ];

  const tips = [
    {
      icon: Lightbulb,
      tip: "Be specific in your requests for better results. Include context and examples when helpful.",
    },
    {
      icon: Sparkles,
      tip: "Use the suggestion buttons below the input for quick prompts to get started.",
    },
    {
      icon: Command,
      tip: "On Windows and Linux, use Ctrl instead of Cmd (⌘) for all keyboard shortcuts.",
    },
  ];

  const resources = [
    {
      icon: BookOpen,
      label: "Documentation",
      description: "Read the full documentation and guides",
      href: "#",
      disabled: true,
    },
    {
      icon: ExternalLink,
      label: "Report an Issue",
      description: "Found a bug? Let us know on GitHub",
      href: "https://github.com",
      disabled: false,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col pt-20">
      {/* Toolbar beneath nav */}
      <PageToolbar buttons={toolbarButtons} />

      <main className="flex-1 p-6">
        <div className="mx-auto max-w-lg">
          {/* Keyboard Shortcuts Section */}
          <div className="mb-8">
            <h2 className="text-sm font-medium text-muted-foreground mb-4 px-1">
              Keyboard Shortcuts
            </h2>
            <div className="flex flex-col gap-2">
              <ShortcutSection
                title="Navigation"
                icon={Navigation}
                shortcuts={navigationShortcuts}
              />
              <ShortcutSection
                title="Chat"
                icon={MessageSquare}
                shortcuts={chatShortcuts}
              />
              <ShortcutSection
                title="General"
                icon={Command}
                shortcuts={generalShortcuts}
              />
            </div>
          </div>

          {/* Features Section */}
          <div className="mb-8">
            <h2 className="text-sm font-medium text-muted-foreground mb-4 px-1">
              Features
            </h2>
            <div className="flex flex-col gap-2">
              {features.map((feature) => (
                <FeatureCard
                  key={feature.title}
                  icon={feature.icon}
                  title={feature.title}
                  description={feature.description}
                />
              ))}
            </div>
          </div>

          {/* Tips Section */}
          <div className="mb-8">
            <h2 className="text-sm font-medium text-muted-foreground mb-4 px-1">
              Tips
            </h2>
            <div className="flex flex-col gap-2">
              {tips.map((tip, index) => (
                <TipCard key={index} icon={tip.icon} tip={tip.tip} />
              ))}
            </div>
          </div>

          {/* Resources Section */}
          <div>
            <h2 className="text-sm font-medium text-muted-foreground mb-4 px-1">
              Resources
            </h2>
            <div className="flex flex-col gap-2">
              {resources.map((resource) => (
                <a
                  key={resource.label}
                  href={resource.disabled ? undefined : resource.href}
                  target={resource.disabled ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  className={`flex items-center gap-4 p-4 rounded-xl bg-card border border-border/50 transition-colors ${
                    resource.disabled
                      ? "opacity-50 cursor-not-allowed"
                      : "hover:bg-muted/50 cursor-pointer"
                  }`}
                >
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted">
                    <resource.icon className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{resource.label}</div>
                    <div className="text-xs text-muted-foreground">
                      {resource.description}
                    </div>
                  </div>
                </a>
              ))}
            </div>

            {/* Coming soon badge */}
            <div className="flex justify-center mt-6">
              <div className="px-3 py-1.5 rounded-full bg-muted text-muted-foreground text-xs font-medium">
                More help content coming soon
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
