"use client";

import Link from "next/link";
import { useEffect } from "react";

import "./globals.css";

/**
 * Last-resort boundary for errors thrown in the root layout. It replaces the
 * root layout entirely, so it must render its own <html> and <body> tags and
 * cannot depend on providers or the next/font variable.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Fatal root layout error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-dvh items-center justify-center bg-cream px-6 py-16 text-ink antialiased">
        <title>Something went wrong | NityoBazar</title>
        <main className="w-full max-w-lg rounded-3xl border border-line bg-paper p-8 text-center shadow-soft sm:p-10">
          <p className="text-overline uppercase text-gold-deep">NityoBazar</p>
          <h1 className="mt-4 text-heading text-forest">Something went wrong.</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            The application hit an unexpected error while loading. Your data is safe — please try
            again or return to the home page.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => retry()}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-forest px-5 text-sm font-semibold text-cream transition-colors hover:bg-forest-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
            >
              Try again
            </button>
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-line-strong bg-paper px-5 text-sm font-semibold text-forest transition-colors hover:bg-leaf-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
            >
              Back to home
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
