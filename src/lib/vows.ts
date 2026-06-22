// Assemble flat 0G records into commitment views, and generate the companion's
// canned replies. No LLM — deterministic, instant, free.

import type {
  CheckInRecord,
  CommitmentRecord,
  CommitmentView,
  StoredRef,
  VowRecord,
} from "./types";

/** A record fetched from 0G together with its on-chain reference. */
export interface LoadedEntry {
  record: VowRecord;
  ref: StoredRef;
}

/**
 * Group commitments with their resolving check-in (latest check-in wins).
 * Returns newest commitment first.
 */
export function assembleViews(entries: LoadedEntry[]): CommitmentView[] {
  const commitments: { rec: CommitmentRecord; ref: StoredRef }[] = [];
  const checkIns: { rec: CheckInRecord; ref: StoredRef }[] = [];

  for (const e of entries) {
    if (e.record.type === "commitment") {
      commitments.push({ rec: e.record, ref: e.ref });
    } else {
      checkIns.push({ rec: e.record, ref: e.ref });
    }
  }

  const views: CommitmentView[] = commitments.map(({ rec, ref }) => {
    const related = checkIns
      .filter((c) => c.rec.commitmentId === rec.id)
      .sort((a, b) => a.rec.createdAt.localeCompare(b.rec.createdAt));
    const latest = related.at(-1);
    return {
      commitment: rec,
      ref,
      checkIn: latest?.rec,
      checkInRef: latest?.ref,
      status: latest?.rec.status ?? "pending",
    };
  });

  return views.sort((a, b) =>
    b.commitment.createdAt.localeCompare(a.commitment.createdAt),
  );
}

/** Most recent commitment still awaiting a check-in, or undefined. */
export function latestPending(
  views: CommitmentView[],
): CommitmentView | undefined {
  // views are newest-first already
  return views.find((v) => v.status === "pending");
}

const short = (hash: string) => `${hash.slice(0, 10)}…${hash.slice(-6)}`;

export const companion = {
  greeting(): string {
    return "I'm your accountability companion. Tell me what you'll do — say something like \"I'll finish my report by Friday\" — and I'll write it permanently to 0G Storage. When you're done, just tell me \"I did it\" or \"I missed it\".";
  },
  commitmentLogged(text: string, ref: StoredRef): string {
    return `Locked in: "${text.trim()}". I've written this to 0G Storage — it's now permanent and can't be quietly deleted, even by you. (rootHash ${short(ref.rootHash)}). Come back and tell me how it went.`;
  },
  checkInLogged(status: "kept" | "broken", text: string, ref: StoredRef): string {
    if (status === "kept") {
      return `Logged as KEPT: "${text.trim()}". Recorded to 0G as a new immutable entry (rootHash ${short(ref.rootHash)}). Your track record just got stronger. 💪`;
    }
    return `Logged as BROKEN: "${text.trim()}". I've recorded this honestly to 0G (rootHash ${short(ref.rootHash)}) — the miss stays on the record. What will you do differently next time?`;
  },
  noPendingCheckIn(): string {
    return "I don't see an open commitment to check in on. Make a new one and I'll track it.";
  },
  smalltalk(): string {
    return "I'm here to hold you accountable. State a commitment and I'll record it to 0G, or check in on an existing one.";
  },
  writeFailed(message: string): string {
    return `I couldn't write that to 0G Storage just now (${message}). Nothing was recorded — try again in a moment.`;
  },
};
