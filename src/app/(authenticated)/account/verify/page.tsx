import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import VerifyForm from "./VerifyForm";
import PageHeader from "@/components/account/PageHeader";
import { notice } from "@/components/account/styles";

export const metadata: Metadata = { title: "Verify identity — VendorHub" };
export const dynamic = "force-dynamic";

type VerificationRow = {
  id: string;
  status: string;
  submitted_at: string | null;
  verified_at: string | null;
  notes: string | null;
};

const STATUS_LABEL: Record<string, string> = {
  approved: "✓ Verified",
  pending: "Under review",
  rejected: "Not approved",
};

export default async function VerifyPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {},
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin?next=/account/verify");

  const { data: v } = await supabase
    .from("verifications")
    .select("id, status, submitted_at, verified_at, notes")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const verification = v as VerificationRow | null;

  return (
    <div className="max-w-2xl">
      <PageHeader
        eyebrow="Verification"
        title="Verify your identity"
        description="Verification unlocks offers and property documents. We use NZ AML/CFT-standard documents. It's free, one-time and usually reviewed within 1 business day."
      />

      {verification && (
        <div
          className={
            "mb-6 " +
            (verification.status === "approved"
              ? notice.success
              : verification.status === "rejected"
                ? notice.error
                : notice.warning)
          }
        >
          <p className="font-bold">{STATUS_LABEL[verification.status] ?? verification.status}</p>
          {verification.status === "pending" && verification.submitted_at && (
            <p className="mt-1">
              Submitted{" "}
              {new Date(verification.submitted_at).toLocaleString("en-NZ", { timeZone: "Pacific/Auckland" })}.
              We&apos;ll email you when the review is complete.
            </p>
          )}
          {verification.status === "rejected" && verification.notes && (
            <p className="mt-1">Reason: {verification.notes}</p>
          )}
          {verification.status === "approved" && verification.verified_at && (
            <p className="mt-1">
              Verified{" "}
              {new Date(verification.verified_at).toLocaleDateString("en-NZ", { timeZone: "Pacific/Auckland" })}.
            </p>
          )}
        </div>
      )}

      {(!verification || verification.status === "rejected") && <VerifyForm userId={user.id} />}
    </div>
  );
}
