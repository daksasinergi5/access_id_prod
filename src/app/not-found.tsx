import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="min-h-dvh bg-canvas text-ink flex items-center justify-center p-6">
      <div className="max-w-lg space-y-5">
        <p className="editorial-eyebrow text-brand">404 / NOT FOUND</p>
        <h1 className="editorial-h1 text-ink">Halaman tidak ditemukan.</h1>
        <p className="text-base text-muted leading-relaxed">
          Tautan yang Anda buka mungkin telah berpindah atau belum dipublikasikan.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/id"
            className="inline-flex items-center justify-center min-h-[46px] px-6 bg-ink text-canvas text-sm font-semibold hover:bg-brand transition-colors rounded-[var(--radius-public)]"
          >
            Beranda (ID)
          </Link>
          <Link
            href="/en"
            className="inline-flex items-center justify-center min-h-[46px] px-6 border border-ink text-ink text-sm font-semibold hover:bg-ink hover:text-canvas transition-colors rounded-[var(--radius-public)]"
          >
            Home (EN)
          </Link>
        </div>
      </div>
    </main>
  );
}
