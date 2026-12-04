"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download } from "lucide-react";

const PAGES = [
  { path: "/", label: "Homepage" },
  { path: "/write-a-tribute", label: "Write a Tribute" },
  { path: "/share-photos", label: "Share Photographs" },
  { path: "/tributes", label: "Tributes" },
  { path: "/gallery", label: "Gallery" },
];

const COLORS = { dark: "#292725", light: "#F7F3EC" };

/** QR codes for printed programmes, cards and banners. Uses the address the dashboard is open on. */
export function QrCodeCard() {
  const [origin, setOrigin] = useState("");
  const [path, setPath] = useState("/");
  const [svg, setSvg] = useState("");
  // ?ref=qr lets Analytics count visits that came from a scanned code.
  const url = origin ? `${origin}${path === "/" ? "/" : path}?ref=qr` : "";

  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => {
    if (!url) return;
    QRCode.toString(url, { type: "svg", errorCorrectionLevel: "Q", margin: 4, color: COLORS }).then(setSvg);
  }, [url]);

  const fileBase = `qr-${path === "/" ? "home" : path.slice(1)}`;
  function save(href: string, name: string) {
    const a = document.createElement("a");
    a.href = href;
    a.download = name;
    a.click();
  }
  async function downloadPng() {
    save(await QRCode.toDataURL(url, { errorCorrectionLevel: "Q", margin: 4, width: 2000, color: COLORS }), `${fileBase}.png`);
  }
  function downloadSvg() {
    const blobUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    save(blobUrl, `${fileBase}.svg`);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  }

  return (
    <section className="mt-8 rounded-xl border border-sand-deep bg-paper p-6" aria-labelledby="qr-heading">
      <h2 id="qr-heading" className="text-2xl">QR code</h2>
      <p className="mt-1 text-sm text-mist">For printed programmes, cards and banners. People scan it with their phone camera to open the page.</p>
      <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-start">
        <div
          className="mx-auto w-48 shrink-0 overflow-hidden rounded-lg border border-sand-deep sm:mx-0 [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
          role="img"
          aria-label={`QR code for ${url}`}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <div className="flex-1 space-y-4">
          <div>
            <label htmlFor="qr-page" className="label">Page it opens</label>
            <select id="qr-page" className="field" value={path} onChange={(e) => setPath(e.target.value)}>
              {PAGES.map((p) => <option key={p.path} value={p.path}>{p.label}</option>)}
            </select>
            <p className="mt-1.5 break-all text-xs text-mist">{url}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={downloadPng} disabled={!url} className="btn btn-primary min-h-10 py-1.5 text-sm">
              <Download aria-hidden className="size-4" /> PNG (for printing)
            </button>
            <button type="button" onClick={downloadSvg} disabled={!svg} className="btn btn-outline min-h-10 py-1.5 text-sm">
              <Download aria-hidden className="size-4" /> SVG (any size)
            </button>
          </div>
          <p className="text-xs text-mist">Print it at least 2.5 cm (1 inch) wide and test-scan once before printing many copies.</p>
        </div>
      </div>
    </section>
  );
}
