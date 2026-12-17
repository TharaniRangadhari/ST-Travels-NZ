// Records a narrated product demo of TS Trip Hub as a video (WebM), using Playwright.
//
//   node scripts/dev/demo-video.mjs [baseURL] [out.webm] [--no-voice] [--voice=Sonia]
//
// Defaults: http://localhost:3200 → Documents/08-Demo/TS-Trip-Hub-Demo.webm
// Run it against a production build with demo data (SEED_DEMO_DATA=1), so there is no developer
// badge and the demo accounts exist. It sends one quote request, which lands in that database.
// Captions, a visible pointer and the title cards are drawn into the page while recording;
// nothing is changed in the app itself. A natural voice reads the narration in demo-voice.mjs over
// background music; each scene waits for its line to finish, and an .srt subtitle file is written too.
// The voice is recorded from the speakers first, so keep other sounds off while that part runs.
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { chromium } from "@playwright/test";
import { DEMO_PASSWORD, isoInDays, users } from "../../tests/automation/support/test-data.ts";
import { joinVoice, mixTrack, soundtrack, speakAll, writeSrt } from "./demo-voice.mjs";

const args = process.argv.slice(2);
const voice = !args.includes("--no-voice");
const [base = "http://localhost:3200", out = "Documents/08-Demo/TS-Trip-Hub-Demo.webm"] = args.filter((a) => !a.startsWith("--"));
const size = { width: 1280, height: 720 };
const videoDir = join(dirname(out), ".recording");

// Drawn on every page: a caption bar, a pointer that follows the mouse, and a click ripple.
const overlay = () => {
  // Title cards are blank pages, where storage is off; captions then just aren't carried over.
  const store = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };
  const install = () => {
    if (document.getElementById("demo-caption") || !document.body) return;
    const style = document.createElement("style");
    style.textContent = `
      #demo-caption { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); z-index: 2147483647;
        max-width: 1000px; padding: 12px 22px; border-radius: 14px; background: rgba(17,17,17,.86); color: #fff;
        font: 600 20px/1.35 system-ui, "Segoe UI", sans-serif; text-align: center; box-shadow: 0 8px 30px rgba(0,0,0,.3);
        transition: opacity .3s; pointer-events: none; }
      #demo-caption small { display: block; font-weight: 400; font-size: 15px; opacity: .85; margin-top: 2px; }
      #demo-caption:empty { opacity: 0; }
      #demo-pointer { position: fixed; z-index: 2147483647; width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 50%;
        background: rgba(244,63,94,.35); border: 2px solid #e11d48; pointer-events: none; transition: transform .1s; left: -50px; top: -50px; }
      #demo-pointer.down { transform: scale(.7); background: rgba(244,63,94,.6); }`;
    document.head.append(style);
    const caption = Object.assign(document.createElement("div"), { id: "demo-caption" });
    const pointer = Object.assign(document.createElement("div"), { id: "demo-pointer" });
    document.body.append(caption, pointer);
    const saved = store.get("demo-caption");
    if (saved) caption.innerHTML = saved;
    const at = JSON.parse(store.get("demo-pointer") ?? "null");
    if (at) Object.assign(pointer.style, { left: `${at[0]}px`, top: `${at[1]}px` });
  };
  window.addEventListener("mousemove", (e) => {
    const p = document.getElementById("demo-pointer");
    if (p) Object.assign(p.style, { left: `${e.clientX}px`, top: `${e.clientY}px` });
    store.set("demo-pointer", JSON.stringify([e.clientX, e.clientY]));
  }, true);
  window.addEventListener("mousedown", () => document.getElementById("demo-pointer")?.classList.add("down"), true);
  window.addEventListener("mouseup", () => document.getElementById("demo-pointer")?.classList.remove("down"), true);
  window.__demoCaption = (html) => {
    store.set("demo-caption", html);
    install();
    document.getElementById("demo-caption").innerHTML = html;
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install);
  else install();
};

const card = (title, lines) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  body { margin: 0; height: 100vh; display: grid; place-items: center; font-family: system-ui, "Segoe UI", sans-serif;
    background: radial-gradient(circle at 30% 20%, #fb7185, #e11d48 45%, #9f1239); color: #fff; }
  .box { text-align: center; max-width: 900px; padding: 0 40px; }
  .logo { width: 84px; height: 84px; border-radius: 22px; background: rgba(255,255,255,.18); display: grid; place-items: center;
    margin: 0 auto 26px; font-size: 44px; box-shadow: 0 10px 30px rgba(0,0,0,.2); }
  h1 { font-size: 54px; margin: 0 0 8px; letter-spacing: -.02em; }
  p { font-size: 24px; margin: 6px 0; opacity: .95; }
  .small { font-size: 17px; opacity: .8; margin-top: 26px; }
</style></head><body><div class="box"><div class="logo">✈</div><h1>${title}</h1>${lines.map((l) => `<p${l.startsWith("~") ? ' class="small"' : ""}>${l.replace(/^~/, "")}</p>`).join("")}</div></body></html>`;

const voiceName = args.find((a) => a.startsWith("--voice="))?.slice(8) || "Sonia";
const clips = voice ? await speakAll(join(dirname(out), ".voice"), voiceName) : undefined;
const browser = await chromium.launch({ channel: "msedge" });
rmSync(videoDir, { recursive: true, force: true });
const context = await browser.newContext({ baseURL: base, viewport: size, recordVideo: { dir: videoDir, size }, locale: "en-NZ", timezoneId: "Pacific/Auckland" });
await context.addInitScript(overlay);
const page = await context.newPage();
page.setDefaultTimeout(30_000);
const started = Date.now(); // the video starts with the page
const cues = [];
let talkingUntil = 0;

const wait = (s) => page.waitForTimeout(s * 1000);
const say = async (text, sub = "") => {
  await page.evaluate((html) => window.__demoCaption?.(html), sub ? `${text}<small>${sub}</small>` : text);
};
const pointAt = async (locator) => {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (box) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 25 });
  await wait(0.3);
};
const click = async (locator) => { await pointAt(locator); await locator.click(); };
const type = async (locator, text) => { await click(locator); await locator.pressSequentially(text, { delay: 55 }); };
const scrollBy = async (y, steps = 12) => {
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, y / steps); await wait(0.06); }
  await wait(0.6);
};
// A new scene starts with no caption, so the last scene's words don't linger on the next page.
const go = async (path) => { await hush(); await say(""); await page.goto(path, { waitUntil: "load" }); await wait(0.6); };
const step = (name) => console.log(`• ${name}`);
// Waits for the voice to finish its line, so the picture doesn't move on mid-sentence.
const hush = async () => { const left = talkingUntil - Date.now(); if (left > 0) await page.waitForTimeout(left + 350); };
const speak = async (key) => {
  if (!clips) return;
  await hush();
  cues.push({ key, at: (Date.now() - started) / 1000 });
  talkingUntil = Date.now() + clips[key].seconds * 1000;
};

// ---------- Title ----------
step("Title");
await page.setContent(card("TS Trip Hub", ["by ST Group of Companies", "Plan with AI. Book with a real advisor.", "~Product demo · New Zealand travel, domestic and overseas"]));
await speak("title");
await wait(4);

// ---------- Home ----------
step("Home page");
await go("/");
await speak("home");
await say("The home page", "Holidays at home and visiting whānau: places across Aotearoa and domestic flights");
await wait(3.5);
await hush(); await scrollBy(650);
await speak("places");
await say("Places to go in Aotearoa", "Each photo credits its photographer, as its licence requires");
await wait(3.5);
await hush(); await scrollBy(700);
await speak("routes");
await say("Popular domestic routes", "One click opens sample flights for that route");
await wait(3);
await hush(); await page.mouse.wheel(0, -3000);
await wait(1);

// ---------- Place search ----------
step("Place search");
await speak("search");
await say("Search any town or place in New Zealand");
const search = page.getByRole("combobox").first();
await type(search, "Queenstown");
const suggestion = page.getByRole("option").filter({ hasText: "Queenstown" }).filter({ hasNotText: "Airport" }).first();
await suggestion.waitFor().catch(() => {});
await speak("suggest");
await say("Suggestions appear as you type", "Towns, regions and sights from OpenStreetMap");
await wait(2);
await click(suggestion);
await wait(0.8);
await speak("dates");
await say("Then when you're travelling", "Or tick “Not sure yet” to see ideas");
await pointAt(page.getByLabel("Going"));
await page.getByLabel("Going").fill(isoInDays(40));
await wait(0.6);
await pointAt(page.getByLabel("Coming back"));
await page.getByLabel("Coming back").fill(isoInDays(45));
await wait(1.2);
await click(page.getByRole("button", { name: "Search" }).first());
await page.waitForURL(/\/search/, { waitUntil: "commit" });
await page.locator("h1").first().waitFor();
await wait(1);
await speak("place");
await say("Place page", "A summary from Wikipedia, the nearest airport, and a quote request with the place filled in");
await wait(4);
await hush(); await scrollBy(700);
await speak("nearby");
await say("Things to see nearby", "Loaded from Wikipedia while the page is already showing");
await wait(4);

// ---------- Flights ----------
step("Flights");
await go(`/search?type=flights&scope=nz&from=Auckland&to=Queenstown&trip=return&adults=2&children=0&depart=${isoInDays(40)}&ret=${isoInDays(45)}`);
await speak("flights");
await say("Domestic flights", "Clearly labelled as sample fares, not live prices: an advisor confirms the real fare");
await wait(3);
await hush(); await scrollBy(450);
await wait(2.5);
await speak("flightRequest");
await say("Request a flight and the quote form opens filled in");
await wait(2.5);

// ---------- Overseas ----------
step("Overseas");
await go("/overseas");
await speak("overseas");
await say("Going overseas", "Destinations from Aotearoa, with notes an advisor has checked");
await wait(3.5);
await hush(); await scrollBy(700);
await wait(2.5);

// ---------- Planner ----------
step("Planner");
await go("/plan");
await speak("planner");
await say("The AI trip planner", "Starter questions come from the advisors' question bank");
await wait(3);
const starter = page.getByText("Try one of these").locator("..").getByRole("button").filter({ hasText: "Queenstown" }).first();
await hush(); await click(starter);
await page.getByText("From our advisors' answers").first().waitFor();
await wait(0.8);
await speak("plannerAnswer");
await say("Answered from the question bank", "Reviewed by an advisor; prices are never stated as confirmed");
await wait(5);
await hush(); await type(page.locator("#msg"), "Do I need a visa to visit the USA?");
await click(page.getByRole("button", { name: "Send" }));
await page.getByRole("status").filter({ hasText: "Drafting…" }).waitFor({ state: "detached" }).catch(() => {});
await wait(1.5);
await speak("visa");
await say("Visa and health questions", "The planner points to the official source instead of stating a rule as fact");
await wait(5);

// ---------- Assistant ----------
step("Trip assistant");
await go("/");
await speak("assistant");
await say("The trip assistant, on every public page");
await click(page.getByRole("button", { name: "Ask about your trip" }));
const panel = page.getByRole("dialog", { name: "Trip assistant" });
await panel.waitFor();
await wait(1.2);
await type(page.locator("#chat-input"), "Can I pay a deposit?");
await page.keyboard.press("Enter");
await wait(3);
await speak("assistantAnswer");
await say("Quick answers from the help library", "With a way to reach a person when it doesn't know");
await wait(4);
await page.keyboard.press("Escape");
await wait(0.8);

// ---------- Quote request ----------
step("Quote request");
await go("/enquiry");
await speak("quote");
await say("Request a quote", "The form checks itself as you go and explains anything missing");
await wait(2.5);
await type(page.locator("#dest"), "Rarotonga, Cook Islands");
await page.locator("#depart").fill(isoInDays(75));
await page.locator("#ret").fill(isoInDays(82));
await type(page.locator("#notes"), "Family holiday for two adults, beachfront if possible.");
await type(page.locator("#cname"), "Mere Demo");
await type(page.locator("#cemail"), "mere.demo@example.test");
await type(page.locator("#g0"), "Mere");
await type(page.locator("#s0"), "Demo");
await click(page.locator("#m0"));
await speak("passport");
await say("Names as they appear on the passport", "Checked before anything is booked");
await wait(2);
await click(page.getByRole("button", { name: /send/i }));
await page.getByText(/ENQ-\d+/).first().waitFor();
await wait(0.8);
await speak("sent");
await say("Sent: the request gets a reference", "It goes straight to the advisors' inbox");
await wait(4);

// ---------- Client ----------
step("Client area");
await go("/login?next=/trips");
await speak("login");
await say("Clients sign in to see their trips");
await wait(1.5);
await type(page.getByLabel("Email"), users.client.email);
await type(page.getByLabel("Password"), DEMO_PASSWORD);
await click(page.getByRole("button", { name: "Sign in" }));
await page.waitForURL(/\/trips/, { waitUntil: "commit" });
await wait(1);
await speak("trips");
await say(`My trips: ${users.client.name}`, "Every trip, its status and what's next");
await wait(3.5);
const trip = page.locator('a[href^="/trips/TRP-"]').first();
await hush(); await click(trip);
await page.locator("h1").first().waitFor();
await wait(1);
await speak("trip");
await say("A trip, with a live disruption alert", "Demo data: the airline cancelled a flight, and the advisor is already rebooking");
await wait(3.5);
await hush(); await scrollBy(700);
await speak("tripMore");
await say("Everything in one place", "Itinerary, reminders, documents and messages with the advisor");
await wait(3);

// ---------- Advisor ----------
step("Advisor workbench");
await context.clearCookies();
await go("/login?next=/advisor");
await speak("advisorLogin");
await say("Advisors sign in to the workbench");
await wait(1.2);
await type(page.getByLabel("Email"), users.advisor.email);
await type(page.getByLabel("Password"), DEMO_PASSWORD);
await click(page.getByRole("button", { name: "Sign in" }));
await page.waitForURL(/\/advisor/, { waitUntil: "commit" });
await wait(1);
await speak("workbench");
await say(`The advisor workbench: ${users.advisor.name}`, "What needs doing today, at a glance");
await wait(4);
await go("/advisor/enquiries");
await speak("enquiries");
await say("Enquiries", "The quote request from a moment ago is already here, ready to build a quote");
await wait(4.5);
await go("/advisor/approvals");
await speak("approvals");
await say("Approvals: AI drafts, a person approves", "Nothing AI-written reaches a client until an advisor checks it");
await wait(4.5);
await go("/advisor/plan-questions");
await speak("bank");
await say("The planner's question bank", "Advisors write and review the answers the planner gives");
await wait(4);

// ---------- End ----------
step("End card");
await hush();
await page.setContent(card("TS Trip Hub", ["by ST Group of Companies", "AI drafts. A person approves.", "~Demo data only · sample fares are not live prices"]));
await speak("end");
await wait(4);
await hush();
await wait(1);

const seconds = (Date.now() - started) / 1000;
const video = page.video();
await context.close();
await browser.close();
mkdirSync(dirname(out), { recursive: true });
if (!clips) {
  renameSync(await video.path(), out);
} else {
  step("Voice-over");
  const track = join(videoDir, "voice.wav"), opus = join(videoDir, "voice.webm");
  mixTrack(clips, cues, seconds, track);
  writeFileSync(join(videoDir, "cues.json"), JSON.stringify({ seconds, cues }));
  await soundtrack(track, cues.map(({ key, at }) => [at, at + clips[key].seconds]), seconds, opus);
  joinVoice(await video.path(), opus, out);
  writeSrt(clips, cues, out.replace(/\.webm$/, ".srt"));
  console.log(`Narration: ${cues.length} lines, subtitles in ${out.replace(/\.webm$/, ".srt")}`);
}
rmSync(videoDir, { recursive: true, force: true });
console.log(`Video written to ${out}`);
