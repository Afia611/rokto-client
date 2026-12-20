import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/manrope";
import "@fontsource-variable/fraunces";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { RoktoGuide } from "@/components/chat/rokto-guide";

export const metadata: Metadata = {
  title: {
    default: "Rokto — Blood Donation Network",
    template: "%s · Rokto",
  },
  description:
    "A focused workspace for donors, volunteers and administrators coordinating blood donation.",
};

export const viewport: Viewport = {
  themeColor: "#FAF6F0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        {children}
        <RoktoGuide />
        <Toaster position="top-right" closeButton />
      </body>
    </html>
  );
}
