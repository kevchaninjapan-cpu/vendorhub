"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { createDocumentUploadUrl, recordDocument } from "@/lib/documents/actions";
import { classifyDocument } from "@/lib/documents/pack-actions";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  DOCUMENT_VISIBILITIES,
  DOCUMENT_VISIBILITY_LABELS,
  MAX_DOCUMENT_BYTES,
  type DocumentVisibility,
} from "@/lib/documents/schema";
import { CATEGORY_LABELS, DOCUMENT_KINDS, kindById, type Category } from "@/lib/documents/register";
import { pillPrimary } from "@/components/account/styles";

const BUCKET = "listing-disclosures";
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.doc,.docx";
const input = "mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm";

export default function PackUploader({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [kindId, setKindId] = useState("lim");
  const [visibility, setVisibility] = useState<DocumentVisibility>("verified_buyers");
  const [issuedOn, setIssuedOn] = useState("");
  const [label, setLabel] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const kind = kindById(kindId);
  const groups = Array.from(new Set(DOCUMENT_KINDS.map((k) => k.category))) as Category[];

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNote(null);
    if (!kind) return;
    if (!file) return setNote({ ok: false, text: "Choose a file to upload." });
    if (file.size > MAX_DOCUMENT_BYTES) return setNote({ ok: false, text: "That file is over the 25 MB limit." });
    if (!(ALLOWED_DOCUMENT_MIME_TYPES as readonly string[]).includes(file.type)) {
      return setNote({ ok: false, text: "Use a PDF, JPG, PNG or Word document." });
    }
    setBusy(true);
    try {
      const signed = await createDocumentUploadUrl(listingId, file.name);
      if (!signed.ok) throw new Error(signed.error);
      const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .uploadToSignedUrl(signed.data.path, signed.data.token, file, { contentType: file.type });
      if (uploadError) throw new Error(uploadError.message);

      const recorded = await recordDocument({
        listing_id: listingId,
        doc_type: kind.docType,
        visibility,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.type,
        label: label.trim() || undefined,
        file_path: signed.data.path,
      });
      if (!recorded.ok) throw new Error(recorded.error);

      const classified = await classifyDocument(listingId, recorded.data.id, kind.id, issuedOn || null);
      setNote(
        classified.ok
          ? { ok: true, text: `${kind.label} uploaded. Complete its privacy review below before buyers can see it.` }
          : { ok: false, text: `Uploaded, but we couldn't save its details: ${classified.error}` },
      );
      setFile(null);
      setLabel("");
      setIssuedOn("");
      setFileKey((k) => k + 1);
      router.refresh();
    } catch (err) {
      setNote({ ok: false, text: err instanceof Error ? err.message : "Upload failed." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-surface p-5 shadow-sm">
      <h2 className="text-lg font-bold">Upload a document</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">
          Document
          <select value={kindId} onChange={(e) => setKindId(e.target.value)} className={input}>
            {groups.map((g) => (
              <optgroup key={g} label={CATEGORY_LABELS[g]}>
                {DOCUMENT_KINDS.filter((k) => k.category === g).map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Who can download it
          <select value={visibility} onChange={(e) => setVisibility(e.target.value as DocumentVisibility)} className={input}>
            {DOCUMENT_VISIBILITIES.map((v) => (
              <option key={v} value={v}>
                {DOCUMENT_VISIBILITY_LABELS[v]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Date issued {kind?.maxAgeDays ? "(needed)" : "(optional)"}
          <input type="date" value={issuedOn} onChange={(e) => setIssuedOn(e.target.value)} className={input} />
        </label>
        <label className="text-sm font-semibold">
          Label shown to buyers (optional)
          <input value={label} maxLength={200} onChange={(e) => setLabel(e.target.value)} className={input} />
          <span className="text-xs font-normal text-slate-600">Do not put the street address in the label.</span>
        </label>
      </div>
      <label className="block text-sm font-semibold">
        File (PDF, JPG, PNG or Word, up to 25 MB)
        <input key={fileKey} type="file" accept={ACCEPT} onChange={(e) => setFile(e.target.files?.[0] ?? null)} className={input} />
      </label>
      {kind && (kind.id === "lim" || kind.id === "title") ? (
        <p className="text-xs text-slate-600">Uploading a new {kind.label} replaces the current one. Buyers only ever see the latest.</p>
      ) : null}
      <button type="submit" disabled={busy} className={pillPrimary}>
        {busy ? "Uploading…" : "Upload document"}
      </button>
      {note ? (
        <p role={note.ok ? "status" : "alert"} className={note.ok ? "text-sm text-emerald-800" : "text-sm font-semibold text-red-700"}>
          {note.text}
        </p>
      ) : null}
    </form>
  );
}
