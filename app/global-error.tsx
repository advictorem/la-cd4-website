"use client";
import { useEffect } from "react";

/**
 * Catches errors thrown by the root layout itself (where app/error.tsx cannot reach).
 * Replaces the whole document, so it cannot rely on the root layout's stylesheets or components.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, padding: "3rem 1.5rem", color: "#0b1220", background: "#fff" }}>
        <div role="alert" style={{ maxWidth: "36rem", margin: "0 auto" }}>
          <h1 style={{ fontSize: "1.5rem" }}>Something went wrong</h1>
          <p style={{ marginTop: "1rem" }}>This page could not be displayed. You can try again, or go to the home page. For City services, dial 311.</p>
          <div style={{ marginTop: "1.5rem", display: "flex", gap: "0.75rem" }}>
            <button
              type="button"
              onClick={reset}
              style={{ padding: "0.6rem 1.1rem", border: "1px solid #0b1220", borderRadius: "0.3rem", background: "#0b1220", color: "#fff", cursor: "pointer" }}
            >
              Try again
            </button>
            {/* Full page load on purpose: recover from a broken root layout. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{ padding: "0.6rem 1.1rem", border: "1px solid #0b1220", borderRadius: "0.3rem", color: "#0b1220", textDecoration: "none" }}
            >
              Go to the home page
            </a>
          </div>
          {error.digest && <p style={{ marginTop: "1rem", fontSize: "0.875rem", color: "#475569" }}>Reference: {error.digest}</p>}
        </div>
      </body>
    </html>
  );
}
