// Shared by the server actions and the seller's composer.

export const EMAIL_TEMPLATES = ["after_viewing", "price_update", "new_open_home", "custom"] as const;
export type EmailTemplate = (typeof EMAIL_TEMPLATES)[number];

export const TEMPLATE_LABELS: Record<EmailTemplate, string> = {
  after_viewing: "After a viewing",
  price_update: "Price update",
  new_open_home: "New open home",
  custom: "Write my own",
};

export const MAX_SUBJECT = 120;
export const MAX_BODY = 1800;
export const EMAIL_GAP_DAYS = 3;

// Anything in [square brackets] must be replaced before sending.
export const PLACEHOLDER = /\[[^\]]+\]/;

export type LeadEmailStatus = {
  allowed: boolean;
  reason: "pro_feature" | "opted_out" | "no_email" | "rate_limited" | null;
  last_sent_at: string | null;
  next_allowed_at: string | null;
  opted_out: boolean;
};

export function templateText(t: EmailTemplate, firstName: string, title: string): { subject: string; body: string } {
  const hi = `Hi ${firstName},`;
  switch (t) {
    case "after_viewing":
      return {
        subject: `Following up: ${title}`,
        body: `${hi}\n\nThanks for coming to see ${title}. Do you have any questions, or would you like a second viewing?\n\nHappy to help.`,
      };
    case "price_update":
      return {
        subject: `Price update: ${title}`,
        body: `${hi}\n\nThanks for your interest in ${title}. I wanted to let you know the price is now [new price].\n\nHappy to answer any questions or arrange a viewing.`,
      };
    case "new_open_home":
      return {
        subject: `New open home: ${title}`,
        body: `${hi}\n\nI've added a new open home for ${title} on [day and time]. You can book a spot on the listing page.\n\nHope to see you there.`,
      };
    default:
      return { subject: "", body: `${hi}\n\n` };
  }
}