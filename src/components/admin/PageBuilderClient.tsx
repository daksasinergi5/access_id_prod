"use client";

import { useState } from "react";

export type SectionRow = {
  id: string;
  sectionKey: string;
  sectionType: string;
  layoutVariant: string;
  sortOrder: number;
  isVisible: boolean;
  draftData: Record<string, unknown>;
  publishedData: Record<string, unknown> | null;
  hasUnpublishedChanges: boolean;
};

export type RevisionRow = {
  id: string;
  entityId: string;
  versionNumber: number;
  changeNote: string;
  createdAt: string;
};

type Props = {
  pageSlug: string;
  initialSections: SectionRow[];
  revisions: RevisionRow[];
  canPublish: boolean;
};

export function PageBuilderClient({
  pageSlug,
  initialSections,
  revisions,
  canPublish,
}: Props) {
  const [sections, setSections] = useState<SectionRow[]>(initialSections);
  const [selectedId, setSelectedId] = useState<string>(initialSections[0]?.id || "");
  const [localeTab, setLocaleTab] = useState<"id" | "en">("id");
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const activeSection = sections.find((s) => s.id === selectedId) ?? null;

  const updateLocalField = (fieldKey: string, value: string) => {
    if (!activeSection) return;
    setSections((prev) =>
      prev.map((sec) => {
        if (sec.id !== activeSection.id) return sec;
        const currentLoc = (sec.draftData[localeTab] as Record<string, unknown>) || {};
        return {
          ...sec,
          hasUnpublishedChanges: true,
          draftData: {
            ...sec.draftData,
            [localeTab]: {
              ...currentLoc,
              [fieldKey]: value,
            },
          },
        };
      }),
    );
  };

  const persistSection = async (
    sec: SectionRow,
    action: "save_draft" | "publish",
    overrides?: Partial<SectionRow>,
  ) => {
    setSaving(true);
    setStatusMessage("");
    setErrorMessage("");
    try {
      const payload = {
        isVisible: overrides?.isVisible ?? sec.isVisible,
        sortOrder: overrides?.sortOrder ?? sec.sortOrder,
        layoutVariant: overrides?.layoutVariant ?? sec.layoutVariant,
        draftData: overrides?.draftData ?? sec.draftData,
        action,
      };
      const res = await fetch(
        `/api/admin/pages/${pageSlug}/sections/${sec.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Failed to update section.");
        return;
      }
      setSections((prev) =>
        prev.map((item) => (item.id === sec.id ? { ...item, ...data.section } : item)),
      );
      setStatusMessage(
        action === "publish"
          ? `Published "${sec.sectionKey}" to live website.`
          : `Saved draft for "${sec.sectionKey}" (live site unchanged).`,
      );
    } catch {
      setErrorMessage("Network error while saving section.");
    } finally {
      setSaving(false);
    }
  };

  const moveSection = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const reordered = [...sections];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    const updatedList = reordered.map((s, i) => ({ ...s, sortOrder: i + 1 }));
    setSections(updatedList);
    await Promise.all([
      persistSection(updatedList[index], canPublish ? "publish" : "save_draft", {
        sortOrder: updatedList[index].sortOrder,
      }),
      persistSection(updatedList[target], canPublish ? "publish" : "save_draft", {
        sortOrder: updatedList[target].sortOrder,
      }),
    ]);
  };

  const restoreRevision = async (revId: string) => {
    setSaving(true);
    setErrorMessage("");
    try {
      const res = await fetch(`/api/admin/revisions/${revId}/restore`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Failed to restore revision.");
        return;
      }
      setStatusMessage(`Restored revision v${data.restoredVersion} into draft. Reloading...`);
      window.location.reload();
    } finally {
      setSaving(false);
    }
  };

  const activeLocData =
    (activeSection?.draftData?.[localeTab] as Record<string, unknown>) || {};
  const editableStringFields = Object.entries(activeLocData).filter(
    ([, v]) => typeof v === "string",
  ) as [string, string][];

  const faqItems =
    activeSection?.sectionType === "faq" && Array.isArray(activeLocData.items)
      ? (activeLocData.items as { question: string; answer: string }[])
      : null;

  const updateFaqItems = (nextItems: { question: string; answer: string }[]) => {
    if (!activeSection) return;
    setSections((prev) =>
      prev.map((sec) => {
        if (sec.id !== activeSection.id) return sec;
        const currentLoc = (sec.draftData[localeTab] as Record<string, unknown>) || {};
        return {
          ...sec,
          hasUnpublishedChanges: true,
          draftData: {
            ...sec.draftData,
            [localeTab]: {
              ...currentLoc,
              items: nextItems,
            },
          },
        };
      }),
    );
  };

  const sectionRevisions = activeSection
    ? revisions.filter((r) => r.entityId === activeSection.id).slice(0, 6)
    : [];

  return (
    <div className="space-y-6">
      {statusMessage && (
        <div
          role="status"
          className="p-3.5 text-sm bg-surface border border-success text-ink rounded-[var(--radius-admin)]"
        >
          <strong className="text-success">Saved: </strong>
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div
          role="alert"
          className="p-3.5 text-sm bg-[#fef2f2] border border-error text-ink rounded-[var(--radius-admin)]"
        >
          <strong className="text-error">Error: </strong>
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Structured Section List (PRD Section 9.1) */}
        <div className="lg:col-span-5 bg-surface border border-border rounded-[var(--radius-admin)] overflow-hidden">
          <div className="px-4 py-3.5 border-b border-border flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-ink">
              Structured Sections ({sections.length})
            </h2>
            <span className="text-xs text-muted">Order & Visibility</span>
          </div>
          <ul className="divide-y divide-border">
            {sections.map((sec, idx) => {
              const selected = sec.id === selectedId;
              return (
                <li
                  key={sec.id}
                  className={`p-4 flex items-center justify-between gap-3 ${
                    selected ? "bg-canvas" : "bg-surface"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(sec.id)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold tabular-nums text-muted">
                        0{idx + 1}
                      </span>
                      <span className="font-semibold text-sm text-ink truncate">
                        {sec.sectionKey.replace(/_/g, " ")}
                      </span>
                      {sec.hasUnpublishedChanges && (
                        <span className="text-[11px] font-semibold px-1.5 py-0.5 bg-[#fef3c7] text-[#92400e] rounded-[4px]">
                          Draft
                        </span>
                      )}
                      {!sec.isVisible && (
                        <span className="text-[11px] font-semibold px-1.5 py-0.5 bg-canvas border border-border text-muted rounded-[4px]">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted mt-0.5">{sec.layoutVariant}</p>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0 || saving}
                      onClick={() => moveSection(idx, -1)}
                      aria-label={`Move ${sec.sectionKey} up`}
                      className="min-w-[34px] min-h-[34px] border border-border text-xs font-semibold rounded-[6px] hover:border-ink disabled:opacity-40"
                    >
                      &uarr;
                    </button>
                    <button
                      type="button"
                      disabled={idx === sections.length - 1 || saving}
                      onClick={() => moveSection(idx, 1)}
                      aria-label={`Move ${sec.sectionKey} down`}
                      className="min-w-[34px] min-h-[34px] border border-border text-xs font-semibold rounded-[6px] hover:border-ink disabled:opacity-40"
                    >
                      &darr;
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Structured Block Editor */}
        <div className="lg:col-span-7 space-y-6">
          {activeSection ? (
            <div className="bg-surface border border-border p-6 space-y-6 rounded-[var(--radius-admin)]">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-border">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    {activeSection.sectionType}
                  </p>
                  <h3 className="font-display text-xl font-bold text-ink">
                    {activeSection.sectionKey.replace(/_/g, " ")}
                  </h3>
                </div>

                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={activeSection.isVisible}
                      onChange={(e) => {
                        const visible = e.target.checked;
                        setSections((prev) =>
                          prev.map((s) =>
                            s.id === activeSection.id ? { ...s, isVisible: visible } : s,
                          ),
                        );
                      }}
                      className="w-4 h-4 accent-brand"
                    />
                    Visible on public site
                  </label>
                </div>
              </div>

              {/* Language Tabs */}
              <div role="tablist" className="flex gap-2">
                {(["id", "en"] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    role="tab"
                    aria-selected={localeTab === lang}
                    onClick={() => setLocaleTab(lang)}
                    className={`min-h-[38px] px-4 text-xs font-semibold uppercase tracking-wider border rounded-[var(--radius-admin)] ${
                      localeTab === lang
                        ? "bg-ink text-canvas border-ink"
                        : "bg-canvas text-ink border-border hover:border-ink"
                    }`}
                  >
                    {lang === "id" ? "Bahasa Indonesia" : "English"}
                  </button>
                ))}
              </div>

              <div className="space-y-4">
                {editableStringFields.map(([key, value]) => (
                  <div key={key}>
                    <label
                      htmlFor={`sec-${key}`}
                      className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5"
                    >
                      {key}
                    </label>
                    {value.length > 90 || key.includes("body") || key.includes("subheadline") ? (
                      <textarea
                        id={`sec-${key}`}
                        rows={3}
                        value={value}
                        onChange={(e) => updateLocalField(key, e.target.value)}
                        className="w-full p-3 bg-canvas border border-border text-sm text-ink rounded-[var(--radius-admin)]"
                      />
                    ) : (
                      <input
                        id={`sec-${key}`}
                        type="text"
                        value={value}
                        onChange={(e) => updateLocalField(key, e.target.value)}
                        className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm text-ink rounded-[var(--radius-admin)]"
                      />
                    )}
                  </div>
                ))}

                {faqItems && (
                  <div className="pt-4 border-t border-border space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                        FAQ Items ({localeTab.toUpperCase()})
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          updateFaqItems([
                            ...faqItems,
                            { question: "", answer: "" },
                          ])
                        }
                        className="min-h-[34px] px-3 border border-ink text-xs font-semibold text-ink hover:bg-ink hover:text-canvas rounded-[6px]"
                      >
                        + Add Question
                      </button>
                    </div>

                    {faqItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-4 bg-canvas border border-border rounded-[var(--radius-admin)] space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-muted">
                            Q{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateFaqItems(faqItems.filter((_, i) => i !== idx))
                            }
                            className="text-xs font-semibold text-muted hover:text-error"
                          >
                            Remove
                          </button>
                        </div>
                        <input
                          type="text"
                          value={item.question}
                          placeholder="Question..."
                          onChange={(e) =>
                            updateFaqItems(
                              faqItems.map((row, i) =>
                                i === idx ? { ...row, question: e.target.value } : row,
                              ),
                            )
                          }
                          className="w-full min-h-[40px] px-3 bg-surface border border-border text-sm text-ink rounded-[6px]"
                        />
                        <textarea
                          rows={2}
                          value={item.answer}
                          placeholder="Answer..."
                          onChange={(e) =>
                            updateFaqItems(
                              faqItems.map((row, i) =>
                                i === idx ? { ...row, answer: e.target.value } : row,
                              ),
                            )
                          }
                          className="w-full p-2.5 bg-surface border border-border text-sm text-ink rounded-[6px]"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
                <a
                  href={`/${localeTab}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-muted underline underline-offset-4 hover:text-ink"
                >
                  Open Live Public Page &rarr;
                </a>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => persistSection(activeSection, "save_draft")}
                    className="min-h-[42px] px-4 border border-ink text-ink text-sm font-semibold hover:bg-canvas disabled:opacity-50 rounded-[var(--radius-admin)]"
                  >
                    Save Draft
                  </button>
                  {canPublish && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => persistSection(activeSection, "publish")}
                      className="min-h-[42px] px-5 bg-brand text-white text-sm font-semibold hover:bg-brand-hover disabled:opacity-50 rounded-[var(--radius-admin)]"
                    >
                      Publish Changes
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 bg-surface border border-border rounded-[var(--radius-admin)] text-sm text-muted">
              Select a section from the left to edit.
            </div>
          )}

          {/* Revision History */}
          {sectionRevisions.length > 0 && (
            <div className="bg-surface border border-border p-5 space-y-3 rounded-[var(--radius-admin)]">
              <h4 className="font-display text-sm font-semibold text-ink">
                Revision History
              </h4>
              <ul className="divide-y divide-border text-xs">
                {sectionRevisions.map((rev) => (
                  <li key={rev.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink">
                        v{rev.versionNumber} &middot; {rev.changeNote}
                      </p>
                      <p className="text-muted">
                        {new Date(rev.createdAt).toLocaleString("en-GB")}
                      </p>
                    </div>
                    {canPublish && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => restoreRevision(rev.id)}
                        className="px-3 py-1.5 border border-border font-semibold text-ink hover:border-ink rounded-[6px]"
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
