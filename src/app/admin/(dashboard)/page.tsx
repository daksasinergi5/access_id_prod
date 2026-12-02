import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  auditLogs,
  documents,
  inquiries,
  projects,
  services,
} from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { requireAuthPage } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/auth/permissions";

export default async function AdminOverviewPage() {
  const user = await requireAuthPage();
  await ensureInitialized();

  const [
    inquiryCounts,
    publishedProjectRows,
    draftProjectRows,
    activeServiceRows,
    docRows,
    recentInquiries,
    recentAudits,
  ] = await Promise.all([
    db
      .select({ status: inquiries.status, count: sql<number>`count(*)::int` })
      .from(inquiries)
      .groupBy(inquiries.status),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(projects)
      .where(eq(projects.status, "published")),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(projects)
      .where(eq(projects.status, "draft")),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(services)
      .where(eq(services.status, "published")),
    db.select({ downloads: sql<number>`coalesce(sum(${documents.downloadCount}), 0)::int` }).from(documents),
    hasPermission(user.permissions, PERMISSIONS.INQUIRIES_MANAGE)
      ? db.select().from(inquiries).orderBy(desc(inquiries.createdAt)).limit(6)
      : Promise.resolve([]),
    hasPermission(user.permissions, PERMISSIONS.AUDIT_VIEW)
      ? db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(6)
      : Promise.resolve([]),
  ]);

  const newInquiries = inquiryCounts.find((r) => r.status === "new")?.count ?? 0;
  const totalInquiries = inquiryCounts.reduce((acc, r) => acc + r.count, 0);
  const publishedProjects = publishedProjectRows[0]?.count ?? 0;
  const draftProjects = draftProjectRows[0]?.count ?? 0;
  const activeServices = activeServiceRows[0]?.count ?? 0;
  const totalDownloads = docRows[0]?.downloads ?? 0;

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-border">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Workspace / Overview
          </p>
          <h1 className="font-display text-3xl font-bold text-ink">Overview</h1>
          <p className="text-sm text-muted">
            Live database status for Access Indonesia website, content publishing, and RFP pipeline.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {hasPermission(user.permissions, PERMISSIONS.CONTENT_EDIT) && (
            <Link
              href="/admin/pages"
              className="inline-flex items-center justify-center min-h-[42px] px-4 bg-ink text-canvas text-sm font-semibold hover:bg-brand transition-colors rounded-[var(--radius-admin)]"
            >
              Edit Homepage
            </Link>
          )}
          {hasPermission(user.permissions, PERMISSIONS.INQUIRIES_MANAGE) && (
            <Link
              href="/admin/inquiries"
              className="inline-flex items-center justify-center min-h-[42px] px-4 border border-border bg-surface text-ink text-sm font-semibold hover:border-ink transition-colors rounded-[var(--radius-admin)]"
            >
              Open Inquiry Pipeline
            </Link>
          )}
        </div>
      </header>

      {/* Live Database Metrics (zero invented numbers or fake deltas) */}
      <section aria-label="Key live counts" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-border p-5 rounded-[var(--radius-admin)] space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            New Inquiries
          </p>
          <p className="font-display text-4xl font-bold text-ink tabular-nums">
            {newInquiries}
          </p>
          <p className="text-xs text-muted">{totalInquiries} total recorded in database</p>
        </div>

        <div className="bg-surface border border-border p-5 rounded-[var(--radius-admin)] space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Published Projects
          </p>
          <p className="font-display text-4xl font-bold text-ink tabular-nums">
            {publishedProjects}
          </p>
          <p className="text-xs text-muted">{draftProjects} draft awaiting review</p>
        </div>

        <div className="bg-surface border border-border p-5 rounded-[var(--radius-admin)] space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Active Services
          </p>
          <p className="font-display text-4xl font-bold text-ink tabular-nums">
            {activeServices}
          </p>
          <p className="text-xs text-muted">Published bilingual detail pages</p>
        </div>

        <div className="bg-surface border border-border p-5 rounded-[var(--radius-admin)] space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Profile Downloads
          </p>
          <p className="font-display text-4xl font-bold text-ink tabular-nums">
            {totalDownloads}
          </p>
          <p className="text-xs text-muted">Verified PDF file downloads</p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Inquiries (Sales & Super Admin only) */}
        <section className="lg:col-span-7 bg-surface border border-border rounded-[var(--radius-admin)] overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">Recent Inquiries</h2>
            {hasPermission(user.permissions, PERMISSIONS.INQUIRIES_MANAGE) && (
              <Link
                href="/admin/inquiries"
                className="text-xs font-semibold text-brand hover:underline"
              >
                Manage pipeline &rarr;
              </Link>
            )}
          </div>

          {!hasPermission(user.permissions, PERMISSIONS.INQUIRIES_MANAGE) ? (
            <div className="p-6 text-sm text-muted">
              Your role ({user.roleName}) does not include RFP client data access.
            </div>
          ) : recentInquiries.length === 0 ? (
            <div className="p-6 text-sm text-muted">
              No inquiries recorded yet. Submissions from /contact appear here automatically.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentInquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-ink truncate">
                      {inq.company} &middot; {inq.eventType}
                    </p>
                    <p className="text-xs text-muted truncate">
                      {inq.referenceCode} &middot; {inq.fullName}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold uppercase px-2.5 py-1 bg-canvas border border-border rounded-[4px] text-ink">
                    {inq.status.replace("_", " ")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Content Governance Checklist / Audit Trail */}
        <section className="lg:col-span-5 bg-surface border border-border rounded-[var(--radius-admin)] overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">
              {recentAudits.length > 0 ? "Recent Audit Activity" : "Publishing Governance"}
            </h2>
            {hasPermission(user.permissions, PERMISSIONS.AUDIT_VIEW) && (
              <Link href="/admin/audit" className="text-xs font-semibold text-brand hover:underline">
                View all &rarr;
              </Link>
            )}
          </div>
          {recentAudits.length > 0 ? (
            <ul className="divide-y divide-border text-sm">
              {recentAudits.map((log) => (
                <li key={log.id} className="px-5 py-3 space-y-0.5">
                  <p className="font-medium text-ink">
                    {log.action} <span className="text-muted">({log.entityType})</span>
                  </p>
                  <p className="text-xs text-muted">
                    {log.actorEmail} &middot;{" "}
                    {new Date(log.createdAt).toLocaleString("en-GB")}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5 space-y-2 text-sm text-muted">
              <p>
                Draft changes to pages, services, and case studies stay isolated from the live
                website until a Reviewer or Super Admin publishes them.
              </p>
              <p>
                Verify all placeholder photos, phone numbers, and client credentials before launch.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
