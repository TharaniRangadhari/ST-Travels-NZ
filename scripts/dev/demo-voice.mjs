// Voice-over for the demo video (demo-video.mjs): speaks the narration with a natural voice,
// lays the clips at the times they were cued during recording, adds background music that dips
// under the voice, encodes the soundtrack as Opus in the browser, and joins it to the video with
// Playwright's own ffmpeg (copying, so the picture is not re-encoded). Also writes an .srt file
// of the narration for muted viewers.
import { createHash } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";

// What the voice says. Each key is cued once in demo-video.mjs; the next cue waits for it to end.
export const NARRATION = {
  title: "Hi! Welcome to TS Trip Hub, a travel planning app for New Zealand. The idea is simple: you plan your trip with AI, and a real travel advisor books it for you. Let me show you around.",
  home: "This is the home page. It's built for holidays at home and visiting family, so places across New Zealand, and domestic flights, are right up front.",
  places: "Scroll down, and you'll find places to go. Every photo credits its photographer, just as its licence asks.",
  routes: "And here are popular domestic routes. One click shows you sample flights.",
  search: "Now, let's search for somewhere. I'll type Queenstown.",
  suggest: "Suggestions pop up as you type, straight from OpenStreetMap.",
  dates: "Next, I'll pick my travel dates. Not sure yet? Just tick the box, and you'll get ideas instead.",
  place: "Here's the place page. You get a quick summary from Wikipedia, the nearest airport, and a quote request with Queenstown already filled in.",
  nearby: "Further down, there are things to see nearby. They load in while you're already reading.",
  flights: "Let's look at flights, Auckland to Queenstown. Notice these are clearly marked as sample fares. We never show a made-up price as if it were real. An advisor always confirms the actual fare.",
  flightRequest: "If one looks good, request it, and the quote form opens already filled in.",
  overseas: "Planning something further away? The overseas page has popular destinations from New Zealand, with notes our advisors have checked.",
  planner: "Now for my favourite part: the AI trip planner. These starter questions come from a question bank that our advisors look after.",
  plannerAnswer: "Here's the answer for a Queenstown long weekend. It comes straight from that bank. An advisor has reviewed it, and you'll notice it never promises a price.",
  visa: "Let's try something trickier: a visa question. The planner won't guess at visa rules. Instead, it points you to the official government advice, which is exactly what you'd want.",
  assistant: "There's also a trip assistant on every page.",
  assistantAnswer: "It answers common questions in seconds. And when it doesn't know, it puts you in touch with a real person.",
  quote: "Ready to book? Asking for a quote takes about a minute, and the form checks itself as you go.",
  passport: "Traveller names have to match the passport, so we check that before anything's booked.",
  sent: "And that's it, sent! You get a reference number straight away, and the request goes directly to our advisors.",
  login: "Now, let's sign in as a client.",
  trips: "All your trips live here, each with its status, and what happens next.",
  trip: "Let's open one. Oh no, the airline has cancelled a flight! The good news is, you see it straight away, and your advisor is already sorting out a new one.",
  tripMore: "Everything else is here too: your itinerary, reminders, documents, and messages with your advisor.",
  advisorLogin: "Finally, let's switch sides, and see what the advisor sees.",
  workbench: "The advisor's workbench shows what needs doing today, all at a glance.",
  enquiries: "And look, there's the quote request we sent a moment ago, ready to be turned into a quote.",
  approvals: "This is the heart of TS Trip Hub. The AI drafts the messages, but nothing reaches a client until an advisor has checked it, and approved it.",
  bank: "Advisors also write and review the planner's answers, right here in the question bank.",
  end: "So that's TS Trip Hub. AI drafts, a person approves. Thanks for watching!",
};

/** A WAV file's samples (16-bit PCM) and sample rate. */
function readWav(file) {
  const b = readFileSync(file);
  if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WAVE") throw new Error(`${file} is not a WAV file`);
  let rate = 0, bits = 0, channels = 0;
  for (let at = 12; at + 8 <= b.length;) {
    const id = b.toString("ascii", at, at + 4), size = b.readUInt32LE(at + 4), body = at + 8;
    if (id === "fmt ") { channels = b.readUInt16LE(body + 2); rate = b.readUInt32LE(body + 4); bits = b.readUInt16LE(body + 14); }
    if (id === "data") {
      if (bits !== 16 || channels !== 1) throw new Error(`${file}: expected 16-bit mono, got ${bits}-bit ${channels}-channel`);
      const samples = new Int16Array(size / 2);
      for (let i = 0; i < samples.length; i++) samples[i] = b.readInt16LE(body + i * 2);
      return { rate, samples };
    }
    at = body + size + (size % 2);
  }
  throw new Error(`${file} has no audio`);
}

function writeWav(file, rate, samples) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write("RIFF", 0, "ascii"); b.writeUInt32LE(36 + samples.length * 2, 4); b.write("WAVE", 8, "ascii");
  b.write("fmt ", 12, "ascii"); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36, "ascii"); b.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(samples[i], 44 + i * 2);
  writeFileSync(file, b);
}

// Windows' own offline voices (robotic, but need no internet) and Edge's natural voices (online).
const OFFLINE = ["Hazel", "George", "Susan", "Zira", "David"];

/**
 * Speaks every narration line (reusing clips whose words and voice haven't changed) and returns
 * each clip's file and length. The default is Microsoft Sonia, a natural British English voice
 * from Edge. Edge plays those voices outside the page, so they're recorded from the PC's own
 * output (loopback.ps1): the lines are heard on the speakers while it runs, and other sounds
 * playing then would be recorded too.
 */
export async function speakAll(dir, voice = "Sonia") {
  mkdirSync(dir, { recursive: true });
  const clips = {}, todo = [];
  for (const [key, text] of Object.entries(NARRATION)) {
    const out = resolve(dir, `${key}-${createHash("sha1").update(`${voice}|${text}`).digest("hex").slice(0, 8)}.wav`);
    clips[key] = { file: out, text };
    if (!existsSync(out)) todo.push({ key, text, out });
  }
  if (todo.length && OFFLINE.includes(voice)) {
    const list = resolve(dir, "lines.json");
    writeFileSync(list, JSON.stringify(todo));
    execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", resolve("scripts/dev/tts.ps1"), "-Lines", list, "-Voice", voice], { stdio: "inherit" });
  } else if (todo.length) {
    await speakNatural(dir, voice, todo);
  }
  for (const clip of Object.values(clips)) {
    const { rate, samples } = readWav(clip.file);
    clip.seconds = samples.length / rate;
  }
  return clips;
}

async function speakNatural(dir, voice, todo) {
  console.log(`Recording ${todo.length} lines with Edge's ${voice} voice (you'll hear them on the speakers)…`);
  const work = mkdtempSync(join(tmpdir(), "demo-voice-"));
  const take = join(work, "take.wav"), stop = join(work, "stop");
  const recorder = spawn("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", resolve("scripts/dev/loopback.ps1"), "-Out", take, "-Stop", stop]);
  let said = "";
  recorder.stderr.on("data", (d) => process.stderr.write(d));
  const exited = new Promise((r) => recorder.on("exit", r));
  const started = await new Promise((ok, fail) => {
    recorder.stdout.on("data", (d) => { said += d; const m = /STARTED (\d+)/.exec(said); if (m) ok(Number(m[1])); });
    exited.then(() => fail(new Error(`Loopback recorder stopped: ${said}`)));
  });
  // Edge only offers its natural voices outside Playwright's usual settings, with a profile of its own.
  const profile = join(work, "profile");
  const context = await chromium.launchPersistentContext(profile, {
    channel: "msedge", headless: false, ignoreDefaultArgs: true,
    args: [`--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--remote-debugging-pipe", "--headless=new", "about:blank"],
  });
  let times;
  try {
    const page = context.pages()[0] ?? await context.newPage();
    page.on("console", (m) => console.log(`  ${m.text()}`));
    await page.goto("https://example.com");
    times = await page.evaluate(async ({ voice, lines }) => {
      const v = await new Promise((ok, fail) => {
        const t0 = Date.now();
        const look = setInterval(() => {
          const found = speechSynthesis.getVoices().find((x) => x.name.includes(voice) && !x.localService);
          if (found) { clearInterval(look); ok(found); }
          if (Date.now() - t0 > 20000) { clearInterval(look); fail(new Error(`Edge has no natural voice named ${voice}`)); }
        }, 250);
      });
      const out = [];
      const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
      for (const [i, text] of lines.entries()) {
        for (let attempt = 1; ; attempt++) { // the online voice sometimes fails a line: wait and try again
          const u = new SpeechSynthesisUtterance(text);
          u.voice = v;
          const start = Date.now();
          const error = await new Promise((ok) => { u.onend = () => ok(""); u.onerror = (e) => ok(e.error); speechSynthesis.speak(u); });
          if (!error) { out.push([start, Date.now()]); break; }
          console.log(`line ${i + 1}: ${error}, attempt ${attempt}`);
          speechSynthesis.cancel();
          if (attempt === 4) throw new Error(`Line ${i + 1} failed: ${error}`);
          await pause(2000 * attempt);
        }
        await pause(700);
      }
      return out;
    }, { voice, lines: todo.map((t) => t.text) });
  } finally {
    await context.close();
    writeFileSync(stop, "");
    await exited;
  }
  // Cut each line out of the take, then trim the silence around it.
  const { rate, samples } = readWav(take);
  todo.forEach(({ out }, i) => {
    const from = Math.max(0, Math.round(((times[i][0] - started) / 1000) * rate));
    const to = Math.min(samples.length, Math.round(((times[i][1] - started) / 1000 + 0.6) * rate));
    const part = samples.subarray(from, to);
    let a = part.findIndex((x) => Math.abs(x) > 250), z = part.length - 1;
    while (z > 0 && Math.abs(part[z]) <= 250) z--;
    if (a < 0) throw new Error(`No sound recorded for "${todo[i].text.slice(0, 40)}…": is the PC muted, or another output in use?`);
    a = Math.max(0, a - Math.round(0.05 * rate)); z = Math.min(part.length, z + Math.round(0.15 * rate));
    writeWav(out, rate, tightenPauses(part.slice(a, z), rate));
  });
  rmSync(work, { recursive: true, force: true });
}

/** Shortens pauses between sentences to about half a second: the online voice leaves nearly one. */
export function tightenPauses(samples, rate, longest = 0.5) {
  const quiet = 200, keep = Math.round(longest * rate), out = [];
  let run = 0;
  for (const x of samples) {
    run = Math.abs(x) < quiet ? run + 1 : 0;
    if (run <= keep) out.push(x);
  }
  return Int16Array.from(out);
}

/** One track the length of the video, with each clip at the second it was cued. */
export function mixTrack(clips, cues, seconds, file) {
  const rate = readWav(clips[cues[0].key].file).rate;
  const track = new Int16Array(Math.ceil(seconds * rate));
  for (const { key, at } of cues) {
    const { samples } = readWav(clips[key].file);
    track.set(samples.subarray(0, Math.max(0, track.length - Math.round(at * rate))), Math.round(at * rate));
  }
  writeWav(file, rate, track);
}

/** Subtitles of the narration, for viewers watching with the sound off. */
export function writeSrt(clips, cues, file) {
  const t = (s) => new Date(Math.max(0, s) * 1000).toISOString().slice(11, 23).replace(".", ",");
  writeFileSync(file, cues.map(({ key, at }, i) => `${i + 1}\n${t(at)} --> ${t(at + clips[key].seconds)}\n${clips[key].text}\n`).join("\n"));
}

/**
 * The finished soundtrack, as Opus in WebM: the voice, over background music made here (so
 * there's no licence to worry about), which dips while the voice speaks. Built in the browser:
 * mixed offline, then played through once in real time to its encoder.
 */
export async function soundtrack(voiceWav, spans, seconds, outFile) {
  const browser = await chromium.launch({ channel: "msedge", args: ["--autoplay-policy=no-user-gesture-required"] });
  const page = await browser.newPage();
  await page.goto("about:blank");
  const data = await page.evaluate(async ({ b64, spans, seconds }) => {
    const rate = 48000, length = Math.ceil(seconds * rate);
    const voice = await new OfflineAudioContext(1, rate, rate).decodeAudioData(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer);

    // ---- Music: a warm, light loop in C major, 96 bpm: pads, bass, a plucked arpeggio, soft drums.
    // Eight bars are rendered and the last four (by then with every echo and tail in place) repeat
    // for the length of the video: rendering every note of a 4-minute track took far too long.
    const loopBars = 8;
    const m = new OfflineAudioContext(2, Math.ceil(loopBars * (60 / 96) * 4 * rate), rate);
    const out = m.createGain();
    out.connect(m.destination);
    const beat = 60 / 96, bar = beat * 4;
    const hz = (n) => 440 * 2 ** ((n - 69) / 12);
    const chords = [[48, 60, 64, 67, 71, 74], [45, 60, 64, 69, 72, 76], [41, 60, 65, 69, 72, 76], [43, 59, 62, 67, 71, 74]]; // Cmaj9, Am9, Fmaj9, G6
    const noise = m.createBuffer(1, rate, rate);
    noise.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1; });
    const echo = m.createDelay(1);
    echo.delayTime.value = beat * 0.75;
    const feedback = m.createGain();
    feedback.gain.value = 0.3;
    const echoTone = m.createBiquadFilter();
    echoTone.frequency.value = 2500;
    echo.connect(echoTone).connect(feedback).connect(echo);
    echoTone.connect(out);
    const env = (g, t, peak, attack, hold, release) => {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + attack);
      g.gain.setValueAtTime(peak, t + attack + hold);
      g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
    };
    const voiceAt = (type, f, t, peak, a, h, r, pan = 0, to = out, cutoff = 20000, detune = 0) => {
      const o = m.createOscillator(), g = m.createGain(), p = m.createStereoPanner(), lp = m.createBiquadFilter();
      o.type = type; o.frequency.value = f; o.detune.value = detune; lp.frequency.value = cutoff; p.pan.value = pan;
      o.connect(lp).connect(g).connect(p).connect(to);
      env(g, t, peak, a, h, r);
      o.start(t); o.stop(t + a + h + r + 0.05);
      return p;
    };
    const bars = loopBars;
    for (let b = 0; b < bars; b++) {
      const t = b * bar, [root, ...notes] = chords[b % 4];
      const full = b >= 0; // every bar has the lot; the mix fades the music in and out
      notes.forEach((n, i) => {
        voiceAt("sawtooth", hz(n), t, 0.012, 0.8, bar - 1.2, 1.4, i % 2 ? 0.35 : -0.35, out, 1400, -7);
        voiceAt("sawtooth", hz(n), t, 0.012, 0.8, bar - 1.2, 1.4, i % 2 ? -0.35 : 0.35, out, 1400, 7);
      });
      for (const at of [0, 1.5, 2, 3.5]) voiceAt("triangle", hz(root - 12), t + at * beat, 0.16, 0.01, beat * 0.5, 0.25, 0, out, 600);
      if (!full) continue;
      const arp = [notes[0] + 12, notes[1] + 12, notes[2] + 12, notes[3] + 12, notes[2] + 12, notes[1] + 12, notes[3], notes[2]];
      arp.forEach((n, i) => {
        const p = voiceAt("triangle", hz(n), t + (i * beat) / 2, 0.05, 0.005, 0.02, 0.35, Math.sin(i) * 0.4, out, 3500);
        p.connect(echo);
      });
      for (let i = 0; i < 4; i += 2) { // soft kick on 1 and 3
        const o = m.createOscillator(), g = m.createGain(), at = t + i * beat;
        o.frequency.setValueAtTime(110, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.14);
        o.connect(g).connect(out); env(g, at, 0.32, 0.004, 0.02, 0.28); o.start(at); o.stop(at + 0.4);
      }
      for (let i = 0; i < 8; i++) { // shaker on every eighth, accented off-beats
        const s = m.createBufferSource(), hp = m.createBiquadFilter(), g = m.createGain(), at = t + (i * beat) / 2;
        s.buffer = noise; hp.type = "highpass"; hp.frequency.value = 7500;
        s.connect(hp).connect(g).connect(out); env(g, at, i % 2 ? 0.05 : 0.025, 0.002, 0.01, 0.06); s.start(at, Math.random() * 0.5); s.stop(at + 0.1);
      }
      if (b % 4 === 3) { // a light snare-ish clap on beat 4 every fourth bar
        const s = m.createBufferSource(), bp = m.createBiquadFilter(), g = m.createGain(), at = t + 3 * beat;
        s.buffer = noise; bp.type = "bandpass"; bp.frequency.value = 1800; bp.Q.value = 0.8;
        s.connect(bp).connect(g).connect(out); env(g, at, 0.12, 0.002, 0.02, 0.18); s.start(at); s.stop(at + 0.3);
      }
    }
    const rendered = await m.startRendering();
    const loopStart = Math.round(4 * bar * rate), loopLength = rendered.length - loopStart;
    const music = new AudioBuffer({ numberOfChannels: 2, length, sampleRate: rate });
    for (let c = 0; c < 2; c++) {
      const loop = rendered.getChannelData(c).subarray(loopStart), to = music.getChannelData(c);
      for (let at = 0; at < length; at += loopLength) to.set(loop.subarray(0, Math.min(loopLength, length - at)), at);
    }

    // ---- Mix: music at a set loudness, dipping under the voice; a gentle limiter on top.
    let sum = 0;
    for (let c = 0; c < 2; c++) for (const x of music.getChannelData(c)) sum += x * x;
    const musicRms = Math.sqrt(sum / (2 * music.length));
    let vs = 0, vn = 0, peak = 0;
    for (const x of voice.getChannelData(0)) { if (Math.abs(x) > 0.01) { vs += x * x; vn++; } peak = Math.max(peak, Math.abs(x)); }
    const voiceGain = Math.min(0.12 / Math.sqrt(vs / Math.max(1, vn)), 0.85 / peak); // speech at about -18 dB RMS
    const mix = new OfflineAudioContext(2, length, rate);
    const limiter = mix.createDynamicsCompressor();
    limiter.threshold.value = -6; limiter.ratio.value = 8; limiter.attack.value = 0.003; limiter.release.value = 0.15;
    limiter.connect(mix.destination);
    const v = mix.createBufferSource(), vg = mix.createGain();
    v.buffer = voice; vg.gain.value = voiceGain;
    v.connect(vg).connect(limiter);
    const bg = mix.createBufferSource(), duck = mix.createGain();
    bg.buffer = music;
    const open = 0.05 / musicRms, under = 0.016 / musicRms; // music alone at about -26 dB, under the voice about -36 dB
    duck.gain.setValueAtTime(0, 0);
    duck.gain.linearRampToValueAtTime(open, 2.5);
    for (const [a, z] of spans) {
      duck.gain.setTargetAtTime(under, Math.max(0, a - 0.35), 0.12);
      duck.gain.setTargetAtTime(open, z + 0.25, 0.5);
    }
    duck.gain.setValueAtTime(open, Math.max(0, seconds - 4.5));
    duck.gain.linearRampToValueAtTime(0, seconds - 0.2);
    bg.connect(duck).connect(limiter);
    v.start(0); bg.start(0);
    const mixed = await mix.startRendering();

    // ---- Encode: play the mix once through the browser's Opus encoder.
    const ctx = new AudioContext({ sampleRate: rate });
    const dest = ctx.createMediaStreamDestination();
    dest.channelCount = 2;
    const src = ctx.createBufferSource();
    src.buffer = mixed;
    src.connect(dest);
    const recorder = new MediaRecorder(dest.stream, { mimeType: "audio/webm;codecs=opus", audioBitsPerSecond: 160000 });
    const chunks = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    const done = new Promise((r) => { recorder.onstop = r; });
    recorder.start(1000);
    src.start();
    await new Promise((r) => { src.onended = r; });
    recorder.stop();
    await done;
    const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }, { b64: readFileSync(voiceWav).toString("base64"), spans, seconds });
  await browser.close();
  writeFileSync(outFile, Buffer.from(data, "base64"));
}

/** Playwright's ffmpeg: it can copy streams into WebM, which is all this needs. */
function ffmpeg() {
  const root = join(process.env.LOCALAPPDATA ?? join(homedir(), "AppData/Local"), "ms-playwright");
  const dir = readdirSync(root).filter((d) => d.startsWith("ffmpeg")).sort().pop();
  const exe = dir && readdirSync(join(root, dir)).find((f) => f.startsWith("ffmpeg"));
  if (!exe) throw new Error("Playwright's ffmpeg is missing: run `npx playwright install ffmpeg`");
  return join(root, dir, exe);
}

/** The video with the voice track added; the picture is copied as it is. */
export function joinVoice(videoFile, voiceFile, outFile) {
  execFileSync(ffmpeg(), ["-y", "-loglevel", "error", "-i", videoFile, "-i", voiceFile, "-map", "0:v", "-map", "1:a", "-c", "copy", outFile], { stdio: "inherit" });
}
