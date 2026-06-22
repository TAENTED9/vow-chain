import { NextResponse } from "next/server";
import { uploadRecord } from "@/lib/zg";
import type { VowRecord } from "@/lib/types";

// 0G uploads submit an on-chain tx + push segments to storage nodes; on testnet
// this can take 10-30s. Give the serverless function room (Vercel max for hobby).
export const maxDuration = 60;
export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const record = (await req.json()) as VowRecord;
    if (
      !record ||
      (record.type !== "commitment" && record.type !== "checkin")
    ) {
      return NextResponse.json({ error: "Invalid record" }, { status: 400 });
    }
    const ref = await uploadRecord(record);
    return NextResponse.json({ ref });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
