// Client-side index of 0G pointers, persisted in localStorage.
//
// 0G Storage has no "list my records" query, so the browser remembers the
// append-only list of rootHashes it has written. The records themselves — and
// their tamper-proof verification — live on 0G. This index only says WHERE to
// look; it can't forge a record, since a tampered entry won't match its hash.

import type { StoredPointer } from "./types";

const KEY = "vowchain.pointers.v1";

export function getPointers(): StoredPointer[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as StoredPointer[]) : [];
  } catch {
    return [];
  }
}

export function addPointer(p: StoredPointer): StoredPointer[] {
  const next = [...getPointers(), p];
  window.localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function clearPointers(): void {
  window.localStorage.removeItem(KEY);
}
