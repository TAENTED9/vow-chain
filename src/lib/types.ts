// Core data model for Vowchain.
//
// Two immutable record kinds get written to 0G Storage. A check-in NEVER edits
// a commitment in place — it is a new entry that references the original by id.
// 0G is content-addressed: each upload returns a rootHash that is the merkle
// hash of the bytes, so the rootHash itself is the tamper-proof verification.

export type CommitmentStatus = "pending" | "kept" | "broken";

/** The original promise, written once with status "pending". */
export interface CommitmentRecord {
  type: "commitment";
  id: string;
  text: string;
  createdAt: string; // ISO
  status: "pending";
}

/** A later check-in. New immutable entry that references the commitment. */
export interface CheckInRecord {
  type: "checkin";
  id: string;
  commitmentId: string; // references CommitmentRecord.id
  status: "kept" | "broken";
  note?: string;
  createdAt: string; // ISO
}

export type VowRecord = CommitmentRecord | CheckInRecord;

/** Result of writing a record to 0G Storage. */
export interface StoredRef {
  rootHash: string;
  txHash: string;
}

/**
 * What the browser keeps in localStorage: an append-only list of pointers into
 * 0G Storage. The actual records (and their verification) live on-chain — this
 * only remembers WHERE to look, since 0G has no "list all my records" query.
 */
export interface StoredPointer extends StoredRef {
  type: VowRecord["type"];
}

/** A commitment plus its resolving check-in (if any), assembled at read time. */
export interface CommitmentView {
  commitment: CommitmentRecord;
  ref: StoredRef; // 0G ref of the commitment record
  checkIn?: CheckInRecord;
  checkInRef?: StoredRef; // 0G ref of the check-in record
  status: CommitmentStatus; // derived: checkIn?.status ?? "pending"
}
