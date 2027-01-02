// src/components/help/faqs.ts
// One place for FAQ wording, used by the home page FAQ and the /help page.
// Items marked "Confirm" in comments depend on decisions still to be finalised.

export type Faq = { q: string; a: string };

/** The first six are shown on the home page. */
export const SELLER_FAQS: Faq[] = [
  {
    q: "Is it legal and safe to sell my home without an agent?",
    a: "Yes. Selling privately is legal in New Zealand. VendorHub gives you the tools to do it safely: buyers pass an identity check before they can make an offer (it confirms who they are, not their finance), and your lawyer or conveyancer handles the formal agreement and settlement.",
  },
  {
    q: "What does it cost?",
    a: "You choose a pack with a fixed upfront fee and a monthly listing fee while your home is listed. There's no sales commission, and never a percentage of your sale price. All prices include GST. Legal fees and advertising on other sites are extra and not included.",
  },
  {
    q: "When do I pay?",
    a: "Creating your account is free. You only pay when you're ready to list: your pack's upfront fee, paid securely by card, then a monthly listing fee while your home is listed. Your first payment is the upfront fee plus the first month. Nothing more when it sells.",
  },
  {
    q: "What if my home doesn't sell?",
    a: "You're never on the hook for commission. You'll have paid your upfront fee and the monthly fee for the months your home was listed, and nothing more. Your listing tools, buyer messages and offer history stay in your account, so you can adjust your price or refresh your photos and keep going.",
  },
  {
    q: "Who handles the legal side?",
    a: "Your own lawyer or conveyancer. They prepare or check the sale and purchase agreement and handle settlement, just as they would with an agent sale. Talk to them before you sign anything.",
  },
  {
    q: "How do I know what price to ask?",
    a: "Start with our free valuation estimate. It gives an indicative range based on property records and nearby sales. It isn't a registered valuation, so some sellers also get one from a registered valuer.",
  },
  {
    q: "Which pack should I choose?",
    a: "Starter suits confident sellers who want the tools and will run the sale themselves. Pro adds follow-up tasks and reminders for you, a buyer pipeline and marketing tools. Elite adds extra support and preparation, subject to availability. You remain responsible for your sale. Advertising on other sites is extra and not included.",
  },
  {
    q: "What is the Ready to buy badge?",
    a: "Listings earn the badge when the seller has prepared the essential documents: a LIM, record of title, building report (not needed for a bare section), council property file, seller disclosure statement and chattels schedule. Each one must be checked for privacy, shared with buyers and recent enough, the weathertightness disclosure must be completed and the seller's identity verified. Some types of ownership need extra documents. The badge shows the documents are prepared. It does not certify the property's condition, legal compliance or value.",
  },
];

// Defaults from the buyer experience plan (section 10)
export const BUYER_FAQS: Faq[] = [
  {
    q: "Does it cost anything to buy through VendorHub?",
    a: "No. Searching, saving homes, messaging owners, booking viewings and making offers are free for buyers.",
  },
  {
    q: "Who do I deal with?",
    a: "The owner. You message them, book viewings with them and send your offer to them through VendorHub.",
  },
  {
    q: "Why do I need to verify my identity?",
    a: "Only verified buyers can make offers. It shows owners you're a genuine buyer and helps keep everyone safe.",
  },
  {
    q: "What documents can I see?",
    a: "It depends on the listing. Look for the Ready to buy badge: it means the owner has prepared the essential documents, each checked for privacy and up to date. Some documents may need the owner's approval first. The badge does not certify the property's condition, so get your own advice.",
  },
  {
    q: "How do I make an offer?",
    a: "Send it from the listing page. Include your price and any conditions, then negotiate with the owner on one clear timeline. Your lawyer prepares or checks the formal agreement.",
  },
  {
    q: "What happens to my deposit?",
    a: "Your deposit is usually paid into the seller's lawyer's trust account and held there under the terms of your agreement. Never pay a deposit directly to the owner or into a personal bank account. Your lawyer will confirm the amount, timing and account details for your purchase.",
  },
  {
    q: "Can I get alerts for new homes?",
    a: "Yes. Search for homes on the Buy page, then choose Get alerts for this search. You need to be signed in. We email you when a new home matches, at most once a day and only when there's something new. Street addresses that owners have hidden are never shown. You can have up to 10 alerts.",
  },
  {
    q: "How do I stop or change an alert?",
    a: "Choose Stop this alert at the bottom of any alert email, or open Alerts in your account to pause, switch on or delete an alert. Pausing keeps the alert, so you can switch it back on later.",
  },
];

export const ACCOUNT_FAQS: Faq[] = [
  {
    q: "I've forgotten my password.",
    a: "Use the Forgot password link on the sign-in page and we'll email you a link to set a new one.",
  },
  {
    q: "How do I contact VendorHub?",
    a: "Use the contact page and we'll get back to you.",
  },
];
