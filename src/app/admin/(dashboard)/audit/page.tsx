import { desc } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { requireAuthPage } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/auth/permissions";

export default async function AdminAuditPage() {
  const user = await requireAuthPage();
  await ensureInitialized();

  if (!hasPermission(user.permissions, PERMISSIONS.AUDIT_VIEW)) {
    return (
      <div className="p-6 bg-surface border border-border rounded-[var(--radius-admin)] text-sm text-muted">
        Permission denied: Audit logs are restricted to Super Admin.
      </div>
    );
  }

  const logs = await db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(100);

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-border space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Security / Audit Logs
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">Administrative Audit Trail</h1>
        <p className="text-sm text-muted">
          Chronological record of authentication, content publishing, revision restores, media
          changes, and lead updates.
        </p>
      </header>

      <div className="bg-surface border border-border rounded-[var(--radius-admin)] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-canvas border-b border-border text-xs uppercase text-muted">
            <tr>
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Actor</th>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Entity</th>
              <th className="py-3 px-4">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="py-3 px-4 text-xs tabular-nums text-muted whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString("en-GB")}
                </td>
                <td className="py-3 px-4 text-xs font-medium text-ink">{log.actorEmail}</td>
                <td className="py-3 px-4 font-semibold text-xs text-ink">{log.action}</td>
                <td className="py-3 px-4 text-xs text-muted">
                  {log.entityType}
                  {log.entityId ? ` (${log.entityId.slice(0, 8)})` : ""}
                </td>
                <td className="py-3 px-4 text-xs text-muted max-w-md truncate">
                  {JSON.stringify(log.details)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
