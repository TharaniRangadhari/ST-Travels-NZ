import "server-only";
import { randomUUID } from "node:crypto";
import type { Role, SessionUser } from "@/lib/types";
import { all, get, nowIso, run, tx } from "../db";

interface UserRow extends SessionUser { password_hash: string }

export function findUserByEmail(email: string) {
  return get<UserRow>("SELECT id, email, name, role, password_hash FROM users WHERE email = ?", email);
}

export function createUser(input: { email: string; name: string; passwordHash: string; role?: Role }): SessionUser {
  const id = randomUUID();
  const role = input.role ?? "client";
  tx(() => {
    run("INSERT INTO users (id, email, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)", id, input.email, input.name, role, input.passwordHash, nowIso());
    // Link enquiries sent before the account existed, matched on the same email.
    run("UPDATE enquiries SET user_id = ? WHERE user_id IS NULL AND contact_email = ?", id, input.email);
  });
  return { id, email: input.email, name: input.name, role };
}

export function updateName(userId: string, name: string) {
  run("UPDATE users SET name = ? WHERE id = ?", name, userId);
}

/** Everything held about a client, for a Privacy Act access request. Passport numbers stay masked. */
export function exportUserData(userId: string) {
  return {
    exportedAt: nowIso(),
    account: get("SELECT id, email, name, role, created_at AS createdAt FROM users WHERE id = ?", userId),
    enquiries: all("SELECT id, destination, depart_date AS departDate, return_date AS returnDate, notes, status, created_at AS createdAt FROM enquiries WHERE user_id = ?", userId),
    trips: all("SELECT id, title, destination, status, depart_date AS departDate, return_date AS returnDate FROM trips WHERE user_id = ?", userId),
    travellers: all(
      "SELECT t.trip_id AS tripId, t.given_names AS givenNames, t.surname, t.passport_last4 AS passportLast4, t.passport_expiry AS passportExpiry FROM travellers t JOIN trips p ON p.id = t.trip_id WHERE p.user_id = ?",
      userId,
    ),
    payments: all("SELECT y.id, y.trip_id AS tripId, y.amount_cents AS amountCents, y.status, y.created_at AS createdAt FROM payments y JOIN trips p ON p.id = y.trip_id WHERE p.user_id = ?", userId),
    messages: all("SELECT trip_id AS tripId, body, created_at AS createdAt FROM messages WHERE user_id = ?", userId),
  };
}

/**
 * Deletes a client account. Trips with a paid deposit are kept (anonymised enquiries
 * stay for the advisor) because booking records must be retained for accounting.
 */
export function deleteClient(userId: string): { deleted: boolean; reason?: string } {
  const paid = get<{ n: number }>("SELECT COUNT(*) AS n FROM payments y JOIN trips p ON p.id = y.trip_id WHERE p.user_id = ? AND y.status = 'succeeded'", userId)!.n;
  if (paid > 0) return { deleted: false, reason: "You have a paid booking, so we need to keep its records. An advisor will contact you to close your account." };
  tx(() => {
    run("UPDATE enquiries SET contact_name = 'Deleted user', contact_email = 'deleted@invalid', contact_phone = NULL, notes = NULL WHERE user_id = ?", userId);
    run("DELETE FROM enquiry_travellers WHERE enquiry_id IN (SELECT id FROM enquiries WHERE user_id = ?)", userId);
    run("DELETE FROM users WHERE id = ?", userId); // cascades to sessions and trips
  });
  return { deleted: true };
}
