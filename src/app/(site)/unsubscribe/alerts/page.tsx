import { supabaseAdmin } from "@/lib/supabase/admin";
import { verifyAlertUnsubscribe } from "@/lib/alerts/unsubscribe";

export const dynamic = "force-dynamic";
export const metadata = { title: "Stop an alert | VendorHub", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined);

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <div className="rounded-[28px] bg-white p-6 shadow-md sm:p-8">
        <h1 className="text-2xl text-slate-900">{title}</h1>
        <div className="mt-3 text-slate-600">{children}</div>
      </div>
    </main>
  );
}

const btn =
  "inline-flex h-11 items-center justify-center rounded-full bg-sunday-purple px-6 text-sm font-bold text-white shadow-md transition hover:bg-blue-700";

export default async function AlertUnsubscribePage({ searchParams }: Props) {
  const sp = await searchParams;

  if (one(sp.done) === "1") {
    return (
      <Shell title="Alert stopped">
        <p>You won&apos;t get emails for this alert any more. You can switch it back on any time from your account.</p>
        <a href="/account/alerts" className={btn + " mt-6"}>
          Go to my alerts
        </a>
      </Shell>
    );
  }
  if (one(sp.error) === "1") {
    return (
      <Shell title="Something went wrong">
        <p>Please try the link in the email again, or sign in and pause the alert from your account.</p>
      </Shell>
    );
  }

  const a = one(sp.a) ?? "";
  const t = one(sp.t) ?? "";
  let valid = false;
  try {
    valid = verifyAlertUnsubscribe(a, t);
  } catch {
    valid = false;
  }
  if (!valid) {
    return (
      <Shell title="This link isn't valid">
        <p>Use the link in the email again. If it still doesn&apos;t work, sign in and pause the alert from your account.</p>
        <a href="/account/alerts" className={btn + " mt-6"}>
          Go to my alerts
        </a>
      </Shell>
    );
  }

  const { data } = await supabaseAdmin.from("saved_searches").select("name").eq("id", a).maybeSingle();
  const name = (data as { name: string } | null)?.name ?? "this alert";

  return (
    <Shell title="Stop this alert?">
      <p>
        You&apos;ll stop getting emails for <strong className="text-slate-900">{name}</strong>. The alert stays in your
        account, so you can switch it back on later.
      </p>
      <form method="post" action="/api/alerts/unsubscribe" className="mt-6">
        <input type="hidden" name="a" value={a} />
        <input type="hidden" name="t" value={t} />
        <input type="hidden" name="from" value="page" />
        <button type="submit" className={btn}>
          Stop this alert
        </button>
      </form>
    </Shell>
  );
}
