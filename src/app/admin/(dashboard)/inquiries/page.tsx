import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { inquiries, roles, users } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { requireAuthPage } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/auth/permissions";
import { InquiriesWorkspace } from "@/components/admin/InquiriesWorkspace";

export default async function AdminInquiriesPage() {
  const user = await requireAuthPage();
  await ensureInitialized();

  if (!hasPermission(user.permissions, PERMISSIONS.INQUIRIES_MANAGE)) {
    return (
      <div className="p-6 bg-surface border border-border rounded-[var(--radius-admin)] text-sm text-muted">
        Permission denied: Client RFP data is restricted to Sales and Super Admin roles.
      </div>
    );
  }

  const [rows, staff] = await Promise.all([
    db.select().from(inquiries).orderBy(desc(inquiries.createdAt)),
    db
      .select({ id: users.id, name: users.name, roleName: roles.name })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.isActive, true)),
  ]);

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-border space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Sales / RFP Pipeline
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">Inquiry Pipeline</h1>
        <p className="text-sm text-muted">
          Manage incoming proposal requests, assign account managers, track pipeline stages, and
          export CSV reports.
        </p>
      </header>

      <InquiriesWorkspace
        initialInquiries={rows.map((r) => ({
          id: r.id,
          referenceCode: r.referenceCode,
          fullName: r.fullName,
          company: r.company,
          email: r.email,
          whatsapp: r.whatsapp,
          serviceSlug: r.serviceSlug,
          eventType: r.eventType,
          estimatedDate: r.estimatedDate,
          estimatedAttendees: r.estimatedAttendees,
          location: r.location,
          budgetRange: r.budgetRange,
          projectBrief: r.projectBrief,
          status: r.status,
          assignedTo: r.assignedTo,
          sourceLocale: r.sourceLocale,
          createdAt: r.createdAt.toISOString(),
        }))}
        assignableUsers={staff}
      />
    </div>
  );
}
