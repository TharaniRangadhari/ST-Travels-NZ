// Types for the trip assistant's FAQ store, shared by the server and the chat widget.
export interface FaqLink { label: string; href: string; external?: boolean }
export interface Faq { id: string; category: string; question: string; answer: string; keywords: string[]; links: FaqLink[] }
export interface Category { id: string; name: string; icon: string }

export interface ChatAnswer {
  text: string;
  links: FaqLink[];
  source: "faq" | "flight" | "place" | "fallback";
  faqId?: string;
  category?: string;
  draft?: boolean; // AI-style suggestion rather than an advisor-reviewed answer
}

export interface ChatResult {
  answer: ChatAnswer;
  related: { id: string; question: string }[];
}
