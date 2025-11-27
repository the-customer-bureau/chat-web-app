"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

interface ToolbarButton {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  href?: string;
  variant?: "default" | "destructive";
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
            <span className="opacity-70">{button.icon}</span>
            <span>{button.label}</span>
          </>
        );

        const buttonClasses = cn(
          "flex items-center gap-2 px-3 py-2 rounded-lg text-sm",
          "text-muted-foreground hover:text-foreground",
          "hover:bg-neutral-200 dark:hover:bg-muted/50 transition-colors",
          button.variant === "destructive" &&
            "hover:text-destructive hover:bg-destructive/10",
          button.disabled && "opacity-40 pointer-events-none"
        );

        if (button.href && !button.disabled) {
          return (
            <Link key={index} href={button.href} className={buttonClasses}>
              {ButtonContent}
            </Link>
          );
        }

        return (
          <button
            key={index}
            onClick={button.onClick}
            className={buttonClasses}
            disabled={button.disabled}
          >
            {ButtonContent}
          </button>
        );
      })}
    </div>
  );
}
