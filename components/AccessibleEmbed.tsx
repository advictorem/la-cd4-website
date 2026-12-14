/**
 * Shows an existing third-party form or map in place, loaded straight away, without touching its endpoint.
 * Owner request (Dec 2026): no intro box, "load" button or "Open on …" link; just the form.
 * The iframe keeps a descriptive title for screen readers. Extra props are accepted so callers stay unchanged.
 */
export function AccessibleEmbed({ title, src, height = 900 }: {
  title: string; src: string; fallbackUrl?: string; provider?: string; height?: number; privacyNote?: string; loadLabel?: string;
}) {
  return (
    <div className="embed">
      <iframe title={title} src={src} height={height} loading="eager" referrerPolicy="strict-origin-when-cross-origin" />
    </div>
  );
}
