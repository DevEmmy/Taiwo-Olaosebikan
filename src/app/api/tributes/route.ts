import { NextResponse, type NextRequest } from "next/server";
import { getApprovedTributes } from "@/lib/data";
import { recordEvent } from "@/lib/analytics-server";
import { clientIp, submitTribute } from "@/lib/submit-tribute";

export const runtime = "nodejs";

/** Load more approved tributes (public). */
export async function GET(request: NextRequest) {
  const page = Math.max(1, Math.min(500, Number(request.nextUrl.searchParams.get("page")) || 1));
  const result = await getApprovedTributes(page);
  return NextResponse.json(result, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}

/** Submit a tribute (public, no account). Stored as pending for review. */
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
      { ok: false, message: "We couldn't read your submission. Please try again." },
      { status: 400 },
    );
  }
  const result = await submitTribute(form, clientIp(request.headers));
  if (result.ok && !form.get("website")) {
    await recordEvent(request.headers, { event: "tribute_submitted", path: "/write-a-tribute", detail: String(form.get("relationship") ?? "") });
  }
  return NextResponse.json(result, { status: result.ok ? 201 : result.status });
}
