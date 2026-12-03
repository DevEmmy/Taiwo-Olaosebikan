import { ImageResponse } from "next/og";
import { cormorantItalic, cormorantRegular } from "@/app/og-fonts";
import { relationshipLabel } from "@/lib/constants";
import { getApprovedTribute, getProfile } from "@/lib/data";
import { excerpt } from "@/lib/seo";

export const runtime = "nodejs";
export const alt = "A tribute";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function fontData(base64: string): ArrayBuffer {
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer;
}

/** WhatsApp/social preview for a single tribute: a quote from it and who wrote it. */
export default async function TributeOgImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [tribute, profile] = await Promise.all([getApprovedTribute(id), getProfile()]);
  const quote = tribute ? excerpt(tribute.message, 200) : profile.tagline;
  const by = tribute ? `${tribute.contributorName} · ${relationshipLabel(tribute.relationship)}` : "";

  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: "#F7F3EC", padding: "64px 80px" }}>
        <div style={{ fontSize: 22, letterSpacing: 6, color: "#7A6243", textTransform: "uppercase" }}>{`A tribute to ${profile.fullName}`}</div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", marginTop: 10 }}>
          <div style={{ fontSize: 120, color: "#A58B68", fontFamily: "CormorantItalic", marginRight: 24, lineHeight: 1, alignSelf: "flex-start" }}>“</div>
          <div style={{ fontSize: 46, lineHeight: 1.3, color: "#292725", fontFamily: "CormorantItalic" }}>{quote}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ width: 60, height: 1, background: "#A58B68", marginRight: 20 }} />
            <div style={{ fontSize: 30, color: "#51463B" }}>{by}</div>
          </div>
          <div style={{ fontSize: 30, color: "#7A6243", fontFamily: "CormorantItalic" }}>{profile.memorialTitle}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Cormorant", data: fontData(cormorantRegular), style: "normal", weight: 500 },
        { name: "CormorantItalic", data: fontData(cormorantItalic), style: "normal", weight: 400 },
      ],
    },
  );
}
