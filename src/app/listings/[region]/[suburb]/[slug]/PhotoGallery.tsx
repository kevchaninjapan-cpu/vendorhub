"use client";

import { useEffect, useState } from "react";

type Media = {
  id: string;
  public_url: string | null;
  is_cover: boolean;
  caption: string | null;
};

export default function PhotoGallery({ media }: { media: Media[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const visible = media.filter((m) => m.public_url);
  const total = visible.length;

  // Keyboard controls for the full-screen viewer: Esc closes, arrows move between photos
  useEffect(() => {
    if (open === null || total === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % total));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + total) % total));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, total]);

  if (total === 0) {
    return (
      <div className="flex aspect-[3/2] w-full items-center justify-center rounded-[28px] bg-surface-2 text-sm font-semibold text-slate-500 sm:aspect-[21/9]">
        No photos provided
      </div>
    );
  }

  const cover = visible.find((m) => m.is_cover) ?? visible[0];
  const rest = visible.filter((m) => m.id !== cover.id).slice(0, 4);
  const hasRest = rest.length > 0;
  const current = open !== null ? visible[open] : null;

  const tile =
    "group relative overflow-hidden focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sunday-purple/30";

  return (
    <>
      {/* Single photo: full width. Several: large cover plus up to 4 thumbnails */}
      <div className={"grid gap-3 " + (hasRest ? "sm:grid-cols-[2fr_1fr]" : "")}>
        <button
          type="button"
          onClick={() => setOpen(visible.indexOf(cover))}
          aria-label={"Open photo 1 of " + total}
          className={tile + " aspect-[3/2] rounded-[28px]"}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cover.public_url!}
            alt={cover.caption ?? ""}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
          />
          {total > 1 && (
            <span className="absolute bottom-4 right-4 rounded-full bg-white/90 px-4 py-2 text-sm font-bold text-slate-900 shadow-md">
              View all {total} photos
            </span>
          )}
        </button>

        {hasRest && (
          <div className="grid grid-cols-2 gap-3">
            {rest.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setOpen(visible.indexOf(m))}
                aria-label={"Open photo " + (visible.indexOf(m) + 1) + " of " + total}
                className={tile + " aspect-square rounded-[20px]"}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.public_url!}
                  alt={m.caption ?? ""}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.05]"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Full-screen viewer */}
      {current && open !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
          onClick={() => setOpen(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.public_url!}
            alt={current.caption ?? ""}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-full rounded-2xl"
          />

          <span className="absolute left-4 top-4 rounded-full bg-white/15 px-4 py-2 text-sm font-bold text-white">
            {open + 1} / {total}
          </span>

          <button
            type="button"
            className="absolute right-4 top-4 rounded-full bg-white px-4 py-2 text-sm font-bold text-slate-900 shadow-md"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(null);
            }}
          >
            Close
          </button>

          {total > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                className="absolute left-4 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white text-xl font-bold text-slate-900 shadow-md"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen((open - 1 + total) % total);
                }}
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Next photo"
                className="absolute right-4 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white text-xl font-bold text-slate-900 shadow-md"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen((open + 1) % total);
                }}
              >
                ›
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
