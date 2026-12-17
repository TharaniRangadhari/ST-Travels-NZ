// Checks the trip assistant answers common phrasings correctly.
// Run with the dev server up:  node scripts/test-chat.mjs [baseUrl]
const base = process.argv[2] ?? "http://localhost:3000";
// The API only accepts writes from its own site (CSRF protection), so send a matching Origin.
const headers = { "Content-Type": "application/json", Origin: new URL(base).origin };

// [message, expected faq id or source]
const cases = [
  ["Do I need a visa?", "documents-01"],
  ["do i need a visa for japan", "documents-01"],
  ["how long should my passport be valid", "documents-02"],
  ["renew passport", "documents-03"],
  ["can I get my money back if I cancel", "changes-02"],
  ["my flight got cancelled what now", "changes-03"],
  ["how much luggage can i bring", "baggage-01"],
  ["can i add another suitcase", "baggage-02"],
  ["when can I check in online", "baggage-03"],
  ["what deposit do I pay", "payments-01"],
  ["is there a booking fee", "payments-05"],
  ["my card was declined", "payments-06"],
  ["are prices in nzd", "payments-04"],
  ["how do I get a quote", "booking-01"],
  ["where are my e-tickets", "booking-05"],
  ["do I need travel insurance", "insurance-01"],
  ["what vaccinations do I need", "insurance-02"],
  ["talk to a human", "about-01"],
  ["is this a robot", "about-02"],
  ["how is my data protected", "about-03"],
  ["good places for a holiday with toddlers", "planning-02"],
  ["can you book cruises", "planning-06"],
  ["can I pick my seat", "flights-03"],
  ["are your prices live", "flights-02"],
  ["can i use airpoints", "flights-07"],
  ["flights to Tokyo", "flight"],
  ["cheap flights to sydney", "flight"],
  ["ideas for Fiji", "place"],
  ["Rarotonga", "place"],
  ["luggage allowance on flights to London", "baggage-01"],
  ["what's the meaning of life", "fallback"],
];

/** POSTs to the chat API, waiting out the rate limit (30 a minute) when it is hit. */
async function ask(message) {
  for (;;) {
    const res = await fetch(`${base}/api/chat`, { method: "POST", headers, body: JSON.stringify({ message }) });
    if (res.status !== 429) return res;
    const wait = Number(res.headers.get("retry-after") ?? 10);
    console.log(`(rate limited, waiting ${wait}s)`);
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
}

let pass = 0;
const times = [];
for (const [message, expected] of cases) {
  const res = await ask(message);
  const json = await res.json();
  const got = json.answer.source === "faq" ? json.answer.faqId : json.answer.source;
  times.push(json.ms);
  const ok = got === expected;
  if (ok) pass++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${message.padEnd(42)} → ${got}${ok ? "" : `  (expected ${expected})`}`);
}

// Input validation
const bad = await ask("");
const long = await ask("x".repeat(501));
console.log(`\nEmpty message → ${bad.status} (expect 422); 501 chars → ${long.status} (expect 422)`);
console.log(`${pass}/${cases.length} passed · server lookup time max ${Math.max(...times)} ms, avg ${(times.reduce((a, b) => a + b, 0) / times.length).toFixed(2)} ms`);
process.exitCode = pass === cases.length && bad.status === 422 && long.status === 422 ? 0 : 1;
