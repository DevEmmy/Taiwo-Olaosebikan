import { ImageResponse } from "next/og";
import { cormorantItalic } from "./og-fonts";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon (iPhone "Add to Home Screen"): the OT monogram. */
export default function AppleIcon() {
  const font = Uint8Array.from(atob(cormorantItalic), (c) => c.charCodeAt(0)).buffer;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: "#F7F3EC" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 150,
            height: 150,
            borderRadius: 75,
            border: "2px solid #A58B68",
            fontSize: 76,
            color: "#51463B",
            fontFamily: "CormorantItalic",
          }}
        >
          OT
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "CormorantItalic", data: font, style: "normal", weight: 400 }] },
  );
}
