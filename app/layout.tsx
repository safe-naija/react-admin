import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { SentryInit } from "@/components/SentryInit";

export const metadata: Metadata = {
  title: "SafeNaija Admin",
  description: "SafeNaija moderation and alert management dashboard",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SentryInit />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
