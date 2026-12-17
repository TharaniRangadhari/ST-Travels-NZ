import "server-only";
import type { OutboxEmail } from "@/lib/types";
import { all, nowIso, run } from "../db";
import { env } from "../env";

// Email goes through one function so the provider can be swapped without touching callers.
// The "outbox" provider stores each message in the database and shows it to advisors at
// /advisor/outbox instead of sending it: safe for development and demos.
// To send for real, add a provider here (e.g. Postmark or Amazon SES) and set EMAIL_PROVIDER.

export interface Email { to: string; subject: string; body: string }

export async function sendEmail(email: Email): Promise<void> {
  switch (env.EMAIL_PROVIDER) {
    case "outbox":
      run("INSERT INTO outbox (to_email, subject, body, status, created_at, sent_at) VALUES (?, ?, ?, 'sent', ?, ?)", email.to, email.subject, email.body, nowIso(), nowIso());
      return;
  }
}

export function listOutbox(limit = 50): OutboxEmail[] {
  return all<OutboxEmail>("SELECT id, to_email AS \"to\", subject, body, created_at AS createdAt, status FROM outbox ORDER BY id DESC LIMIT ?", limit);
}

type Message = Omit<Email, "to">;

export const templates = {
  enquiryReceived: (name: string, ref: string, destination: string): Message => ({
    subject: `We've got your enquiry (${ref})`,
    body: `Kia ora ${name},\n\nThanks for your enquiry about ${destination}. An ST Travels NZ advisor will send your quote in NZD within one working day.\n\nYour reference is ${ref}. Nothing is booked or charged until you say yes.\n\nNgā mihi,\nST Travels NZ\n\nFrom: ${env.EMAIL_FROM}`,
  }),
  quoteReady: (name: string, tripId: string, url: string): Message => ({
    subject: `Your quote is ready (${tripId})`,
    body: `Kia ora ${name},\n\nYour quote is ready. Choose a fare option and read its terms here:\n${url}\n\nPrices are held for a limited time.\n\nNgā mihi,\nST Travels NZ`,
  }),
  depositReceived: (name: string, amount: string, receipt: string): Message => ({
    subject: `Deposit received (${receipt})`,
    body: `Kia ora ${name},\n\nWe've received your deposit of ${amount}. Receipt: ${receipt}.\nYour advisor will now confirm your booking.\n\nNgā mihi,\nST Travels NZ`,
  }),
  advisorMessage: (name: string, tripId: string, body: string): Message => ({
    subject: `Message about ${tripId}`,
    body: `${body}\n\n— ${name}`,
  }),
  draftApproved: (body: string): Message => ({ subject: "A message from your ST Travels NZ advisor", body }),
  reminder: (name: string, tripTitle: string, what: string, due: string, url: string): Message => ({
    subject: `Reminder: ${what} (${due})`,
    body: `Kia ora ${name},

A reminder for your trip "${tripTitle}": ${what}, due ${due}.

See the details on your trip page:
${url}

Questions? Reply on your trip page and your advisor will help.

Ngā mihi,
ST Travels NZ`,
  }),
};
