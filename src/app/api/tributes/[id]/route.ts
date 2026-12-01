import { NextResponse } from "next/server";
import { getApprovedTribute } from "@/lib/data";

/** A single approved tribute (public). Pending and rejected tributes return 404. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tribute = await getApprovedTribute(id);
  if (!tribute) return NextResponse.json({ message: "Not found" }, { status: 404 });
  return NextResponse.json(tribute, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}
