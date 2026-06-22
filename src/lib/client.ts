// Browser -> API fetch wrappers for 0G read/write. The SDK itself runs only on
// the server (it needs Node + the signing key); the client just calls our routes.

import type { StoredRef, VowRecord } from "./types";

export async function storeRecord(record: VowRecord): Promise<StoredRef> {
  const res = await fetch("/api/store", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(record),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Failed to write to 0G");
  return data.ref as StoredRef;
}

export async function loadRecord(rootHash: string): Promise<VowRecord> {
  const res = await fetch(`/api/load?rootHash=${encodeURIComponent(rootHash)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Failed to read from 0G");
  return data.record as VowRecord;
}
