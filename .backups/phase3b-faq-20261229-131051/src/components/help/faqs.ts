// src/components/help/faqs.ts
// One place for FAQ wording, used by the home page FAQ and the /help page.
// Items marked "Confirm" in comments depend on decisions still to be finalised.

export type Faq = { q: string; a: string };

/** The first six are shown on the home page. */
export const SELLER_FAQS: Faq[] = [
  {
    q: "Is it legal and safe to sell my home without an agent?",
    a: "Yes. Selling privately is legal in New Zealand. VendorHub gives you the tools to do it safely: only identity-verified buyers can make offers, and your lawyer or conveyancer handles the formal agreement and settlement.",
  },
  {
    q: "What does it cost?",
    a: "You choose a pack with a fixed upfront fee and a small monthly fee while your home is listed. There's no commission, whatever your home sells for. All prices include GST.",
  },
  {
    // Confirm once Stripe payments are live
    q: "When do I pay?",
    a: "Nothing is charged when you create your account. You pay your pack's upfront fee when you're ready to start selling, then the monthly fee while your home is listed.",
  },
  {
    q: "What if my home doesn't sell?",
    a: "There's no commission to pay. You only pay the upfront fee and the monthly fee for the months your home is listed.",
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
    a: "Starter suits confident sellers who want the tools and will run the sale themselves. Pro adds wider reach and more help, and Elite is the most hands-on, including offer management and handover to your lawyer.",
  },
  {
    q: "What is the Ready to buy badge?",
    a: "Listings earn the badge when the seller uploads key documents such as the LIM and record of title. It helps buyers move faster and shows you're organised.",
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
    a: "It depends on the listing. Look for the Ready to buy badge, which means the owner has uploaded key documents such as the LIM and record of title.",
  },
  {
    q: "How do I make an offer?",
    a: "Send it from the listing page. Include your price and any conditions, then negotiate with the owner on one clear timeline. Your lawyer prepares or checks the formal agreement.",
  },
  {
    q: "What happens to my deposit?",
    a: "Deposits are normally paid to a lawyer's trust account, not to the owner. Your lawyer will explain how this works for your purchase.",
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
