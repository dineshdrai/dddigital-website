import { ImageResponse } from "next/og";
import { logoDataUrl } from "@/lib/logo-image";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: 64,
        height: 64,
        background: "#fafbf8",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 12,
      }}
    >
      <div
        style={{
          width: 60,
          height: 32,
          display: "flex",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Metadata rendering uses a data URL rather than the browser image optimiser. */}
        <img
          alt=""
          src={logoDataUrl()}
          width={177.4}
          height={88.7}
          style={{ position: "absolute", left: -24, top: -26 }}
        />
      </div>
    </div>,
    size,
  );
}
