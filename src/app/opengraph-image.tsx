import { ImageResponse } from "next/og";
import { getProfile } from "@/lib/data";
import { formatLifeDates } from "@/lib/site";
import { getRequestSiteUrl } from "@/lib/site-server";
import { cormorantItalic, cormorantRegular } from "./og-fonts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "In loving memory — A Life of Love and Legacy";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Fetches the portrait as a data URI; null (monogram fallback) on any failure. */
async function loadPortrait(src: string): Promise<string | null> {
  try {
    const url = src.startsWith("http") ? src : `${await getRequestSiteUrl()}${src.startsWith("/") ? "" : "/"}${src}`;
    const res = await fetch(url);
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(jpeg|png|webp)/.test(type)) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return `data:${type.split(";")[0]};base64,${btoa(binary)}`;
  } catch {
    return null;
  }
}

function fontData(base64: string): ArrayBuffer {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return bytes.buffer;
}

/**
 * Social preview (WhatsApp, Facebook, X…). Shows the name, title and dates,
 * with the uploaded hero portrait once there is one.
 */
export default async function OpenGraphImage() {
  const profile = await getProfile();
  const portrait = profile.heroImage ? await loadPortrait(profile.heroImage) : null;
  const regular = fontData(cormorantRegular);
  const italic = fontData(cormorantItalic);
  const dates = formatLifeDates(profile.dateOfBirth, profile.dateOfPassing);
  const initials = profile.fullName.split(/\s+/).map((w) => w[0]).join("");

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#F7F3EC", fontFamily: "Cormorant" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, padding: "0 70px" }}>
          <div style={{ fontSize: 22, letterSpacing: 6, color: "#7A6243", fontFamily: "Cormorant", textTransform: "uppercase" }}>
            In loving memory of
          </div>
          <div style={{ fontSize: 92, lineHeight: 1, color: "#292725", marginTop: 26 }}>{profile.fullName}</div>
          <div style={{ fontSize: 46, fontFamily: "CormorantItalic", color: "#7A6243", marginTop: 26 }}>{profile.memorialTitle}</div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 34 }}>
            <div style={{ width: 60, height: 1, background: "#A58B68", marginRight: 20 }} />
            <div style={{ fontSize: 30, color: "#51463B" }}>{dates}</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 430, paddingRight: 60 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 340,
              height: 460,
              borderRadius: "170px 170px 0 0",
              overflow: "hidden",
              background: "#E8DED0",
              border: "1px solid #A58B68",
            }}
          >
            {portrait ? (
               
              <img src={portrait} alt="" width={340} height={460} style={{ objectFit: "cover", width: 340, height: 460 }} />
            ) : (
              <div style={{ fontSize: 130, fontFamily: "CormorantItalic", color: "#A58B68" }}>{initials}</div>
            )}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Cormorant", data: regular, style: "normal", weight: 500 },
        { name: "CormorantItalic", data: italic, style: "normal", weight: 400 },
      ],
    },
  );
}
