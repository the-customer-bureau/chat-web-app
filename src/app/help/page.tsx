import {
  ChevronLeft,
  MessageSquare,
  Keyboard,
  BookOpen,
  ExternalLink,
} from "lucide-react";
import { PageToolbar } from "@/components/layout/page-toolbar";

export default function HelpPage() {
  const toolbarButtons = [
    {
      icon: <ChevronLeft className="h-4 w-4" />,
      label: "Back",
      href: "/",
    },
  ];

  const helpTopics = [
    {
      icon: MessageSquare,
      label: "Getting Started",
      description: "Learn the basics of chatting with the AI",
    },
    {
      icon: Keyboard,
      label: "Keyboard Shortcuts",
      description: "Speed up your workflow with shortcuts",
    },
    {
      icon: BookOpen,
      label: "Documentation",
      description: "Full documentation and guides",
    },
    {
      icon: ExternalLink,
      label: "Report an Issue",
      description: "Found a bug? Let us know",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col pt-20">
      {/* Toolbar beneath nav */}
      <PageToolbar buttons={toolbarButtons} />

      <main className="flex-1 p-6">
        <div className="mx-auto max-w-lg">
          {/* Help Topics */}
          <div className="flex flex-col gap-2">
            {helpTopics.map((item) => (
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
          <div className="flex justify-center mt-8">
            <div className="px-3 py-1.5 rounded-full bg-muted text-muted-foreground text-xs font-medium">
              Help content coming soon
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
