"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Sun, LayoutGrid } from "lucide-react";
import { useState, useEffect, useCallback, useRef, useLayoutEffect } from "react";

// Inline wordmark SVG component to inherit currentColor
function FolioWordmark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="10 10 240 140"
      fill="currentColor"
      className={className}
    >
      <g transform="translate(0.000000,157.000000) scale(0.100000,-0.100000)">
        <path d="M888 1298 c-111 -29 -199 -183 -244 -421 l-18 -96 -75 -42 c-116 -65 -121 -68 -121 -89 0 -30 30 -25 115 20 41 22 75 36 75 32 0 -4 -7 -52 -15 -107 -8 -55 -14 -127 -14 -160 -1 -68 26 -137 57 -154 31 -17 103 -13 141 7 57 29 76 63 75 140 0 78 -32 158 -90 229 -20 24 -35 46 -33 47 4 4 200 96 204 96 1 0 5 -25 8 -55 11 -104 74 -162 164 -152 51 5 96 42 114 92 10 27 21 34 75 51 l64 20 0 -28 c0 -46 30 -108 61 -123 50 -26 134 -12 167 27 11 14 16 12 42 -13 44 -45 113 -37 164 18 14 15 26 22 26 16 0 -24 73 -63 116 -63 85 0 144 70 144 172 0 52 3 59 30 78 17 12 30 28 30 35 0 25 -21 27 -45 5 l-24 -23 -36 31 c-41 37 -72 47 -122 39 -71 -12 -123 -88 -123 -180 0 -73 -25 -107 -81 -107 -48 0 -48 2 -52 165 -2 116 -3 120 -24 123 -23 3 -23 1 -23 -98 0 -143 -29 -190 -117 -190 -53 0 -75 28 -81 104 -4 48 -1 57 31 99 46 61 77 154 84 257 5 82 5 86 -22 118 -19 23 -35 32 -57 32 -77 0 -88 -32 -88 -260 0 -175 0 -178 -23 -193 -13 -8 -39 -20 -59 -25 l-36 -10 -11 44 c-17 67 -66 115 -124 121 -40 5 -52 2 -81 -20 -30 -24 -306 -150 -313 -144 -1 2 28 23 65 47 98 64 193 163 230 240 88 179 29 290 -130 248z m102 -58 c65 -65 -42 -245 -224 -375 -37 -26 -70 -45 -73 -41 -11 11 36 190 68 256 41 87 65 118 117 151 54 34 85 36 112 9z m491 -67 c16 -41 -5 -182 -35 -246 l-24 -52 -1 143 c-1 81 3 152 9 163 15 27 39 24 51 -8z m-327 -315 c15 -13 29 -38 32 -55 6 -30 4 -33 -18 -33 -31 0 -92 40 -96 63 -10 50 38 64 82 25z m846 4 c30 -25 18 -42 -29 -42 -45 0 -77 20 -68 44 9 22 69 21 97 -2z m-903 -114 c21 -9 50 -19 66 -23 27 -5 27 -6 12 -35 -31 -59 -98 -68 -139 -19 -22 26 -26 40 -26 92 l0 62 24 -31 c14 -17 42 -38 63 -46z m890 34 c53 5 53 4 53 -24 0 -134 -144 -164 -180 -37 -6 19 -8 46 -5 61 6 26 6 26 43 11 23 -10 55 -14 89 -11z m-1201 -247 c27 -56 31 -135 11 -175 -17 -33 -58 -47 -92 -32 -45 21 -59 72 -51 192 4 58 9 118 13 135 l6 29 45 -49 c25 -28 56 -72 68 -100z"/>
        <path d="M1620 1096 c-20 -26 -8 -61 22 -64 22 -3 29 2 34 22 11 44 -29 74 -56 42z"/>
      </g>
    </svg>
  );
}

interface NavItem {
  href: string;
  label: string;
  icon?: React.ReactNode;
  isWordmark?: boolean;
  hotkey?: string;
}

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [isHovered, setIsHovered] = useState(false);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [indicatorStyle, setIndicatorStyle] = useState<{ left: number; width: number } | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLAnchorElement>>(new Map());

  const navItems: NavItem[] = [
    {
      href: "/today",
      label: "Today",
      icon: <Sun className="h-5 w-5" />,
      hotkey: "1",
    },
    {
      href: "/",
      label: "Folio",
      isWordmark: true,
      hotkey: "2",
    },
    {
      href: "/menu",
      label: "Menu",
      icon: <LayoutGrid className="h-5 w-5" />,
      hotkey: "3",
    },
  ];

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/" || pathname.startsWith("/?");
    }
    return pathname.startsWith(href);
  };

  // Find the active item's href
  const getActiveHref = useCallback(() => {
    for (const item of navItems) {
      if (isActive(item.href)) {
        return item.href;
      }
    }
    return null;
  }, [pathname]);

  // Update indicator position when active item changes
  useLayoutEffect(() => {
    const activeHref = getActiveHref();
    if (!activeHref || !navRef.current) return;

    const activeElement = itemRefs.current.get(activeHref);
    if (!activeElement) return;

    const navRect = navRef.current.getBoundingClientRect();
    const activeRect = activeElement.getBoundingClientRect();

    const newStyle = {
      left: activeRect.left - navRect.left,
      width: activeRect.width,
    };

    setIndicatorStyle(newStyle);

    // After first render, enable transitions
    if (!isInitialized) {
      // Use requestAnimationFrame to ensure the initial position is set before enabling transitions
      requestAnimationFrame(() => {
        setIsInitialized(true);
      });
    }
  }, [pathname, getActiveHref, isInitialized]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input or textarea
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return;
      }

      // Check for hotkey matches (with Cmd/Ctrl modifier)
      if (e.metaKey || e.ctrlKey) {
        const item = navItems.find((item) => item.hotkey === e.key);
        if (item) {
          e.preventDefault();
          setPressedKey(item.hotkey);
          router.push(item.href);
          // Clear pressed state after animation
          setTimeout(() => setPressedKey(null), 200);
        }
      }
    },
    [navItems, router]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <nav
      className="fixed top-4 left-1/2 z-50 -translate-x-1/2"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Animated blue glow effect */}
      <div
        className={cn(
          "absolute inset-0 rounded-3xl blur-xl scale-110 transition-all duration-500 ease-out",
          "bg-gradient-to-r from-blue-300/20 via-blue-500/20 to-blue-700/20",
          "dark:from-blue-400/15 dark:via-blue-500/15 dark:to-blue-600/15",
          "animate-[gradient-shift_8s_ease-in-out_infinite]",
          isHovered ? "opacity-80 scale-115" : "opacity-60"
        )}
      />

      {/* Secondary blue glow */}
      <div
        className={cn(
          "absolute -inset-4 rounded-3xl blur-3xl transition-all duration-700 ease-out pointer-events-none",
          "bg-gradient-to-r from-sky-300/15 via-blue-500/15 to-indigo-600/15",
          "dark:from-sky-400/10 dark:via-blue-500/10 dark:to-indigo-500/10",
          "animate-[gradient-shift_6s_ease-in-out_infinite_reverse]",
          isHovered ? "opacity-70 scale-105" : "opacity-40 scale-100"
        )}
      />

      {/* Glass container */}
      <div
        ref={navRef}
        className={cn(
          "relative flex items-center gap-2 px-2.5 py-2.5",
          "rounded-3xl",
          "transition-all duration-300 ease-out",
          // Glass effect - light mode
          "bg-gradient-to-b from-white/80 to-white/60 backdrop-blur-2xl backdrop-saturate-200",
          // Glass effect - dark mode (neutral gray, matching page background)
          "dark:from-neutral-900/90 dark:to-neutral-900/80 dark:backdrop-blur-2xl dark:backdrop-saturate-150",
          // Enhanced shadow for floating effect
          "shadow-xl shadow-black/[0.1] dark:shadow-black/40",
          // Hover enhancement
          isHovered && "shadow-2xl shadow-black/[0.15] dark:shadow-black/50"
        )}
      >
        {/* Sliding active indicator */}
        {indicatorStyle && (
          <div
            className={cn(
              "absolute top-2.5 bottom-2.5 rounded-2xl",
              "bg-folio-blue",
              "shadow-sm shadow-folio-blue/30",
              "pointer-events-none",
              // Only enable transitions after initial position is set
              isInitialized && "transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]"
            )}
            style={{
              left: indicatorStyle.left,
              width: indicatorStyle.width,
            }}
          />
        )}

        {navItems.map((item) => {
          const active = isActive(item.href);
          const isPressed = pressedKey === item.hotkey;

          // Wordmark-only item (Folio)
          if (item.isWordmark) {
            return (
              <Link
                key={item.href}
                href={item.href}
                ref={(el) => {
                  if (el) itemRefs.current.set(item.href, el);
                }}
                className={cn(
                  "group relative flex items-center justify-center px-4 py-2.5 rounded-2xl",
                  "transition-all duration-300 ease-out",
                  // Text color
                  active ? "text-white" : "text-foreground",
                  // Pressed state (hotkey)
                  isPressed && "scale-95"
                )}
              >
                {/* Hover background (not active - active uses sliding indicator) */}
                <div
                  className={cn(
                    "absolute inset-0 rounded-2xl transition-all duration-300 ease-out",
                    "overflow-hidden",
                    !active && "bg-transparent group-hover:bg-blue-500/15 dark:group-hover:bg-blue-500/15"
                  )}
                />

                {/* Wordmark - inherits currentColor */}
                <FolioWordmark
                  className={cn(
                    "relative z-10 h-10 w-auto transition-transform duration-300 ease-out",
                    "group-hover:scale-105 group-active:scale-95",
                    active && "scale-105",
                    isPressed && "scale-95"
                  )}
                />
              </Link>
            );
          }

          // Icon + Label item (Today, Menu)
          return (
            <Link
              key={item.href}
              href={item.href}
              ref={(el) => {
                if (el) itemRefs.current.set(item.href, el);
              }}
              className={cn(
                "group relative flex flex-col items-center justify-center gap-0.5 px-4 py-2.5 rounded-2xl",
                "transition-all duration-300 ease-out",
                // Text color
                active ? "text-white" : "text-foreground",
                // Pressed state (hotkey)
                isPressed && "scale-95"
              )}
            >
              {/* Hover background (not active - active uses sliding indicator) */}
              <div
                className={cn(
                  "absolute inset-0 rounded-2xl transition-all duration-300 ease-out",
                  "overflow-hidden",
                  !active && "bg-transparent group-hover:bg-blue-500/15 dark:group-hover:bg-blue-500/15"
                )}
              />

              {/* Icon with animation - use transform to avoid layout shift */}
              <span
                className={cn(
                  "relative z-10 transition-transform duration-300 ease-out",
                  "group-hover:scale-110 group-active:scale-95",
                  active && "scale-110",
                  isPressed && "scale-90"
                )}
              >
                {item.icon}
              </span>

              {/* Label */}
              <span className="relative z-10 text-xs font-medium">
                {item.label}
              </span>

            </Link>
          );
        })}
      </div>

      {/* CSS for animated gradient */}
      <style jsx>{`
        @keyframes gradient-shift {
          0%, 100% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
        }
        div[class*="animate-[gradient-shift"] {
          background-size: 200% 200%;
        }
      `}</style>
    </nav>
  );
}
