import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { get, run } from "../db";
import { env } from "../env";
import { logger } from "../log";

// One place that talks to the Claude API. Every call:
//  - is off unless AI_ENABLED=1 (callers then use their built-in sample replies),
//  - counts against a daily request budget (AI_DAILY_REQUEST_LIMIT),
//  - has a short timeout and a fixed output cap,
//  - returns schema-checked JSON, so pages never render free-form model output as markup,
//  - opts into the server-side refusal fallback, so a declined request is retried on a fallback model,
//  - never logs prompts or replies, which may contain personal details.

let client: Anthropic | undefined;
function anthropic() {
  // Credentials come from ANTHROPIC_API_KEY (or an `ant auth login` profile in development).
  client ??= new Anthropic({ timeout: 45_000, maxRetries: 1 });
  return client;
}

export const aiEnabled = () => env.AI_ENABLED === "1";

const today = () => new Date().toISOString().slice(0, 10);

function underBudget() {
  const row = get<{ requests: number }>("SELECT requests FROM ai_usage WHERE day = ?", today());
  return (row?.requests ?? 0) < env.AI_DAILY_REQUEST_LIMIT;
}

function recordUsage(input: number, output: number) {
  run(
    "INSERT INTO ai_usage (day, requests, input_tokens, output_tokens) VALUES (?, 1, ?, ?) ON CONFLICT(day) DO UPDATE SET requests = requests + 1, input_tokens = input_tokens + excluded.input_tokens, output_tokens = output_tokens + excluded.output_tokens",
    today(),
    input,
    output,
  );
}

export function aiUsageToday() {
  return get<{ requests: number; input_tokens: number; output_tokens: number }>("SELECT requests, input_tokens, output_tokens FROM ai_usage WHERE day = ?", today()) ?? { requests: 0, input_tokens: 0, output_tokens: 0 };
}

export class AiUnavailable extends Error {}

interface StructuredRequest<S extends z.ZodType> {
  system: string;
  messages: Anthropic.Beta.BetaMessageParam[];
  schema: S;
  maxTokens?: number;
  effort?: "low" | "medium" | "high";
}

/** Asks Claude for JSON matching `schema`. Throws AiUnavailable when AI is off, over budget or fails. */
export async function structured<S extends z.ZodType>({ system, messages, schema, maxTokens = 4000, effort = "low" }: StructuredRequest<S>): Promise<z.output<S>> {
  if (!aiEnabled()) throw new AiUnavailable("AI is turned off");
  if (!underBudget()) throw new AiUnavailable("Daily AI budget used up");

  try {
    const response = await anthropic().beta.messages.parse({
      model: env.AI_MODEL,
      max_tokens: maxTokens,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort, format: betaZodOutputFormat(schema) },
      system,
      messages,
    });
    recordUsage(response.usage.input_tokens, response.usage.output_tokens);
    if (response.stop_reason === "refusal") throw new AiUnavailable("The request was declined");
    if (response.stop_reason === "max_tokens") throw new AiUnavailable("The reply was cut off");
    if (!response.parsed_output) throw new AiUnavailable("The reply did not match the expected format");
    return response.parsed_output as z.output<S>;
  } catch (e) {
    if (e instanceof AiUnavailable) throw e;
    if (e instanceof Anthropic.RateLimitError) throw new AiUnavailable("AI is busy");
    if (e instanceof Anthropic.AuthenticationError) {
      logger("ai").error("Authentication failed: check ANTHROPIC_API_KEY");
      throw new AiUnavailable("AI is not configured");
    }
    if (e instanceof Anthropic.APIError) {
      logger("ai").error("API error", { status: e.status });
      throw new AiUnavailable("AI request failed");
    }
    if (e instanceof Anthropic.APIConnectionError) throw new AiUnavailable("Could not reach the AI service");
    throw e;
  }
}
