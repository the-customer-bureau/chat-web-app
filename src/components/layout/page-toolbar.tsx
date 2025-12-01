"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ToolbarButton {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  href?: string;
  variant?: "toolbar" | "destructive";
  disabled?: boolean;
}

interface PageToolbarProps {
  buttons: ToolbarButton[];
  className?: string;
}

export function PageToolbar({ buttons, className }: PageToolbarProps) {
  if (buttons.length === 0) return null;

  return (
    <div
      className={cn(
        "flex items-center justify-center gap-2 py-3 mt-6",
        className
      )}
    >
      {buttons.map((button, index) => {
        const ButtonContent = (
          <>
            {button.icon}
            <span>{button.label}</span>
          </>
        );

        if (button.href && !button.disabled) {
          return (
            <Button
              key={index}
              variant="toolbar"
              size="sm"
              className={cn(
                "rounded-lg",
                button.variant === "destructive" &&
                  "hover:text-destructive hover:bg-destructive/10"
              )}
              asChild
            >
              <Link href={button.href}>{ButtonContent}</Link>
            </Button>
          );
        }

        return (
          <Button
            key={index}
            variant="toolbar"
            size="sm"
            className={cn(
              "rounded-lg",
              button.variant === "destructive" &&
                "hover:text-destructive hover:bg-destructive/10"
            )}
            onClick={button.onClick}
            disabled={button.disabled}
          >
            {ButtonContent}
          </Button>
        );
      })}
    </div>
  );
}
