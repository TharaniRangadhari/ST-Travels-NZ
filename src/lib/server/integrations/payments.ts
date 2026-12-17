import "server-only";
import { randomToken } from "../crypto";
import { env } from "../env";

// Payment provider adapter. Only a test provider exists for now: it never moves money.
// For launch, add a provider that redirects to the provider's hosted checkout page and
// confirms the result from a signed webhook, so card numbers never reach this server.

export interface ChargeRequest {
  amountCents: number;
  description: string;
  idempotencyKey: string;
  /** Honoured by the test provider only. */
  testOutcome: "success" | "declined";
}

export interface ChargeResult { status: "succeeded" | "declined"; providerRef: string; provider: string }

export async function charge(req: ChargeRequest): Promise<ChargeResult> {
  if (!Number.isInteger(req.amountCents) || req.amountCents <= 0) throw new Error("Invalid amount");
  switch (env.PAYMENT_PROVIDER) {
    case "test":
      return { status: req.testOutcome === "declined" ? "declined" : "succeeded", providerRef: `TEST-${randomToken(6)}`, provider: "test" };
  }
}

export const paymentsAreTestMode = env.PAYMENT_PROVIDER === "test";
