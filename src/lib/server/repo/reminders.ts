import "server-only";
import { formatDate } from "@/lib/format";
import { all, run, nowIso } from "../db";
import { env } from "../env";
import { sendEmail, templates } from "../integrations/email";

/** How many days before a reminder is due the client is emailed. */
export const REMINDER_LEAD_DAYS = 3;

interface DueReminder { id: string; type: string; due: string; tripId: string; title: string; email: string; name: string }

/**
 * Emails each client reminder that falls due within the next few days, once.
 * Run by /api/cron/maintenance. Reminders already done (e.g. a paid deposit) are skipped.
 */
export async function sendDueReminders(now = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() + REMINDER_LEAD_DAYS * 86_400_000).toISOString().slice(0, 10);
  const due = all<DueReminder>(
    `SELECT r.id, r.type, r.due, t.id AS tripId, t.title, u.email, u.name
       FROM reminders r JOIN trips t ON t.id = r.trip_id JOIN users u ON u.id = t.user_id
      WHERE r.done = 0 AND r.emailed_at IS NULL AND substr(r.due, 1, 10) <= ?
      ORDER BY r.due`,
    cutoff,
  );
  for (const r of due) {
    const firstName = r.name.split(" ")[0];
    await sendEmail({ to: r.email, ...templates.reminder(firstName, r.title, r.type, formatDate(r.due), `${env.SITE_URL}/trips/${r.tripId}`) });
    // Marked per reminder, so a failure part-way through doesn't resend the ones already sent.
    run("UPDATE reminders SET emailed_at = ? WHERE id = ?", nowIso(), r.id);
  }
  return due.length;
}
