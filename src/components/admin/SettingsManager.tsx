"use client";

import { useState } from "react";

type OfficeRow = {
  id: string;
  city: string;
  labelId: string;
  address: string;
  phone: string;
  email: string;
  whatsapp: string;
  isVerified: boolean;
};

type SeoRow = {
  routeKey: string;
  titleId: string;
  titleEn: string;
  descriptionId: string;
  descriptionEn: string;
  ogImageUrl: string;
  canonicalUrl: string;
  noIndex: boolean;
};

export function SettingsManager({
  initialBrand,
  initialOffices,
  initialSeo,
  canManageSettings,
}: {
  initialBrand: Record<string, string>;
  initialOffices: OfficeRow[];
  initialSeo: SeoRow[];
  canManageSettings: boolean;
}) {
  const [brand, setBrand] = useState(initialBrand);
  const [officesList, setOfficesList] = useState(initialOffices);
  const [seoList, setSeoList] = useState(initialSeo);
  const [activeSeoKey, setActiveSeoKey] = useState(initialSeo[0]?.routeKey || "home");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const activeSeo = seoList.find((s) => s.routeKey === activeSeoKey);

  const saveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: "brand", value: brand }),
    });
    if (res.ok) setMsg("Global brand settings saved.");
    else setErr("Failed to save brand settings.");
  };

  const saveOffice = async (o: OfficeRow) => {
    setMsg("");
    setErr("");
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: "office", ...o }),
    });
    if (res.ok) setMsg(`Updated ${o.city} office details.`);
    else setErr("Failed to update office.");
  };

  const saveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSeo) return;
    setMsg("");
    setErr("");
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: "seo", seo: activeSeo }),
    });
    if (res.ok) setMsg(`Saved SEO metadata for "${activeSeo.routeKey}".`);
    else setErr("Failed to update SEO metadata.");
  };

  return (
    <div className="space-y-8">
      {msg && (
        <div role="status" className="p-3.5 text-sm bg-surface border border-success rounded-[var(--radius-admin)]">
          {msg}
        </div>
      )}
      {err && (
        <div role="alert" className="p-3.5 text-sm bg-[#fef2f2] border border-error rounded-[var(--radius-admin)]">
          {err}
        </div>
      )}

      {/* SEO Metadata Manager */}
      {activeSeo && (
        <form
          onSubmit={saveSeo}
          className="bg-surface border border-border p-6 space-y-5 rounded-[var(--radius-admin)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
            <h2 className="font-display text-lg font-bold text-ink">SEO Metadata per Route</h2>
            <select
              value={activeSeoKey}
              onChange={(e) => setActiveSeoKey(e.target.value)}
              aria-label="Select route"
              className="min-h-[40px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
            >
              {seoList.map((s) => (
                <option key={s.routeKey} value={s.routeKey}>
                  Route: /{s.routeKey}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="seo-title-id" className="block text-xs font-semibold uppercase text-muted mb-1">
                Meta Title (ID)
              </label>
              <input
                id="seo-title-id"
                value={activeSeo.titleId}
                onChange={(e) =>
                  setSeoList((prev) =>
                    prev.map((s) =>
                      s.routeKey === activeSeoKey ? { ...s, titleId: e.target.value } : s,
                    ),
                  )
                }
                className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
              />
            </div>
            <div>
              <label htmlFor="seo-title-en" className="block text-xs font-semibold uppercase text-muted mb-1">
                Meta Title (EN)
              </label>
              <input
                id="seo-title-en"
                value={activeSeo.titleEn}
                onChange={(e) =>
                  setSeoList((prev) =>
                    prev.map((s) =>
                      s.routeKey === activeSeoKey ? { ...s, titleEn: e.target.value } : s,
                    ),
                  )
                }
                className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
              />
            </div>
            <div>
              <label htmlFor="seo-desc-id" className="block text-xs font-semibold uppercase text-muted mb-1">
                Meta Description (ID)
              </label>
              <textarea
                id="seo-desc-id"
                rows={3}
                value={activeSeo.descriptionId}
                onChange={(e) =>
                  setSeoList((prev) =>
                    prev.map((s) =>
                      s.routeKey === activeSeoKey ? { ...s, descriptionId: e.target.value } : s,
                    ),
                  )
                }
                className="w-full p-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
              />
            </div>
            <div>
              <label htmlFor="seo-desc-en" className="block text-xs font-semibold uppercase text-muted mb-1">
                Meta Description (EN)
              </label>
              <textarea
                id="seo-desc-en"
                rows={3}
                value={activeSeo.descriptionEn}
                onChange={(e) =>
                  setSeoList((prev) =>
                    prev.map((s) =>
                      s.routeKey === activeSeoKey ? { ...s, descriptionEn: e.target.value } : s,
                    ),
                  )
                }
                className="w-full p-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[42px] px-5 bg-ink text-canvas text-sm font-semibold hover:bg-brand rounded-[var(--radius-admin)]"
            >
              Save SEO Metadata
            </button>
          </div>
        </form>
      )}

      {/* Global Site Settings & Offices (Super Admin) */}
      {canManageSettings && (
        <>
          <form
            onSubmit={saveBrand}
            className="bg-surface border border-border p-6 space-y-4 rounded-[var(--radius-admin)]"
          >
            <h2 className="font-display text-lg font-bold text-ink">Global Site Settings</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="set-wordmark" className="block text-xs font-semibold uppercase text-muted mb-1">
                  Header Wordmark
                </label>
                <input
                  id="set-wordmark"
                  value={brand.wordmark || ""}
                  onChange={(e) => setBrand({ ...brand, wordmark: e.target.value })}
                  className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
                />
              </div>
              <div>
                <label htmlFor="set-wa" className="block text-xs font-semibold uppercase text-muted mb-1">
                  Official WhatsApp (digits)
                </label>
                <input
                  id="set-wa"
                  value={brand.whatsappNumber || ""}
                  onChange={(e) => setBrand({ ...brand, whatsappNumber: e.target.value })}
                  className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
                />
              </div>
              <div>
                <label htmlFor="set-email" className="block text-xs font-semibold uppercase text-muted mb-1">
                  Official Contact Email
                </label>
                <input
                  id="set-email"
                  value={brand.contactEmail || ""}
                  onChange={(e) => setBrand({ ...brand, contactEmail: e.target.value })}
                  className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[42px] px-5 bg-brand text-white text-sm font-semibold hover:bg-brand-hover rounded-[var(--radius-admin)]"
              >
                Save Global Settings
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {officesList.map((office) => (
              <div
                key={office.id}
                className="bg-surface border border-border p-6 space-y-3 rounded-[var(--radius-admin)]"
              >
                <h3 className="font-display text-base font-bold text-ink">
                  {office.city} Office
                </h3>
                <input
                  value={office.address}
                  onChange={(e) =>
                    setOfficesList((prev) =>
                      prev.map((o) =>
                        o.id === office.id ? { ...o, address: e.target.value } : o,
                      ),
                    )
                  }
                  className="w-full min-h-[40px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
                />
                <input
                  value={office.phone}
                  onChange={(e) =>
                    setOfficesList((prev) =>
                      prev.map((o) => (o.id === office.id ? { ...o, phone: e.target.value } : o)),
                    )
                  }
                  className="w-full min-h-[40px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
                />
                <button
                  type="button"
                  onClick={() => saveOffice(office)}
                  className="min-h-[38px] px-4 border border-ink text-xs font-semibold hover:bg-ink hover:text-canvas rounded-[var(--radius-admin)]"
                >
                  Save {office.city} Office
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
