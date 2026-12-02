"use client";

import { useState } from "react";
import type { ProjectContentBundle } from "@/db/schema";

export type ProjectAdminRow = {
  id: string;
  slug: string;
  year: number;
  location: string;
  clientDisplayName: string;
  categoryId: string | null;
  isFeatured: boolean;
  isVerified: boolean;
  verificationNote: string;
  status: string;
  hasUnpublishedChanges: boolean;
  draftContent: ProjectContentBundle;
};

type CategoryOpt = { id: string; nameId: string };
type RevRow = { id: string; entityId: string; versionNumber: number; changeNote: string; createdAt: string };

export function ProjectsManager({
  initialProjects,
  categories,
  revisions,
  canCreate,
  canPublish,
}: {
  initialProjects: ProjectAdminRow[];
  categories: CategoryOpt[];
  revisions: RevRow[];
  canCreate: boolean;
  canPublish: boolean;
}) {
  const [list, setList] = useState<ProjectAdminRow[]>(initialProjects);
  const [selectedId, setSelectedId] = useState(initialProjects[0]?.id || "");
  const [lang, setLang] = useState<"id" | "en">("id");
  const [creating, setCreating] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  const [newTitleId, setNewTitleId] = useState("");
  const [newTitleEn, setNewTitleEn] = useState("");
  const [newYear, setNewYear] = useState(2026);
  const [newLocation, setNewLocation] = useState("Jakarta");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const active = list.find((p) => p.id === selectedId) ?? null;

  const createDraftProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    setErr("");
    try {
      const slug = newSlug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-");
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          categoryId: categories[0]?.id ?? null,
          clientDisplayName: "[Client Name Pending Verification]",
          year: Number(newYear) || 2026,
          location: newLocation,
          isFeatured: false,
          isVerified: false,
          verificationNote: "Created as CMS draft. Complete documentation and verify facts before publishing.",
          serviceIds: [],
          draftContent: {
            documentationMediaIds: [],
            id: {
              title: newTitleId.trim(),
              subtitle: "Ringkasan proyek draf.",
              overview: "",
              challenge: "",
              approach: "",
              execution: "",
              impact: [],
              technicalSpecs: [],
            },
            en: {
              title: (newTitleEn || newTitleId).trim(),
              subtitle: "Draft case study summary.",
              overview: "",
              challenge: "",
              approach: "",
              execution: "",
              impact: [],
              technicalSpecs: [],
            },
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Unable to create draft project.");
        return;
      }
      setList((prev) => [data.project, ...prev]);
      setSelectedId(data.project.id);
      setCreating(false);
      setNewSlug("");
      setNewTitleId("");
      setNewTitleEn("");
      setMsg(`Created draft project "${data.project.slug}" (hidden from public site until published).`);
    } finally {
      setSaving(false);
    }
  };

  const updateProjectField = (field: keyof ProjectContentBundle["id"], value: string) => {
    if (!active) return;
    setList((prev) =>
      prev.map((p) =>
        p.id === active.id
          ? {
              ...p,
              hasUnpublishedChanges: true,
              draftContent: {
                ...p.draftContent,
                [lang]: { ...p.draftContent[lang], [field]: value },
              },
            }
          : p,
      ),
    );
  };

  const saveProject = async (action: "save_draft" | "publish" | "unpublish") => {
    if (!active) return;
    setSaving(true);
    setMsg("");
    setErr("");
    try {
      const res = await fetch("/api/admin/projects", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: active.id,
          action,
          clientDisplayName: active.clientDisplayName,
          year: active.year,
          location: active.location,
          isFeatured: active.isFeatured,
          isVerified: active.isVerified,
          verificationNote: active.verificationNote,
          draftContent: active.draftContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Unable to update project.");
        return;
      }
      setList((prev) =>
        prev.map((p) => (p.id === active.id ? { ...p, ...data.project } : p)),
      );
      setMsg(
        action === "publish"
          ? `Published "${active.slug}" to public portfolio.`
          : action === "unpublish"
            ? `Moved "${active.slug}" back to draft (hidden from public site).`
            : `Saved draft changes for "${active.slug}" without altering live version.`,
      );
    } finally {
      setSaving(false);
    }
  };

  const restoreRevision = async (revId: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/revisions/${revId}/restore`, { method: "POST" });
      if (res.ok) {
        window.location.reload();
      }
    } finally {
      setSaving(false);
    }
  };

  const activeRevs = active ? revisions.filter((r) => r.entityId === active.id).slice(0, 5) : [];

  return (
    <div className="space-y-5">
      {msg && (
        <div role="status" className="p-3.5 text-sm bg-surface border border-success rounded-[var(--radius-admin)]">
          <strong className="text-success">Updated: </strong>
          {msg}
        </div>
      )}
      {err && (
        <div role="alert" className="p-3.5 text-sm bg-[#fef2f2] border border-error rounded-[var(--radius-admin)]">
          <strong className="text-error">Error: </strong>
          {err}
        </div>
      )}

      {canCreate && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="min-h-[42px] px-4 bg-ink text-canvas text-sm font-semibold hover:bg-brand rounded-[var(--radius-admin)]"
          >
            {creating ? "Cancel New Project" : "+ New Draft Project"}
          </button>
        </div>
      )}

      {creating && (
        <form
          onSubmit={createDraftProject}
          className="bg-surface border border-border p-6 grid grid-cols-1 md:grid-cols-2 gap-4 rounded-[var(--radius-admin)]"
        >
          <div className="md:col-span-2">
            <h2 className="font-display text-lg font-bold text-ink">Create New Case Study Draft</h2>
          </div>
          <div>
            <label htmlFor="new-slug" className="block text-xs font-semibold uppercase text-muted mb-1">
              URL Slug
            </label>
            <input
              id="new-slug"
              required
              placeholder="national-summit-2026"
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
            />
          </div>
          <div>
            <label htmlFor="new-year" className="block text-xs font-semibold uppercase text-muted mb-1">
              Year & Location
            </label>
            <div className="flex gap-2">
              <input
                id="new-year"
                type="number"
                value={newYear}
                onChange={(e) => setNewYear(Number(e.target.value))}
                className="w-28 min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
              />
              <input
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                className="flex-1 min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="new-title-id" className="block text-xs font-semibold uppercase text-muted mb-1">
              Title (ID)
            </label>
            <input
              id="new-title-id"
              required
              value={newTitleId}
              onChange={(e) => setNewTitleId(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
            />
          </div>
          <div>
            <label htmlFor="new-title-en" className="block text-xs font-semibold uppercase text-muted mb-1">
              Title (EN)
            </label>
            <input
              id="new-title-en"
              required
              value={newTitleEn}
              onChange={(e) => setNewTitleEn(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
            />
          </div>
          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] px-5 bg-brand text-white text-sm font-semibold hover:bg-brand-hover rounded-[var(--radius-admin)]"
            >
              Create Draft
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-surface border border-border rounded-[var(--radius-admin)] overflow-hidden">
          <div className="px-4 py-3 border-b border-border text-xs font-semibold uppercase text-muted">
            Case Studies ({list.length})
          </div>
          <ul className="divide-y divide-border">
            {list.map((proj) => (
              <li key={proj.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(proj.id)}
                  className={`w-full text-left px-4 py-3.5 flex items-start justify-between gap-2 ${
                    proj.id === selectedId ? "bg-canvas" : "hover:bg-canvas/50"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">
                      {proj.draftContent.id.title}
                    </p>
                    <p className="text-xs text-muted truncate">
                      {proj.year} &middot; {proj.location}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-[4px] uppercase ${
                      proj.status === "published"
                        ? "bg-[#ecfdf5] text-[#065f46]"
                        : "bg-[#fef3c7] text-[#92400e]"
                    }`}
                  >
                    {proj.status}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-8 space-y-5">
          {active && (
            <div className="bg-surface border border-border p-6 space-y-5 rounded-[var(--radius-admin)]">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">
                    {active.draftContent[lang].title}
                  </h2>
                  <p className="text-xs text-muted">
                    /works/{active.slug} &middot; Status: {active.status}
                  </p>
                </div>
                <div className="flex gap-2">
                  {(["id", "en"] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLang(l)}
                      className={`min-h-[36px] px-3 text-xs font-semibold uppercase border rounded-[6px] ${
                        lang === l
                          ? "bg-ink text-canvas border-ink"
                          : "bg-canvas text-ink border-border"
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-5 text-sm">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={active.isFeatured}
                    onChange={(e) =>
                      setList((prev) =>
                        prev.map((p) =>
                          p.id === active.id ? { ...p, isFeatured: e.target.checked } : p,
                        ),
                      )
                    }
                    className="w-4 h-4 accent-brand"
                  />
                  Featured on Homepage
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={active.isVerified}
                    onChange={(e) =>
                      setList((prev) =>
                        prev.map((p) =>
                          p.id === active.id ? { ...p, isVerified: e.target.checked } : p,
                        ),
                      )
                    }
                    className="w-4 h-4 accent-brand"
                  />
                  Factual Claims & Photos Verified
                </label>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="proj-title" className="block text-xs font-semibold uppercase text-muted mb-1">
                    Project Title ({lang.toUpperCase()})
                  </label>
                  <input
                    id="proj-title"
                    value={active.draftContent[lang].title}
                    onChange={(e) => updateProjectField("title", e.target.value)}
                    className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
                  />
                </div>
                <div>
                  <label htmlFor="proj-overview" className="block text-xs font-semibold uppercase text-muted mb-1">
                    Overview
                  </label>
                  <textarea
                    id="proj-overview"
                    rows={3}
                    value={active.draftContent[lang].overview}
                    onChange={(e) => updateProjectField("overview", e.target.value)}
                    className="w-full p-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="proj-challenge" className="block text-xs font-semibold uppercase text-muted mb-1">
                      The Challenge
                    </label>
                    <textarea
                      id="proj-challenge"
                      rows={3}
                      value={active.draftContent[lang].challenge}
                      onChange={(e) => updateProjectField("challenge", e.target.value)}
                      className="w-full p-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
                    />
                  </div>
                  <div>
                    <label htmlFor="proj-approach" className="block text-xs font-semibold uppercase text-muted mb-1">
                      Our Approach
                    </label>
                    <textarea
                      id="proj-approach"
                      rows={3}
                      value={active.draftContent[lang].approach}
                      onChange={(e) => updateProjectField("approach", e.target.value)}
                      className="w-full p-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap justify-between items-center gap-3 pt-4 border-t border-border">
                <div className="flex gap-2">
                  {active.status === "published" && (
                    <a
                      href={`/${lang}/works/${active.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-muted underline underline-offset-4 hover:text-ink"
                    >
                      View live case study &rarr;
                    </a>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveProject("save_draft")}
                    className="min-h-[42px] px-4 border border-ink text-ink text-sm font-semibold hover:bg-canvas rounded-[var(--radius-admin)]"
                  >
                    Save Draft
                  </button>
                  {canPublish && active.status === "published" && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => saveProject("unpublish")}
                      className="min-h-[42px] px-4 border border-border text-muted text-sm font-semibold hover:border-error hover:text-error rounded-[var(--radius-admin)]"
                    >
                      Unpublish
                    </button>
                  )}
                  {canPublish && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => saveProject("publish")}
                      className="min-h-[42px] px-5 bg-brand text-white text-sm font-semibold hover:bg-brand-hover rounded-[var(--radius-admin)]"
                    >
                      Publish Case Study
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeRevs.length > 0 && (
            <div className="bg-surface border border-border p-5 space-y-3 rounded-[var(--radius-admin)]">
              <h3 className="font-display text-sm font-semibold text-ink">
                Case Study Revision History
              </h3>
              <ul className="divide-y divide-border text-xs">
                {activeRevs.map((rev) => (
                  <li key={rev.id} className="py-2 flex items-center justify-between gap-2">
                    <span>
                      <strong>v{rev.versionNumber}</strong> &middot; {rev.changeNote} (
                      {new Date(rev.createdAt).toLocaleString("en-GB")})
                    </span>
                    {canPublish && (
                      <button
                        type="button"
                        onClick={() => restoreRevision(rev.id)}
                        className="px-3 py-1 border border-border font-semibold hover:border-ink rounded-[6px]"
                      >
                        Restore
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
