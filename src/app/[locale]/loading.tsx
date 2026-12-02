export default function PublicLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="section-container py-24 space-y-6"
    >
      <p className="editorial-eyebrow text-muted">Loading Access Indonesia...</p>
      <div className="h-10 w-72 bg-canvas-alt rounded-[var(--radius-public)]" />
      <div className="h-64 w-full bg-canvas-alt rounded-[var(--radius-public)]" />
    </div>
  );
}
