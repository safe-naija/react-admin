"use client";
import { useEffect } from "react";
import { reportError } from "@/lib/sentry";

// Route-level error boundary: report the crash, then let the admin retry
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportError(error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="card p-6 max-w-md text-center space-y-3">
        <p className="text-2xl">⚠️</p>
        <h1 className="font-semibold text-navy">Something went wrong on this page</h1>
        <p className="text-sm text-muted">The error has been reported. Try again, or reload the dashboard.</p>
        <button onClick={reset} className="btn-primary text-sm">Try again</button>
      </div>
    </div>
  );
}
