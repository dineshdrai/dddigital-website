import { ImageResponse } from "next/og";
import { site } from "@/lib/site";
import { logoDataUrl } from "@/lib/logo-image";
export const alt = `${site.brand} — Practical AI powered digital marketing`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "#eef3e9",
        display: "flex",
        flexDirection: "column",
        padding: 70,
        color: "#172e37",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          width: 440,
          height: 119,
          position: "relative",
          overflow: "hidden",
          marginBottom: 35,
        }}
      >
        <img
          alt={site.brand}
          src={logoDataUrl()}
          width={498.4}
          height={249.2}
          style={{ position: "absolute", left: -29.2, top: -61.8 }}
        />
      </div>
      <div
        style={{
          fontSize: 70,
          letterSpacing: -3,
          lineHeight: 1.15,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <span>Clear plans.</span>
        <span style={{ color: "#126a5d" }}>Practical next steps.</span>
      </div>
      <div style={{ display: "flex", fontSize: 26, marginTop: 45 }}>
        AI powered marketing. Start with your free customised plan.
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 20,
          marginTop: "auto",
          color: "#53656a",
        }}
      >
        {site.name} · {site.title}
      </div>
    </div>,
    size,
  );
}
