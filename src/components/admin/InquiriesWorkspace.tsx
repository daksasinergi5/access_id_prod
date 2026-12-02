"use client";

import { useState } from "react";
import { INQUIRY_STATUSES, type InquiryStatus } from "@/lib/validation";

export type InquiryRow = {
  id: string;
  referenceCode: string;
  fullName: string;
  company: string;
  email: string;
  whatsapp: string;
  serviceSlug: string;
  eventType: string;
  estimatedDate: string;
  estimatedAttendees: string;
  location: string;
  budgetRange: string;
  projectBrief: string;
  status: string;
  assignedTo: string | null;
  sourceLocale: string;
  createdAt: string;
};

type SalesUser = {
  id: string;
  name: string;
  roleName: string;
};

type ActivityRow = {
  id: string;
  actionType: string;
  note: string;
  fromStatus: string | null;
  toStatus: string | null;
  createdAt: string;
  actorName: string | null;
};

export function InquiriesWorkspace({
  initialInquiries,
  assignableUsers,
}: {
  initialInquiries: InquiryRow[];
  assignableUsers: SalesUser[];
}) {
  const [items, setItems] = useState<InquiryRow[]>(initialInquiries);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [selectedId, setSelectedId] = useState<string>(initialInquiries[0]?.id || "");
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  const filtered = items
    .filter((i) => !statusFilter || i.status === statusFilter)
    .filter(
      (i) =>
        !search.trim() ||
        i.company.toLowerCase().includes(search.toLowerCase()) ||
        i.fullName.toLowerCase().includes(search.toLowerCase()) ||
        i.referenceCode.toLowerCase().includes(search.toLowerCase()) ||
        i.serviceSlug.toLowerCase().includes(search.toLowerCase()),
    );

  const selected = items.find((i) => i.id === selectedId) ?? filtered[0] ?? null;

  const loadActivities = async (id: string) => {
    setSelectedId(id);
    setLoadingActivities(true);
    try {
      const res = await fetch(`/api/inquiries/${id}`);
      if (res.ok) {
        const data = await res.json();
        setActivities(data.activities || []);
      }
    } finally {
      setLoadingActivities(false);
    }
  };

  const updateInquiry = async (payload: {
    status?: InquiryStatus;
    assignedTo?: string | null;
    note?: string;
  }) => {
    if (!selected) return;
    setSaving(true);
    setFeedback("");
    try {
      const res = await fetch(`/api/inquiries/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setItems((prev) =>
          prev.map((row) =>
            row.id === selected.id
              ? {
                  ...row,
                  status: data.inquiry.status,
                  assignedTo: data.inquiry.assignedTo,
                }
              : row,
          ),
        );
        setNoteInput("");
        setFeedback("Inquiry updated.");
        await loadActivities(selected.id);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter & Export Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, service, or ref..."
            aria-label="Search inquiries"
            className="min-h-[42px] px-3.5 bg-surface border border-border text-sm text-ink rounded-[var(--radius-admin)] w-64"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by pipeline stage"
            className="min-h-[42px] px-3 bg-surface border border-border text-sm text-ink rounded-[var(--radius-admin)]"
          >
            <option value="">All stages ({items.length})</option>
            {INQUIRY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st.replace("_", " ")} ({items.filter((i) => i.status === st).length})
              </option>
            ))}
          </select>
        </div>

        <a
          href={`/api/inquiries?format=csv${statusFilter ? `&status=${statusFilter}` : ""}`}
          className="inline-flex items-center justify-center min-h-[42px] px-4 border border-ink text-ink text-sm font-semibold hover:bg-ink hover:text-canvas transition-colors rounded-[var(--radius-admin)] self-start md:self-auto"
        >
          Export CSV
        </a>
      </div>

      {/* Pipeline Table + Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-surface border border-border rounded-[var(--radius-admin)] overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted">
              No inquiries match the current search or stage filter.
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {filtered.map((row) => {
                const isSelected = selected?.id === row.id;
                return (
                  <li key={row.id}>
                    <button
                      type="button"
                      onClick={() => loadActivities(row.id)}
                      className={`w-full text-left p-4 transition-colors ${
                        isSelected ? "bg-canvas" : "hover:bg-canvas/50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-brand tabular-nums">
                            {row.referenceCode}
                          </p>
                          <p className="font-semibold text-sm text-ink truncate">
                            {row.company}
                          </p>
                          <p className="text-xs text-muted truncate">
                            {row.eventType} &middot; {row.fullName}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold uppercase px-2 py-0.5 bg-surface border border-border rounded-[4px]">
                          {row.status.replace("_", " ")}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="lg:col-span-6">
          {selected ? (
            <div className="bg-surface border border-border p-6 space-y-6 rounded-[var(--radius-admin)]">
              <div className="pb-4 border-b border-border flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-brand tabular-nums">
                    {selected.referenceCode}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-ink">
                    {selected.company}
                  </h2>
                  <p className="text-sm text-muted">
                    {selected.fullName} &middot; {selected.email} &middot; {selected.whatsapp}
                  </p>
                </div>
                {feedback && (
                  <span className="text-xs font-semibold text-success">{feedback}</span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="inq-status"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1"
                  >
                    Pipeline Stage
                  </label>
                  <select
                    id="inq-status"
                    disabled={saving}
                    value={selected.status}
                    onChange={(e) =>
                      updateInquiry({ status: e.target.value as InquiryStatus })
                    }
                    className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm text-ink rounded-[var(--radius-admin)]"
                  >
                    {INQUIRY_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="inq-assignee"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1"
                  >
                    Account Manager
                  </label>
                  <select
                    id="inq-assignee"
                    disabled={saving}
                    value={selected.assignedTo || ""}
                    onChange={(e) =>
                      updateInquiry({ assignedTo: e.target.value || null })
                    }
                    className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm text-ink rounded-[var(--radius-admin)]"
                  >
                    <option value="">Unassigned</option>
                    {assignableUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.roleName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs bg-canvas p-4 border border-border rounded-[var(--radius-admin)]">
                <div>
                  <dt className="text-muted">Event Type</dt>
                  <dd className="font-semibold text-ink">{selected.eventType}</dd>
                </div>
                <div>
                  <dt className="text-muted">Service</dt>
                  <dd className="font-semibold text-ink">{selected.serviceSlug || "General"}</dd>
                </div>
                <div>
                  <dt className="text-muted">Estimated Date</dt>
                  <dd className="font-semibold text-ink">{selected.estimatedDate || "-"}</dd>
                </div>
                <div>
                  <dt className="text-muted">Location / Audience</dt>
                  <dd className="font-semibold text-ink">
                    {selected.location || "-"} / {selected.estimatedAttendees || "-"}
                  </dd>
                </div>
              </dl>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Project Brief
                </p>
                <p className="text-sm text-ink leading-relaxed whitespace-pre-line">
                  {selected.projectBrief}
                </p>
              </div>

              {/* Internal Note Form */}
              <div className="space-y-2 pt-4 border-t border-border">
                <label
                  htmlFor="inq-note"
                  className="block text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  Add Internal Note
                </label>
                <div className="flex gap-2">
                  <input
                    id="inq-note"
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Record follow-up call or proposal status..."
                    className="flex-1 min-h-[42px] px-3 bg-canvas border border-border text-sm text-ink rounded-[var(--radius-admin)]"
                  />
                  <button
                    type="button"
                    disabled={saving || !noteInput.trim()}
                    onClick={() => updateInquiry({ note: noteInput })}
                    className="min-h-[42px] px-4 bg-ink text-canvas text-sm font-semibold hover:bg-brand disabled:opacity-50 rounded-[var(--radius-admin)]"
                  >
                    Add Note
                  </button>
                </div>
              </div>

              {/* Activity Timeline */}
              <div className="space-y-2 pt-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Activity History
                </p>
                {loadingActivities ? (
                  <p className="text-xs text-muted">Loading activity history...</p>
                ) : activities.length === 0 ? (
                  <p className="text-xs text-muted">
                    Select this inquiry or add a note to inspect its history.
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {activities.map((a) => (
                      <li key={a.id} className="p-2.5 bg-canvas border border-border rounded-[6px]">
                        <p className="text-ink font-medium">{a.note}</p>
                        <p className="text-muted mt-0.5">
                          {a.actorName || "System"} &middot;{" "}
                          {new Date(a.createdAt).toLocaleString("en-GB")}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <div className="p-8 bg-surface border border-border rounded-[var(--radius-admin)] text-sm text-muted">
              Select an inquiry to inspect details and update its pipeline stage.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
