import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/providers/theme-provider";
import { ChatSettingsProvider } from "@/contexts/chat-settings-context";
import { TopNav } from "@/components/layout/top-nav";
import { GlobalShortcuts } from "@/components/global-shortcuts";
import { Toaster } from "sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Chat",
  description: "AI-powered chat application",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider>
          <ChatSettingsProvider>
            <TopNav />
            <GlobalShortcuts />
            <div className="relative flex min-h-screen flex-col">
              {children}
            </div>
            <Toaster position="top-center" richColors />
          </ChatSettingsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
