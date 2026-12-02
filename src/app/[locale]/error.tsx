"use client";

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="section-container py-24 max-w-2xl space-y-5">
      <p className="editorial-eyebrow text-brand">System Error</p>
      <h1 className="editorial-h1 text-ink">Terjadi kendala saat memuat halaman.</h1>
      <p className="text-base text-muted leading-relaxed">
        {error.message || "Please try reloading this page."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex items-center justify-center min-h-[46px] px-6 bg-ink text-canvas text-sm font-semibold hover:bg-brand transition-colors rounded-[var(--radius-public)]"
      >
        Muat ulang / Retry
      </button>
    </section>
  );
}
