import Link from "next/link";
import { listMyConversations } from "@/lib/messages/queries";
import { formatNzDate, formatNzTime } from "@/lib/viewings/time";
import PageHeader from "@/components/account/PageHeader";
import { pillOutline } from "@/components/account/styles";

export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const items = await listMyConversations();

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow="Inbox"
        title="Messages"
        description="Questions, viewing requests and replies with buyers and sellers."
      />

      {items.length === 0 ? (
        <div className="rounded-[28px] bg-sunday-peach-soft p-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm">
            💬
          </div>
          <h2 className="text-xl">No messages yet</h2>
          <p className="mx-auto mt-2 max-w-md text-slate-600">
            Questions you send from a listing, or that buyers send about yours, will appear here.
          </p>
          <Link href="/buy" className={pillOutline + " mt-6"}>
            Browse homes
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((i) => {
            const isUnread = i.unread > 0;
            return (
              <li key={i.id}>
                <Link
                  href={`/account/messages/${i.id}`}
                  className={
                    "flex gap-4 rounded-2xl p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sunday-purple/30 " +
                    (isUnread ? "bg-surface ring-2 ring-inset ring-sunday-purple/30" : "bg-surface")
                  }
                >
                  <span
                    aria-hidden="true"
                    className={
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg " +
                      (i.role === "seller" ? "bg-blue-50" : "bg-sunday-mint")
                    }
                  >
                    {i.role === "seller" ? "🏡" : "🔑"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className={"truncate " + (isUnread ? "font-extrabold text-slate-900" : "font-bold text-slate-800")}>
                        {i.listing_title}
                      </p>
                      <span className="shrink-0 text-xs font-semibold text-slate-400">
                        {formatNzTime(i.last_message_at)}, {formatNzDate(i.last_message_at)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-500">
                      {i.role === "seller" ? `Buyer: ${i.other_name}` : "You enquired as a buyer"}
                    </p>
                    {i.last_body ? (
                      <p
                        className={
                          "mt-1 truncate text-sm " +
                          (i.last_kind === "system" ? "italic text-slate-400" : "text-slate-600")
                        }
                      >
                        {i.last_body}
                      </p>
                    ) : null}
                  </div>
                  {isUnread ? (
                    <span className="self-center rounded-full bg-sunday-purple px-2.5 py-1 text-xs font-bold text-white">
                      {i.unread}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
