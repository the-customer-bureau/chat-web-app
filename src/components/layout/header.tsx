"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from "./theme-toggle";
import { History, MessageSquare, Plus } from "lucide-react";
import { mockUser } from "@/types";
import { cn } from "@/lib/utils";

interface HeaderProps {
  onNewChat?: () => void;
}

export function Header({ onNewChat }: HeaderProps) {
  const pathname = usePathname();
  const isHistoryPage = pathname === "/history";

  const handleNewChat = () => {
    if (onNewChat) {
      onNewChat();
    } else if (isHistoryPage) {
      // Navigate to chat page for new chat when on history page
      window.location.href = "/";
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center justify-between px-4">
        {/* Left side - New Chat button */}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="gap-2"
            onClick={handleNewChat}
          >
            <Plus className="h-4 w-4" />
            New Chat
          </Button>
        </div>

        {/* Center - Navigation */}
        <nav className="flex items-center gap-1">
          <Link href="/">
            <Button
              variant={isHistoryPage ? "ghost" : "secondary"}
              size="sm"
              className={cn(
                "gap-2",
                !isHistoryPage && "bg-secondary"
              )}
            >
              <MessageSquare className="h-4 w-4" />
              Chat
            </Button>
          </Link>
          <Link href="/history">
            <Button
              variant={isHistoryPage ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "gap-2",
                isHistoryPage && "bg-secondary"
              )}
            >
              <History className="h-4 w-4" />
              History
            </Button>
          </Link>
        </nav>

        {/* Right side - Theme toggle and user */}
        <div className="flex items-center gap-2">
          <ThemeToggle />

          {/* User avatar - placeholder for auth */}
          <Button variant="ghost" size="icon" className="h-9 w-9" asChild>
            <div className="cursor-pointer" title={mockUser.name}>
              <Avatar className="h-7 w-7">
                <AvatarImage src={mockUser.avatar} alt={mockUser.name} />
                <AvatarFallback className="text-xs">
                  {mockUser.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
          </Button>
        </div>
      </div>
    </header>
  );
}
