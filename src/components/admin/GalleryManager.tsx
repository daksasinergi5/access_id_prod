"use client";

import { useState } from "react";

type Album = { id: string; slug: string; nameId: string; nameEn: string };
type GalleryRow = {
  id: string;
  albumId: string;
  titleId: string;
  location: string;
  year: number;
  url: string;
};
type MediaOption = { id: string; filename: string; url: string };

export function GalleryManager({
  initialAlbums,
  initialItems,
  mediaOptions,
}: {
  initialAlbums: Album[];
  initialItems: GalleryRow[];
  mediaOptions: MediaOption[];
}) {
  const [albums, setAlbums] = useState(initialAlbums);
  const [items, setItems] = useState(initialItems);
  const [albumNameId, setAlbumNameId] = useState("");
  const [albumNameEn, setAlbumNameEn] = useState("");
  const [itemAlbumId, setItemAlbumId] = useState(initialAlbums[0]?.id || "");
  const [itemMediaId, setItemMediaId] = useState(mediaOptions[0]?.id || "");
  const [itemTitleId, setItemTitleId] = useState("");
  const [itemLocation, setItemLocation] = useState("Jakarta");
  const [msg, setMsg] = useState("");

  const createAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/gallery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "album", nameId: albumNameId, nameEn: albumNameEn }),
    });
    if (res.ok) {
      const data = await res.json();
      setAlbums((prev) => [...prev, data.album]);
      setAlbumNameId("");
      setAlbumNameEn("");
      setMsg("Gallery category added.");
    }
  };

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/gallery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "item",
        albumId: itemAlbumId,
        mediaId: itemMediaId,
        titleId: itemTitleId,
        titleEn: itemTitleId,
        location: itemLocation,
        year: 2026,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      const media = mediaOptions.find((m) => m.id === itemMediaId);
      setItems((prev) => [
        ...prev,
        {
          id: data.item.id,
          albumId: data.item.albumId,
          titleId: data.item.titleId,
          location: data.item.location,
          year: data.item.year,
          url: media?.url || "",
        },
      ]);
      setItemTitleId("");
      setMsg("Gallery photo added.");
    }
  };

  const removeItem = async (id: string) => {
    const res = await fetch(`/api/admin/gallery?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.id !== id));
      setMsg("Gallery item removed.");
    }
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div role="status" className="p-3.5 text-sm bg-surface border border-success rounded-[var(--radius-admin)]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={createAlbum}
          className="bg-surface border border-border p-5 space-y-3 rounded-[var(--radius-admin)]"
        >
          <h2 className="font-display text-base font-semibold">Add Gallery Category</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Category Name (ID)"
              value={albumNameId}
              onChange={(e) => setAlbumNameId(e.target.value)}
              className="min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
            />
            <input
              required
              placeholder="Category Name (EN)"
              value={albumNameEn}
              onChange={(e) => setAlbumNameEn(e.target.value)}
              className="min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[40px] px-4 bg-ink text-canvas text-sm font-semibold hover:bg-brand rounded-[var(--radius-admin)]"
          >
            Create Category
          </button>
        </form>

        <form
          onSubmit={addItem}
          className="bg-surface border border-border p-5 space-y-3 rounded-[var(--radius-admin)]"
        >
          <h2 className="font-display text-base font-semibold">Add Photo to Gallery</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={itemAlbumId}
              onChange={(e) => setItemAlbumId(e.target.value)}
              className="min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
            >
              {albums.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nameId}
                </option>
              ))}
            </select>
            <select
              value={itemMediaId}
              onChange={(e) => setItemMediaId(e.target.value)}
              className="min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
            >
              {mediaOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.filename}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Photo Title"
              value={itemTitleId}
              onChange={(e) => setItemTitleId(e.target.value)}
              className="min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
            />
            <input
              placeholder="Location"
              value={itemLocation}
              onChange={(e) => setItemLocation(e.target.value)}
              className="min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[40px] px-4 bg-brand text-white text-sm font-semibold hover:bg-brand-hover rounded-[var(--radius-admin)]"
          >
            Publish to Gallery
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((item) => (
          <div
            key={item.id}
            className="bg-surface border border-border overflow-hidden rounded-[var(--radius-admin)]"
          >
            <img
              src={item.url}
              alt={item.titleId}
              width={480}
              height={320}
              loading="lazy"
              className="w-full aspect-[4/3] object-cover"
            />
            <div className="p-3.5 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-ink truncate">{item.titleId}</p>
                <p className="text-muted">
                  {item.location} &middot; {item.year}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="font-semibold text-muted hover:text-error shrink-0"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
