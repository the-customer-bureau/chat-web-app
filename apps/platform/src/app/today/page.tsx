import { Calendar, Sparkles, ChevronLeft, HelpCircle } from "lucide-react";
import { PageToolbar } from "@/components/layout/page-toolbar";

export default function TodayPage() {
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

  return (
    <div className="flex min-h-screen flex-col pt-20">
      {/* Toolbar beneath nav */}
      <PageToolbar buttons={toolbarButtons} />

      <main className="flex-1 p-6">
        <div className="mx-auto max-w-lg">
          {/* Placeholder features */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50 border border-border/50">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Daily summary</span>
            </div>
            <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50 border border-border/50">
              <Sparkles className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Quick actions</span>
            </div>
          </div>

          {/* Coming soon badge */}
          <div className="flex justify-center mt-8">
            <div className="px-3 py-1.5 rounded-full bg-muted text-muted-foreground text-xs font-medium">
              Coming soon
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
