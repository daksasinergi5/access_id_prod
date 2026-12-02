"use client";

import { useState } from "react";
import { formatBytes } from "@/lib/format";

type DocRow = {
  id: string;
  titleId: string;
  version: string;
  language: string;
  fileName: string;
  fileSizeBytes: number;
  pageCount: number;
  isActive: boolean;
  downloadCount: number;
  publishedAt: string;
};

export function DocumentsManager({ initialDocs }: { initialDocs: DocRow[] }) {
  const [docs, setDocs] = useState(initialDocs);
  const [version, setVersion] = useState("1.1");
  const [language, setLanguage] = useState("bilingual");
  const [titleId, setTitleId] = useState("Company Profile Access Indonesia");
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fileInput = form.elements.namedItem("file") as HTMLInputElement;
    const file = fileInput?.files?.[0];
    if (!file) return;

    setUploading(true);
    setMsg("");
    setErr("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("version", version);
      fd.append("language", language);
      fd.append("titleId", titleId);
      fd.append("titleEn", titleId);
      fd.append("isActive", "true");

      const res = await fetch("/api/admin/documents", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "PDF upload failed.");
        return;
      }
      setDocs((prev) => [
        { ...data.document, publishedAt: data.document.publishedAt || new Date().toISOString() },
        ...prev.map((d) => ({ ...d, isActive: false })),
      ]);
      form.reset();
      setMsg(`Uploaded Company Profile v${version} and set as active PDF.`);
    } finally {
      setUploading(false);
    }
  };

  const setActive = async (id: string) => {
    const res = await fetch("/api/admin/documents", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setDocs((prev) => prev.map((d) => ({ ...d, isActive: d.id === id })));
      setMsg("Active Company Profile updated.");
    }
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div role="status" className="p-3.5 text-sm bg-surface border border-success rounded-[var(--radius-admin)]">
          {msg}
        </div>
      )}
      {err && (
        <div role="alert" className="p-3.5 text-sm bg-[#fef2f2] border border-error rounded-[var(--radius-admin)]">
          <strong className="text-error">Error: </strong>
          {err}
        </div>
      )}

      <form
        onSubmit={handleUpload}
        className="bg-surface border border-border p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end rounded-[var(--radius-admin)]"
      >
        <div className="md:col-span-4">
          <label htmlFor="doc-file" className="block text-xs font-semibold uppercase text-muted mb-1">
            Official PDF Document (max 50 MB)
          </label>
          <input
            id="doc-file"
            name="file"
            type="file"
            accept="application/pdf"
            required
            className="w-full text-sm file:mr-3 file:py-2 file:px-3 file:border file:border-border file:bg-canvas file:text-xs file:font-semibold"
          />
        </div>
        <div className="md:col-span-3">
          <label htmlFor="doc-title" className="block text-xs font-semibold uppercase text-muted mb-1">
            Document Title
          </label>
          <input
            id="doc-title"
            value={titleId}
            onChange={(e) => setTitleId(e.target.value)}
            className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="doc-version" className="block text-xs font-semibold uppercase text-muted mb-1">
            Version
          </label>
          <input
            id="doc-version"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
          />
        </div>
        <div className="md:col-span-1">
          <label htmlFor="doc-lang" className="block text-xs font-semibold uppercase text-muted mb-1">
            Lang
          </label>
          <select
            id="doc-lang"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full min-h-[42px] px-2 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
          >
            <option value="bilingual">ID/EN</option>
            <option value="id">ID</option>
            <option value="en">EN</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={uploading}
            className="w-full min-h-[42px] bg-brand text-white text-sm font-semibold hover:bg-brand-hover rounded-[var(--radius-admin)]"
          >
            {uploading ? "Uploading..." : "Upload PDF"}
          </button>
        </div>
      </form>

      <div className="bg-surface border border-border rounded-[var(--radius-admin)] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-canvas border-b border-border text-xs uppercase text-muted">
            <tr>
              <th className="py-3 px-4">Document & File</th>
              <th className="py-3 px-4">Version</th>
              <th className="py-3 px-4">Size / Pages</th>
              <th className="py-3 px-4">Downloads</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {docs.map((doc) => (
              <tr key={doc.id}>
                <td className="py-3.5 px-4">
                  <p className="font-semibold text-ink">{doc.titleId}</p>
                  <p className="text-xs text-muted">{doc.fileName}</p>
                </td>
                <td className="py-3.5 px-4 tabular-nums">
                  v{doc.version} ({doc.language.toUpperCase()})
                </td>
                <td className="py-3.5 px-4 tabular-nums">
                  {formatBytes(doc.fileSizeBytes)} / {doc.pageCount}p
                </td>
                <td className="py-3.5 px-4 font-semibold tabular-nums">{doc.downloadCount}</td>
                <td className="py-3.5 px-4">
                  {doc.isActive ? (
                    <span className="text-xs font-semibold px-2 py-0.5 bg-[#ecfdf5] text-[#065f46] rounded-[4px]">
                      Active
                    </span>
                  ) : (
                    <span className="text-xs text-muted">Archived</span>
                  )}
                </td>
                <td className="py-3.5 px-4 text-right space-x-2">
                  <a
                    href={`/api/documents/${doc.id}/download`}
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    Download
                  </a>
                  {!doc.isActive && (
                    <button
                      type="button"
                      onClick={() => setActive(doc.id)}
                      className="text-xs font-semibold border border-border px-2.5 py-1 rounded-[6px] hover:border-ink"
                    >
                      Set Active
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
