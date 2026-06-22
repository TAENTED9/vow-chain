import { NextResponse } from "next/server";
import { downloadRecord } from "@/lib/zg";

// Reads can also need a few retries while storage finalizes.
export const maxDuration = 60;
export const runtime = "nodejs";

export async function GET(req: Request) {
  const rootHash = new URL(req.url).searchParams.get("rootHash");
  if (!rootHash) {
    return NextResponse.json({ error: "Missing rootHash" }, { status: 400 });
  }
  try {
    const record = await downloadRecord(rootHash);
    return NextResponse.json({ rootHash, record });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
