import { supabaseAdmin } from "@/lib/supabase/admin";
import { verifyUnsubscribe } from "@/lib/crm/unsubscribe";

export const dynamic = "force-dynamic";
export const metadata = { title: "Unsubscribe | VendorHub", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined);

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-xl px-6 py-16 text-sm leading-6 text-slate-700">{children}</div>;
}

export default async function UnsubscribePage({ searchParams }: Props) {
  const sp = await searchParams;

  if (one(sp.done) === "1") {
    return (
      <Shell>
        <h1 className="text-2xl font-semibold text-slate-900">{"You're unsubscribed"}</h1>
        <p className="mt-3">
          {"The seller can't email you about this listing through VendorHub any more. You can still message each other from your account."}
        </p>
      </Shell>
    );
  }
  if (one(sp.error) === "1") {
    return (
      <Shell>
        <h1 className="text-2xl font-semibold text-slate-900">Something went wrong</h1>
        <p className="mt-3">Please try the link in the email again, or contact support@vendorhub.co.nz.</p>
      </Shell>
    );
  }

  const l = one(sp.l) ?? "";
  const b = one(sp.b) ?? "";
  const t = one(sp.t) ?? "";
  let valid = false;
  try {
    valid = verifyUnsubscribe(l, b, t);
  } catch {
    valid = false;
  }

  if (!valid) {
    return (
      <Shell>
        <h1 className="text-2xl font-semibold text-slate-900">{"This link isn't valid"}</h1>
        <p className="mt-3">
          {"Use the link in the email again. If it still doesn't work, sign in and tick \"Don't email me about this listing\" on your message thread, or contact support@vendorhub.co.nz."}
        </p>
      </Shell>
    );
  }

  const { data } = await supabaseAdmin.from("listings").select("headline").eq("id", l).maybeSingle();
  const title = (data as { headline: string | null } | null)?.headline ?? "this listing";

  return (
    <Shell>
      <h1 className="text-2xl font-semibold text-slate-900">Stop emails about {title}?</h1>
      <p className="mt-3">
        {"The seller won't be able to email you about this home through VendorHub. You'll still get messages and booking emails you've asked for."}
      </p>
      <form method="post" action="/api/unsubscribe" className="mt-6">
        <input type="hidden" name="l" value={l} />
        <input type="hidden" name="b" value={b} />
        <input type="hidden" name="t" value={t} />
        <input type="hidden" name="from" value="page" />
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Stop emails
        </button>
      </form>
    </Shell>
  );
}