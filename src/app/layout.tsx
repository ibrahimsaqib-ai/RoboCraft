import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { NavigationTracker } from "@/components/BackButton";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f3f3" },
    { media: "(prefers-color-scheme: dark)", color: "#0e0e0e" },
  ],
};

export const metadata: Metadata = {
  applicationName: "RoboCraft",
  title: {
    default: "RoboCraft — Component-First Robotics & Embedded Project Discovery",
    template: "%s · RoboCraft",
  },
  description:
    "Select the electronic components you already own to instantly discover complete, buildable robotics and embedded systems projects.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script below adds "dark" to <html> before React hydrates, so
    // the class list legitimately differs from the server HTML.
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <NavigationTracker />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
