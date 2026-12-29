/**
 * Structured content for the De'System FAQ page.
 * Answers are audited against the current product, Terms and Privacy.
 */

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

export const faqDocument = {
  title: "FAQ",
  description:
    "Answers about verification, voting, cancellation, ads on Basic, what Basic includes and how to reach support.",
  version: "1.0",
  lastUpdated: "29 December 2026",
  eyebrow: "FAQ",
  headline: "Questions. Answered.",
  items: [
    {
      id: "does-paying-make-me-verified",
      question: "Does paying make me verified",
      answer:
        "No. Paying does not verify you. Plus includes a Plus membership badge, which is separate from identity verification, and Pro does not include a verification mark. Verified is an admin-managed badge, earned after review and never for sale.",
    },
    {
      id: "does-plus-get-a-stronger-vote",
      question: "Does Plus get a stronger vote",
      answer:
        "No. Every plan gets the same vote. A signal still needs 80 percent to pass, whether it comes from Basic, Pro or Plus.",
    },
    {
      id: "can-i-cancel-anytime",
      question: "Can I cancel anytime",
      answer:
        "Yes. You keep your plan until the end of the period you paid for, then you return to Basic. Your posts, Guilds and Shelf stay yours.",
    },
    {
      id: "why-are-there-ads-on-basic",
      question: "Why are there ads on Basic",
      answer:
        "Ads on Basic keep the free plan free. They appear in the Home feed and Apps directory, never in chats. Pro and Plus remove them, and ads never buy vote weight or a signal pass.",
    },
    {
      id: "what-does-basic-get",
      question: "What does Basic get",
      answer:
        "Basic is free, with shorter video uploads, Local AI on your device, and ads in the Home feed and Apps directory only. Ads never appear in chats.",
    },
    {
      id: "still-stuck",
      question: "Still stuck",
      answer:
        "Contact support@system101.network. Include your account email, the page or Guild link, and screenshots if you have them. Never send your password or payment PIN.",
    },
  ] satisfies FaqItem[],
} as const;
