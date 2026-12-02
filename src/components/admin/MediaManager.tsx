"use client";

import { useState } from "react";
import { formatBytes } from "@/lib/format";

type AssetItem = {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  mediaType: string;
  fileSizeBytes: number;
  folder: string;
  altId: string;
  altEn: string;
  isDevPlaceholder: boolean;
};

export function MediaManager({ initialAssets }: { initialAssets: AssetItem[] }) {
  const [assets, setAssets] = useState(initialAssets);
  const [folderFilter, setFolderFilter] = useState("");
  const [search, setSearch] = useState("");
  const [uploadFolder, setUploadFolder] = useState("events");
  const [altId, setAltId] = useState("");
  const [altEn, setAltEn] = useState("");
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const folders = Array.from(new Set(assets.map((a) => a.folder))).sort();

  const filtered = assets
    .filter((a) => !folderFilter || a.folder === folderFilter)
    .filter(
      (a) =>
        !search.trim() ||
        a.filename.toLowerCase().includes(search.toLowerCase()) ||
        a.altId.toLowerCase().includes(search.toLowerCase()) ||
        a.altEn.toLowerCase().includes(search.toLowerCase()),
    );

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
      fd.append("folder", uploadFolder);
      fd.append("altId", altId);
      fd.append("altEn", altEn);

      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Upload failed.");
        return;
      }
      setAssets((prev) => [data.asset, ...prev]);
      form.reset();
      setAltId("");
      setAltEn("");
      setMsg(`Uploaded "${data.asset.filename}" successfully.`);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setErr("");
    setMsg("");
    const res = await fetch(`/api/admin/media?id=${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Unable to delete asset.");
      return;
    }
    setAssets((prev) => prev.filter((a) => a.id !== id));
    setMsg("Asset deleted from Media Library.");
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

      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="bg-surface border border-border p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end rounded-[var(--radius-admin)]"
      >
        <div className="md:col-span-4">
          <label htmlFor="media-file" className="block text-xs font-semibold uppercase text-muted mb-1">
            Upload File (JPG, PNG, WebP, AVIF, SVG, MP4, PDF)
          </label>
          <input
            id="media-file"
            name="file"
            type="file"
            required
            className="w-full text-sm file:mr-3 file:py-2 file:px-3 file:border file:border-border file:bg-canvas file:text-xs file:font-semibold"
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="media-folder" className="block text-xs font-semibold uppercase text-muted mb-1">
            Folder
          </label>
          <input
            id="media-folder"
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value)}
            className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="media-alt-id" className="block text-xs font-semibold uppercase text-muted mb-1">
            Alt Text (ID)
          </label>
          <input
            id="media-alt-id"
            value={altId}
            onChange={(e) => setAltId(e.target.value)}
            className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="media-alt-en" className="block text-xs font-semibold uppercase text-muted mb-1">
            Alt Text (EN)
          </label>
          <input
            id="media-alt-en"
            value={altEn}
            onChange={(e) => setAltEn(e.target.value)}
            className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={uploading}
            className="w-full min-h-[42px] bg-brand text-white text-sm font-semibold hover:bg-brand-hover disabled:opacity-60 rounded-[var(--radius-admin)]"
          >
            {uploading ? "Uploading..." : "Upload Asset"}
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search filename or alt text..."
          aria-label="Search media assets"
          className="min-h-[42px] px-3.5 bg-surface border border-border text-sm rounded-[var(--radius-admin)] w-64"
        />
        <select
          value={folderFilter}
          onChange={(e) => setFolderFilter(e.target.value)}
          aria-label="Filter by folder"
          className="min-h-[42px] px-3 bg-surface border border-border text-sm rounded-[var(--radius-admin)]"
        >
          <option value="">All folders ({assets.length})</option>
          {folders.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </div>

      {/* Asset Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((asset) => (
          <div
            key={asset.id}
            className="bg-surface border border-border overflow-hidden rounded-[var(--radius-admin)] flex flex-col"
          >
            <div className="aspect-[16/10] bg-ink overflow-hidden">
              {asset.mimeType.startsWith("image/") ? (
                <img
                  src={asset.url}
                  alt={asset.altEn || asset.filename}
                  width={480}
                  height={300}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-canvas uppercase font-semibold">
                  {asset.mimeType}
                </div>
              )}
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-ink truncate">{asset.filename}</p>
                  {asset.isDevPlaceholder && (
                    <span className="shrink-0 px-1.5 py-0.5 bg-[#fef3c7] text-[#92400e] rounded-[4px] font-semibold">
                      Dev Asset
                    </span>
                  )}
                </div>
                <p className="text-muted">
                  Folder: {asset.folder} &middot; {formatBytes(asset.fileSizeBytes)}
                </p>
                {asset.altId && <p className="text-muted line-clamp-2">{asset.altId}</p>}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <a
                  href={asset.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-ink hover:text-brand"
                >
                  Open URL
                </a>
                <button
                  type="button"
                  onClick={() => handleDelete(asset.id)}
                  className="font-semibold text-muted hover:text-error"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
