"use client";

import { useState } from "react";
import type { ServiceContentBundle } from "@/db/schema";

export type ServiceAdminRow = {
  id: string;
  slug: string;
  sortOrder: number;
  status: string;
  hasUnpublishedChanges: boolean;
  draftContent: ServiceContentBundle;
};

export function ServicesManager({
  initialServices,
  canPublish,
}: {
  initialServices: ServiceAdminRow[];
  canPublish: boolean;
}) {
  const [list, setList] = useState<ServiceAdminRow[]>(initialServices);
  const [selectedId, setSelectedId] = useState(initialServices[0]?.id || "");
  const [lang, setLang] = useState<"id" | "en">("id");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const active = list.find((s) => s.id === selectedId) ?? null;

  const patchLocal = (field: "title" | "eyebrow" | "tagline" | "intro", value: string) => {
    if (!active) return;
    setList((prev) =>
      prev.map((s) =>
        s.id === active.id
          ? {
              ...s,
              hasUnpublishedChanges: true,
              draftContent: {
                ...s.draftContent,
                [lang]: { ...s.draftContent[lang], [field]: value },
              },
            }
          : s,
      ),
    );
  };

  const saveService = async (action: "save_draft" | "publish") => {
    if (!active) return;
    setSaving(true);
    setMsg("");
    setErr("");
    try {
      const res = await fetch("/api/admin/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: active.id,
          sortOrder: active.sortOrder,
          draftContent: active.draftContent,
          action,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Unable to save service.");
        return;
      }
      setList((prev) =>
        prev.map((s) =>
          s.id === active.id
            ? {
                ...s,
                status: data.service.status,
                hasUnpublishedChanges: data.service.hasUnpublishedChanges,
              }
            : s,
        ),
      );
      setMsg(
        action === "publish"
          ? `Published "${active.slug}" to live website.`
          : `Saved draft revision for "${active.slug}" (live content preserved).`,
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {msg && (
        <div role="status" className="p-3.5 text-sm bg-surface border border-success rounded-[var(--radius-admin)]">
          <strong className="text-success">Done: </strong>
          {msg}
        </div>
      )}
      {err && (
        <div role="alert" className="p-3.5 text-sm bg-[#fef2f2] border border-error rounded-[var(--radius-admin)]">
          <strong className="text-error">Error: </strong>
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-surface border border-border rounded-[var(--radius-admin)] overflow-hidden">
          <div className="px-4 py-3 border-b border-border text-xs font-semibold uppercase tracking-wider text-muted">
            Services ({list.length})
          </div>
          <ul className="divide-y divide-border">
            {list.map((svc) => (
              <li key={svc.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(svc.id)}
                  className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-2 ${
                    svc.id === selectedId ? "bg-canvas" : "hover:bg-canvas/50"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">
                      {svc.sortOrder}. {svc.draftContent.id.title}
                    </p>
                    <p className="text-xs text-muted">/services/{svc.slug}</p>
                  </div>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px] border border-border bg-surface uppercase">
                    {svc.hasUnpublishedChanges ? "Draft" : svc.status}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-8">
          {active ? (
            <div className="bg-surface border border-border p-6 space-y-5 rounded-[var(--radius-admin)]">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">
                    {active.draftContent[lang].title}
                  </h2>
                  <p className="text-xs text-muted">Slug: /{lang}/services/{active.slug}</p>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="svc-title" className="block text-xs font-semibold uppercase text-muted mb-1">
                    Title ({lang.toUpperCase()})
                  </label>
                  <input
                    id="svc-title"
                    value={active.draftContent[lang].title}
                    onChange={(e) => patchLocal("title", e.target.value)}
                    className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
                  />
                </div>
                <div>
                  <label htmlFor="svc-eyebrow" className="block text-xs font-semibold uppercase text-muted mb-1">
                    Eyebrow ({lang.toUpperCase()})
                  </label>
                  <input
                    id="svc-eyebrow"
                    value={active.draftContent[lang].eyebrow}
                    onChange={(e) => patchLocal("eyebrow", e.target.value)}
                    className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="svc-tagline" className="block text-xs font-semibold uppercase text-muted mb-1">
                  Tagline
                </label>
                <input
                  id="svc-tagline"
                  value={active.draftContent[lang].tagline}
                  onChange={(e) => patchLocal("tagline", e.target.value)}
                  className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
                />
              </div>

              <div>
                <label htmlFor="svc-intro" className="block text-xs font-semibold uppercase text-muted mb-1">
                  Introduction
                </label>
                <textarea
                  id="svc-intro"
                  rows={4}
                  value={active.draftContent[lang].intro}
                  onChange={(e) => patchLocal("intro", e.target.value)}
                  className="w-full p-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
                />
              </div>

              <div className="flex flex-wrap justify-between items-center gap-3 pt-4 border-t border-border">
                <a
                  href={`/${lang}/services/${active.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-muted underline underline-offset-4 hover:text-ink"
                >
                  View live service page &rarr;
                </a>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveService("save_draft")}
                    className="min-h-[42px] px-4 border border-ink text-ink text-sm font-semibold hover:bg-canvas rounded-[var(--radius-admin)]"
                  >
                    Save Draft
                  </button>
                  {canPublish && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => saveService("publish")}
                      className="min-h-[42px] px-5 bg-brand text-white text-sm font-semibold hover:bg-brand-hover rounded-[var(--radius-admin)]"
                    >
                      Publish Service
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
