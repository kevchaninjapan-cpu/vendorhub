import Link from "next/link";
import { notFound } from "next/navigation";
import { getConversationView, listingPath } from "@/lib/messages/queries";
import MessageThread from "@/components/listings/viewings/MessageThread";
import EmailPreference from "@/components/crm/EmailPreference";
import PageHeader from "@/components/account/PageHeader";
import { pillOutline } from "@/components/account/styles";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function ConversationPage({ params }: Props) {
  const { id } = await params;
  const view = await getConversationView(id);
  if (!view) notFound();

  const { item, viewerId, thread } = view;
  const path = listingPath(item);

  return (
    <div className="max-w-3xl">
      <PageHeader
        back={{ href: "/account/messages", label: "All messages" }}
        eyebrow={item.role === "seller" ? `Conversation with ${item.other_name}` : "Conversation with the seller"}
        title={<span className="text-2xl">{item.listing_title}</span>}
        actions={
          <>
            {path ? (
              <Link href={path} className={pillOutline}>
                View listing
              </Link>
            ) : null}
            {item.role === "seller" ? (
              <Link href={`/account/listings/${item.listing_id}/viewings`} className={pillOutline}>
                Viewings and requests
              </Link>
            ) : null}
          </>
        }
      />

      {item.role === "buyer" ? <EmailPreference listingId={item.listing_id} /> : null}

      <MessageThread
        thread={thread}
        viewerId={viewerId}
        otherLabel={item.role === "seller" ? item.other_name : "Seller"}
        defaultOpen
      />
    </div>
  );
}
