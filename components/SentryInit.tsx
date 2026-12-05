"use client";
import { initSentry } from "@/lib/sentry";

// Runs once on the client when the bundle loads (no-op without a DSN)
initSentry();

export function SentryInit() {
  return null;
}
