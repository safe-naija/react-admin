"use client";
import * as Sentry from "@sentry/react";

/**
 * Browser error reporting for the admin dashboard. Off unless
 * NEXT_PUBLIC_SENTRY_DSN is set (Vercel env var), so local dev sends nothing.
 * The dashboard is client-rendered and talks to the API directly, so browser
 * errors are what matter here; API errors go to the backend's Sentry project.
 *
 * Privacy: no user info, no console breadcrumbs, query strings cut from URLs.
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
let started = false;

export function initSentry(): void {
  if (!dsn || started || typeof window === "undefined") return;
  started = true;
  Sentry.init({
    dsn,
    environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
    tracesSampleRate: 0,
    beforeBreadcrumb(crumb) {
      if (crumb.category === "console") return null;
      if (crumb.data && typeof crumb.data.url === "string") {
        crumb.data.url = crumb.data.url.split("?")[0];
      }
      return crumb;
    },
    beforeSend(event) {
      delete event.user;
      if (event.request?.url) event.request.url = event.request.url.split("?")[0];
      if (event.request) delete event.request.query_string;
      return event;
    },
  });
}

export function reportError(error: unknown): void {
  if (dsn) Sentry.captureException(error);
}
