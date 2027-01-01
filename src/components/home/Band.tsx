// src/components/home/Band.tsx
// Full-width wrapper for a home page section. It sets the vertical spacing in one
// place and gives alternate sections a soft tint, so the page is easier to scan.
import type { ReactNode } from "react";

export type BandTone = "plain" | "tint";

type Props = {
  id?: string;
  tone?: BandTone;
  /** Full Tailwind width class, e.g. "max-w-7xl" */
  width?: "max-w-7xl" | "max-w-5xl" | "max-w-3xl";
  children: ReactNode;
};

export default function Band({ id, tone = "plain", width = "max-w-7xl", children }: Props) {
  return (
    <section id={id} className={"scroll-mt-24 " + (tone === "tint" ? "bg-slate-100/70" : "")}>
      <div className={"mx-auto px-6 py-10 sm:py-12 " + width}>{children}</div>
    </section>
  );
}
