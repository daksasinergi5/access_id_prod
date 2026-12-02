"use client";

import { useState } from "react";
import { HiOutlinePhoto, HiOutlineArrowUpTray, HiOutlineTrash } from "react-icons/hi2";

type ClientItem = {
  id: string;
  name: string;
  industryId: string;
  logoMediaId: string | null;
  logoUrl: string | null;
  status: string;
  isVerified: boolean;
  verificationNote: string;
};

type TestimonialItem = {
  id: string;
  authorName: string;
  authorRoleId: string;
  quoteId: string;
  isApproved: boolean;
  isVerified: boolean;
  status: string;
};

type MediaOption = {
  id: string;
  filename: string;
  url: string;
  mediaType: string;
};

export function ClientsManager({
  initialClients,
  initialTestimonials,
  mediaOptions,
  canCreate,
  canPublish,
  canUploadMedia,
}: {
  initialClients: ClientItem[];
  initialTestimonials: TestimonialItem[];
  mediaOptions: MediaOption[];
  canCreate: boolean;
  canPublish: boolean;
  canUploadMedia: boolean;
}) {
  const [clientList, setClientList] = useState(initialClients);
  const [testiList, setTestiList] = useState(initialTestimonials);
  const [availableMedia, setAvailableMedia] = useState(mediaOptions);

  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("");
  const [newLogoMediaId, setNewLogoMediaId] = useState("");
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const uploadLogoFile = async (file: File, label: string): Promise<MediaOption | null> => {
    setErr("");
    setMsg("");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "clients");
    fd.append("mediaType", "logo");
    fd.append("altId", `Logo ${label}`);
    fd.append("altEn", `${label} logo`);

    const res = await fetch("/api/admin/media", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Gagal mengunggah logo.");
      return null;
    }
    const uploaded: MediaOption = {
      id: data.asset.id,
      filename: data.asset.filename,
      url: data.asset.url,
      mediaType: data.asset.mediaType,
    };
    setAvailableMedia((prev) => [uploaded, ...prev]);
    return uploaded;
  };

  const addClient = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr("");
    setMsg("");

    const form = e.currentTarget;
    const fileInput = form.elements.namedItem("newLogoFile") as HTMLInputElement | null;
    const pickedFile = fileInput?.files?.[0] ?? null;

    let logoMediaId = newLogoMediaId || null;
    if (pickedFile && canUploadMedia) {
      setUploadingFor("new");
      const uploaded = await uploadLogoFile(pickedFile, name || "Client");
      setUploadingFor(null);
      if (!uploaded) return;
      logoMediaId = uploaded.id;
    }

    const res = await fetch("/api/admin/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        industryId: industry,
        industryEn: industry,
        logoMediaId,
        isVerified: false,
        verificationNote: "Pending official client logo guideline sign-off.",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Unable to add client.");
      return;
    }
    setClientList((prev) => [...prev, data.client]);
    setName("");
    setIndustry("");
    setNewLogoMediaId("");
    form.reset();
    setMsg(`Client "${data.client.name}" added as draft.`);
  };

  const updateClientLogo = async (clientId: string, logoMediaId: string | null) => {
    setErr("");
    setMsg("");
    const res = await fetch("/api/admin/clients", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: clientId, logoMediaId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to update client logo.");
      return;
    }
    setClientList((prev) =>
      prev.map((row) =>
        row.id === clientId
          ? { ...row, logoMediaId: data.client.logoMediaId, logoUrl: data.client.logoUrl }
          : row,
      ),
    );
    setMsg(logoMediaId ? "Client logo updated." : "Client logo removed.");
  };

  const handleRowLogoUpload = async (client: ClientItem, file: File) => {
    setUploadingFor(client.id);
    try {
      const uploaded = await uploadLogoFile(file, client.name);
      if (uploaded) {
        await updateClientLogo(client.id, uploaded.id);
      }
    } finally {
      setUploadingFor(null);
    }
  };

  const toggleClientPublish = async (c: ClientItem) => {
    setErr("");
    const nextStatus = c.status === "published" ? "draft" : "published";
    const res = await fetch("/api/admin/clients", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: c.id,
        status: nextStatus,
        isVerified: nextStatus === "published",
        isFeatured: true,
      }),
    });
    if (res.ok) {
      setClientList((prev) =>
        prev.map((row) => (row.id === c.id ? { ...row, status: nextStatus } : row)),
      );
      setMsg(`Updated "${c.name}" to ${nextStatus}.`);
    }
  };

  const toggleTestimonialApprove = async (t: TestimonialItem) => {
    const nextApproved = !t.isApproved;
    const res = await fetch("/api/admin/clients", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "testimonial",
        id: t.id,
        isApproved: nextApproved,
        isVerified: nextApproved,
        status: nextApproved ? "published" : "draft",
      }),
    });
    if (res.ok) {
      setTestiList((prev) =>
        prev.map((row) =>
          row.id === t.id
            ? {
                ...row,
                isApproved: nextApproved,
                isVerified: nextApproved,
                status: nextApproved ? "published" : "draft",
              }
            : row,
        ),
      );
      setMsg("Updated testimonial approval state.");
    }
  };

  return (
    <div className="space-y-8">
      {msg && (
        <div
          role="status"
          className="p-3.5 text-sm bg-surface border border-success rounded-[var(--radius-admin)]"
        >
          {msg}
        </div>
      )}
      {err && (
        <div
          role="alert"
          className="p-3.5 text-sm bg-[#fef2f2] border border-error rounded-[var(--radius-admin)]"
        >
          <strong className="text-error">Error: </strong>
          {err}
        </div>
      )}

      {canCreate && (
        <form
          onSubmit={addClient}
          className="bg-surface border border-border p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end rounded-[var(--radius-admin)]"
        >
          <div className="md:col-span-3">
            <label
              htmlFor="client-name"
              className="block text-xs font-semibold uppercase text-muted mb-1"
            >
              Client / Partner Name
            </label>
            <input
              id="client-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="client-ind"
              className="block text-xs font-semibold uppercase text-muted mb-1"
            >
              Industry Sector
            </label>
            <input
              id="client-ind"
              required
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="client-logo-select"
              className="block text-xs font-semibold uppercase text-muted mb-1"
            >
              Media Library Logo
            </label>
            <select
              id="client-logo-select"
              value={newLogoMediaId}
              onChange={(e) => setNewLogoMediaId(e.target.value)}
              className="w-full min-h-[42px] px-2.5 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
            >
              <option value="">No logo yet</option>
              {availableMedia.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.filename}
                </option>
              ))}
            </select>
          </div>

          {canUploadMedia && (
            <div className="md:col-span-2">
              <label
                htmlFor="client-logo-file"
                className="block text-xs font-semibold uppercase text-muted mb-1"
              >
                Or Upload Logo
              </label>
              <input
                id="client-logo-file"
                name="newLogoFile"
                type="file"
                accept="image/svg+xml,image/png,image/webp,image/jpeg"
                className="w-full text-xs file:mr-2 file:py-2 file:px-2.5 file:border file:border-border file:bg-canvas file:text-xs file:font-semibold"
              />
            </div>
          )}

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={uploadingFor === "new"}
              className="w-full min-h-[42px] px-4 bg-brand-navy text-white text-sm font-semibold hover:bg-brand disabled:opacity-60 rounded-[var(--radius-admin)]"
            >
              {uploadingFor === "new" ? "Uploading..." : "Add Draft Client"}
            </button>
          </div>
        </form>
      )}

      <section className="bg-surface border border-border rounded-[var(--radius-admin)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border font-display text-base font-semibold">
          Clients Directory ({clientList.length})
        </div>
        <ul className="divide-y divide-border">
          {clientList.map((c) => (
            <li
              key={c.id}
              className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4 min-w-0">
                {/* Logo Media Preview */}
                <div className="w-24 h-16 shrink-0 bg-canvas border border-border rounded-[6px] flex items-center justify-center p-2 overflow-hidden">
                  {c.logoUrl ? (
                    <img
                      src={c.logoUrl}
                      alt={`${c.name} logo`}
                      width={96}
                      height={64}
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <HiOutlinePhoto
                      aria-hidden="true"
                      className="w-6 h-6 text-muted/60"
                    />
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <p className="font-semibold text-sm text-ink">{c.name}</p>
                  <p className="text-xs text-muted">{c.industryId}</p>
                  {c.verificationNote && (
                    <p className="text-xs text-muted">{c.verificationNote}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {/* Pick existing media logo */}
                <select
                  aria-label={`Select logo for ${c.name}`}
                  value={c.logoMediaId || ""}
                  onChange={(e) => updateClientLogo(c.id, e.target.value || null)}
                  className="min-h-[36px] max-w-[160px] px-2 bg-canvas border border-border text-xs rounded-[6px]"
                >
                  <option value="">No logo</option>
                  {availableMedia.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.filename}
                    </option>
                  ))}
                </select>

                {/* Direct upload logo button */}
                {canUploadMedia && (
                  <label className="inline-flex items-center gap-1.5 min-h-[36px] px-3 text-xs font-semibold border border-border bg-canvas text-ink hover:border-ink rounded-[6px]">
                    <HiOutlineArrowUpTray aria-hidden="true" className="w-3.5 h-3.5" />
                    <span>{uploadingFor === c.id ? "Uploading..." : "Upload Logo"}</span>
                    <input
                      type="file"
                      accept="image/svg+xml,image/png,image/webp,image/jpeg"
                      className="sr-only"
                      disabled={uploadingFor === c.id}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleRowLogoUpload(c, file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                )}

                {c.logoMediaId && (
                  <button
                    type="button"
                    onClick={() => updateClientLogo(c.id, null)}
                    aria-label={`Remove logo for ${c.name}`}
                    className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] border border-border text-muted hover:text-error hover:border-error rounded-[6px]"
                  >
                    <HiOutlineTrash aria-hidden="true" className="w-4 h-4" />
                  </button>
                )}

                <span className="text-xs uppercase font-semibold px-2 py-1 bg-canvas border border-border rounded-[4px]">
                  {c.status}
                </span>

                {canPublish && (
                  <button
                    type="button"
                    onClick={() => toggleClientPublish(c)}
                    className="min-h-[36px] px-3 text-xs font-semibold border border-ink text-ink hover:bg-ink hover:text-canvas rounded-[6px]"
                  >
                    {c.status === "published" ? "Move to Draft" : "Approve & Publish"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-surface border border-border rounded-[var(--radius-admin)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border font-display text-base font-semibold">
          Testimonials Governance ({testiList.length})
        </div>
        <ul className="divide-y divide-border">
          {testiList.map((t) => (
            <li
              key={t.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 max-w-2xl">
                <p className="text-sm text-ink">{t.quoteId}</p>
                <p className="text-xs text-muted">
                  {t.authorName} &middot; {t.authorRoleId}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs uppercase font-semibold px-2 py-0.5 bg-canvas border border-border rounded-[4px]">
                  {t.isApproved ? "Approved & Live" : "Draft Only"}
                </span>
                {canPublish && (
                  <button
                    type="button"
                    onClick={() => toggleTestimonialApprove(t)}
                    className="min-h-[36px] px-3 text-xs font-semibold border border-ink text-ink hover:bg-ink hover:text-canvas rounded-[6px]"
                  >
                    {t.isApproved ? "Revoke Approval" : "Approve & Publish"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
