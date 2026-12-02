export default function AdminLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-4 py-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
        Loading workspace data...
      </p>
      <div className="h-24 bg-surface border border-border rounded-[var(--radius-admin)]" />
      <div className="h-64 bg-surface border border-border rounded-[var(--radius-admin)]" />
    </div>
  );
}
