"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { ChevronLeft } from "lucide-react";

interface ToolbarButton {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  href?: string;
  variant?: "default" | "destructive";
}

interface PageHeaderProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  toolbar?: ToolbarButton[];
  // For sub-pages with breadcrumb
  breadcrumb?: {
    icon: React.ReactNode;
    label: string;
    href: string;
  };
  // Smaller variant for sub-pages
  size?: "default" | "small";
}

export function PageHeader({
  icon,
  title,
  description,
  toolbar,
  breadcrumb,
  size = "default",
}: PageHeaderProps) {
  const isSmall = size === "small";

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      {/* Breadcrumb for sub-pages */}
      {breadcrumb && (
        <Link
          href={breadcrumb.href}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <span className="opacity-70">{breadcrumb.icon}</span>
          <span>{breadcrumb.label}</span>
        </Link>
      )}

      {/* Icon and Title */}
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "text-muted-foreground",
            isSmall ? "scale-100" : "scale-125"
          )}
        >
          {icon}
        </span>
        <h1
          className={cn(
            "font-semibold tracking-tight",
            isSmall ? "text-2xl" : "text-3xl"
          )}
        >
          {title}
        </h1>
      </div>

      {/* Description */}
      {description && (
        <p className="text-muted-foreground max-w-md">{description}</p>
      )}

      {/* Toolbar */}
      {toolbar && toolbar.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap justify-center mt-2">
          {toolbar.map((button, index) => {
            const ButtonContent = (
              <>
                <span className="opacity-70">{button.icon}</span>
                <span>{button.label}</span>
              </>
            );

            const buttonClasses = cn(
              "flex items-center gap-2 px-3 py-2 rounded-lg text-sm",
              "text-muted-foreground hover:text-foreground",
              "hover:bg-muted/50 transition-colors",
              button.variant === "destructive" &&
                "hover:text-destructive hover:bg-destructive/10"
            );

            if (button.href) {
              return (
                <Link
                  key={index}
                  href={button.href}
                  className={buttonClasses}
                >
                  {ButtonContent}
                </Link>
              );
            }

            return (
              <button
                key={index}
                onClick={button.onClick}
                className={buttonClasses}
              >
                {ButtonContent}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
