// Checks the trip assistant answers common phrasings correctly.
// Run with the dev server up:  node scripts/test-chat.mjs [baseUrl]
const base = process.argv[2] ?? "http://localhost:3000";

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

let pass = 0;
const times = [];
for (const [message, expected] of cases) {
  const res = await fetch(`${base}/api/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message }) });
  const json = await res.json();
  const got = json.answer.source === "faq" ? json.answer.faqId : json.answer.source;
  times.push(json.ms);
  const ok = got === expected;
  if (ok) pass++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${message.padEnd(42)} → ${got}${ok ? "" : `  (expected ${expected})`}`);
}

// Input validation
const bad = await fetch(`${base}/api/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: "" }) });
const long = await fetch(`${base}/api/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: "x".repeat(501) }) });
console.log(`\nEmpty message → ${bad.status} (expect 400); 501 chars → ${long.status} (expect 400)`);
console.log(`${pass}/${cases.length} passed · server lookup time max ${Math.max(...times)} ms, avg ${(times.reduce((a, b) => a + b, 0) / times.length).toFixed(2)} ms`);
process.exitCode = pass === cases.length && bad.status === 400 && long.status === 400 ? 0 : 1;
