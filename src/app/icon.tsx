import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

// Browser tab icon: the plane mark from the header.
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 16, background: "linear-gradient(135deg, #fb923c, #f43f5e, #7c3aed)", color: "white", fontSize: 40 }}>
        ✈
      </div>
    ),
    size,
  );
}
