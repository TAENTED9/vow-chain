// Server-only 0G Storage access layer. Refactor of the proven smoke test
// (scripts/test-0g.mjs): MemData upload -> downloadToBlob round trip.
//
// IMPORTANT: imports the 0G SDK + ethers, which are Node-only. Only import this
// from server code (API routes), never from a client component.

import "server-only";
import { Indexer, MemData } from "@0gfoundation/0g-storage-ts-sdk";
import { ethers } from "ethers";
import type { StoredRef, VowRecord } from "./types";

const RPC_URL = process.env.ZG_RPC_URL ?? "https://evmrpc-testnet.0g.ai";
const INDEXER_URL =
  process.env.ZG_INDEXER_URL ??
  "https://indexer-storage-testnet-turbo.0g.ai";

// One indexer client is fine to reuse; it's a thin JSON-RPC wrapper.
const indexer = new Indexer(INDEXER_URL);

function getSigner(): ethers.Wallet {
  const pk = process.env.PRIVATE_KEY;
  if (!pk) {
    throw new Error(
      "PRIVATE_KEY is not set. Add a funded 0G testnet key to .env.local.",
    );
  }
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  return new ethers.Wallet(pk, provider);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Write an immutable record to 0G Storage. Returns the rootHash (the content's
 * merkle hash — our tamper-proof reference) and the on-chain txHash.
 */
export async function uploadRecord(record: VowRecord): Promise<StoredRef> {
  const bytes = new TextEncoder().encode(JSON.stringify(record));
  const data = new MemData(bytes);
  const [tx, err] = await indexer.upload(data, RPC_URL, getSigner());
  if (err) throw new Error("0G upload failed: " + String(err));
  // Single-file upload always returns the { rootHash, txHash } shape.
  if (!("rootHash" in tx)) {
    throw new Error("Unexpected multi-root upload result");
  }
  return { rootHash: tx.rootHash, txHash: tx.txHash };
}

/**
 * Read a record back by rootHash. Storage finality can lag right after upload,
 * so we retry a few times before giving up.
 */
export async function downloadRecord(rootHash: string): Promise<VowRecord> {
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    const [blob, err] = await indexer.downloadToBlob(rootHash);
    if (!err && blob) {
      const text = await blob.text();
      return JSON.parse(text) as VowRecord;
    }
    lastErr = err;
    await sleep(3000);
  }
  throw new Error("0G download failed: " + String(lastErr));
}
