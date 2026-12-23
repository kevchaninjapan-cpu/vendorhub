import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { reviewVerification } from "@/lib/verifications/actions";

export const metadata: Metadata = { title: "Verification queue \u2014 VendorHub" };
export const dynamic = "force-dynamic";

type PendingRow = {
  id: string;
  user_id: string;
  id_doc_type: string | null;
  id_doc_path: string | null;
  address_proof_path: string | null;
  selfie_path: string | null;
  notes: string | null;
  submitted_at: string | null;
  created_at: string;
};

async function signedUrl(supabase: any, path: string | null) {
  if (!path) return null;
  const { data } = await supabase.storage.from("verifications").createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}

export default async function VerificationQueuePage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || !["admin", "moderator"].includes((profile as any).role)) {
    redirect("/");
  }

  const { data: pending } = await supabase
    .from("verifications")
    .select("id, user_id, id_doc_type, id_doc_path, address_proof_path, selfie_path, notes, submitted_at, created_at")
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  const rows = (pending ?? []) as unknown as PendingRow[];
  const withUrls = await Promise.all(
    rows.map(async (r) => ({
      ...r,
      idUrl: await signedUrl(supabase, r.id_doc_path),
      addrUrl: await signedUrl(supabase, r.address_proof_path),
      selfieUrl: await signedUrl(supabase, r.selfie_path),
    }))
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-sunday-purple">Identity</p>
        <h1 className="mt-2 text-3xl text-slate-900">Verification queue</h1>
        <p className="mt-1 text-sm text-slate-600">
          {rows.length === 0
            ? "Nothing waiting."
            : `${rows.length} verification${rows.length === 1 ? "" : "s"} awaiting review`}
        </p>
      </header>

      <div className="space-y-5">
        {withUrls.map((r) => (
          <article key={r.id} className="rounded-[28px] bg-white p-6 shadow-md">
            <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
              <span>User: {r.user_id.slice(0, 8)}{"\u2026"}</span>
              <span>
                Submitted:{" "}
                {new Date(r.submitted_at ?? r.created_at).toLocaleString("en-NZ", { timeZone: "Pacific/Auckland" })}
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <DocPreview label={`ID (${r.id_doc_type ?? "?"})`} url={r.idUrl} />
              <DocPreview label="Proof of address" url={r.addrUrl} />
              <DocPreview label="Selfie" url={r.selfieUrl} />
            </div>
            {r.notes && <p className="mt-3 text-xs italic text-slate-600">Notes: {r.notes}</p>}
            <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-100 pt-4">
              <ApproveForm id={r.id} />
              <RejectForm id={r.id} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function DocPreview({ label, url }: { label: string; url: string | null }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3 text-xs">
      <p className="mb-1 font-bold text-slate-900">{label}</p>
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" className="font-bold text-sunday-purple hover:underline">
          Open document
        </a>
      ) : (
        <span className="text-slate-400">Not provided</span>
      )}
    </div>
  );
}

function ApproveForm({ id }: { id: string }) {
  async function action() {
    "use server";
    await reviewVerification(id, true, "");
  }
  return (
    <form action={action}>
      <button
        type="submit"
        className="inline-flex h-9 items-center rounded-full bg-sunday-purple px-4 text-xs font-bold text-white shadow-md transition hover:bg-blue-700"
      >
        Approve
      </button>
    </form>
  );
}

function RejectForm({ id }: { id: string }) {
  async function action(formData: FormData) {
    "use server";
    const reason = (formData.get("reason") as string) || "Documents unclear";
    await reviewVerification(id, false, reason);
  }
  return (
    <form action={action} className="flex flex-wrap gap-2">
      <input
        name="reason"
        placeholder="Reason"
        aria-label="Rejection reason"
        className="h-9 rounded-full border border-slate-200 bg-white px-4 text-xs text-slate-900 outline-none transition focus:border-sunday-purple focus:ring-4 focus:ring-sunday-purple/15"
      />
      <button
        type="submit"
        className="inline-flex h-9 items-center rounded-full border border-rose-200 bg-white px-4 text-xs font-bold text-rose-700 transition hover:bg-rose-50"
      >
        Reject
      </button>
    </form>
  );
}
