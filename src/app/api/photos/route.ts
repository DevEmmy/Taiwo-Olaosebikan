import { NextResponse, type NextRequest } from "next/server";
import { clientIp } from "@/lib/submission-guards";
import { recordEvent } from "@/lib/analytics-server";
import { submitPhotos } from "@/lib/submit-photos";

export const runtime = "nodejs";

/** Share photographs (public, no account). Stored as pending for the family to review. */
export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json({ ok: false, message: "Unsupported request." }, { status: 415 });
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, message: "We couldn't read your photographs. Please try again." },
      { status: 400 },
    );
  }
  const result = await submitPhotos(form, clientIp(request.headers));
  if (result.ok && !form.get("website")) {
    const count = [...form.keys()].filter((k) => /^photo-\d+$/.test(k)).length;
    await recordEvent(request.headers, { event: "photos_submitted", path: "/share-photos", detail: `${count} photo${count === 1 ? "" : "s"}` });
  }
  return NextResponse.json(result, { status: result.ok ? 201 : result.status });
}
