import { ImageResponse } from "next/og";

// Share image for links posted to social media and messaging apps.
export const alt = "TS Trip Hub by ST Group of Companies: plan with AI, book with a real advisor";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "linear-gradient(135deg, #94102e 0%, #d4173a 55%, #e9a38f 100%)", color: "white" }}>
        <div style={{ fontSize: 34, fontWeight: 700, color: "#fcd34d", letterSpacing: 2 }}>ST TRAVELS NZ</div>
        <div style={{ fontSize: 96, fontWeight: 800, marginTop: 12 }}>TS Trip Hub</div>
        <div style={{ fontSize: 40, marginTop: 20, maxWidth: 900 }}>Plan with AI. Book with a real advisor. Quotes in NZD within one working day.</div>
      </div>
    ),
    size,
  );
}
