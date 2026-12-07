"use client";

import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { submitVerification } from "@/lib/verifications/actions";
import { field } from "@/components/account/styles";

type DocType = "passport" | "drivers_licence" | "national_id";

// Sunday file picker: the "Choose file" part becomes a soft purple pill
const fileInput =
  "block w-full cursor-pointer rounded-xl border border-dashed border-slate-300 bg-slate-50 p-2 text-sm text-slate-600 transition hover:border-sunday-purple " +
  "file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-bold file:text-sunday-purple hover:file:bg-blue-100";

export default function VerifyForm({ userId }: { userId: string }) {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  const router = useRouter();

  const [docType, setDocType] = useState<DocType>("passport");
  const [idFile, setIdFile] = useState<File | null>(null);
  const [addrFile, setAddrFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  async function uploadOne(file: File, kind: string): Promise<string> {
    const safe = file.name.replace(/[^a-z0-9.\-_]/gi, "_");
    const path = `${userId}/${kind}-${Date.now()}-${safe}`;
    const { error } = await supabase.storage
      .from("verifications")
      .upload(path, file, { cacheControl: "3600", upsert: false });
    if (error) throw error;
    return path;
  }

  async function submit() {
    if (!idFile || !addrFile) {
      toast.error("Upload both ID and proof of address");
      return;
    }
    setBusy(true);
    try {
      const [idPath, addrPath, selfiePath] = await Promise.all([
        uploadOne(idFile, "id"),
        uploadOne(addrFile, "addr"),
        selfieFile ? uploadOne(selfieFile, "selfie") : Promise.resolve(""),
      ]);
      await submitVerification({
        id_doc_type: docType,
        id_doc_path: idPath,
        address_proof_path: addrPath,
        selfie_path: selfiePath || undefined,
        notes: notes.trim() || undefined,
      });
      toast.success("Verification submitted. We'll review within 1 business day.");
      router.refresh();
    } catch (e: any) {
      toast.error(e.message ?? "Submit failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5 rounded-2xl bg-surface p-6 shadow-md sm:p-8">
      <Field label="ID document type">
        <select value={docType} onChange={(e) => setDocType(e.target.value as DocType)} className={field}>
          <option value="passport">Passport</option>
          <option value="drivers_licence">NZ driver&apos;s licence</option>
          <option value="national_id">National ID card</option>
        </select>
      </Field>

      <Field label="ID document (JPG, PNG or PDF)">
        <input
          type="file"
          accept="image/*,application/pdf"
          onChange={(e) => setIdFile(e.target.files?.[0] ?? null)}
          className={fileInput}
        />
      </Field>

      <Field label="Proof of address (utility bill or bank statement from the last 3 months)">
        <input
          type="file"
          accept="image/*,application/pdf"
          onChange={(e) => setAddrFile(e.target.files?.[0] ?? null)}
          className={fileInput}
        />
      </Field>

      <Field label="Optional: selfie holding your ID (speeds up review)">
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setSelfieFile(e.target.files?.[0] ?? null)}
          className={fileInput}
        />
      </Field>

      <Field label="Notes (optional)">
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className={field + " resize-y"}
          placeholder="Anything we should know?"
        />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/70 pt-5">
        <p className="flex items-center gap-2 text-xs text-slate-600">
          <span aria-hidden="true">🔒</span>
          Your documents are encrypted and only visible to VendorHub admins.
        </p>
        <Button onClick={submit} loading={busy} disabled={!idFile || !addrFile}>
          {busy ? "Uploading" : "Submit for review"}
        </Button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-bold text-slate-900">{label}</span>
      {children}
    </label>
  );
}
