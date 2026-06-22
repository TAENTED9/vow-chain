// Isolated 0G Storage write-then-read smoke test (no UI, no Next.js).
// Run: node --env-file=.env.local scripts/test-0g.mjs
//
// Proves the full round trip against 0G Galileo testnet:
//   1. serialize a JSON record
//   2. upload it as in-memory data (MemData) -> get a rootHash
//   3. download it back by rootHash (downloadToBlob) -> parse + compare
//
// If this passes, the hard part is de-risked and we can build the app on top.

import { Indexer, MemData } from "@0gfoundation/0g-storage-ts-sdk";
import { ethers } from "ethers";

const RPC_URL = process.env.ZG_RPC_URL ?? "https://evmrpc-testnet.0g.ai";
const INDEXER_URL =
  process.env.ZG_INDEXER_URL ?? "https://indexer-storage-testnet-turbo.0g.ai";
const PRIVATE_KEY = process.env.PRIVATE_KEY;

function die(msg) {
  console.error("\n❌ " + msg);
  process.exit(1);
}

if (!PRIVATE_KEY) die("PRIVATE_KEY missing. Did you run with --env-file=.env.local?");

const provider = new ethers.JsonRpcProvider(RPC_URL);
const signer = new ethers.Wallet(PRIVATE_KEY, provider);
const indexer = new Indexer(INDEXER_URL);

async function main() {
  console.log("Wallet:   ", await signer.getAddress());
  const bal = await provider.getBalance(signer.address);
  console.log("Balance:  ", ethers.formatEther(bal), "OG");
  if (bal === 0n) {
    die(
      `Wallet has 0 OG. Fund ${signer.address} at https://faucet.0g.ai then re-run.`,
    );
  }

  // 1 + 2: build a record and upload it as in-memory bytes.
  const record = {
    id: crypto.randomUUID(),
    text: "TEST: I will ship the Vowchain MVP tonight",
    createdAt: new Date().toISOString(),
    status: "pending",
  };
  const bytes = new TextEncoder().encode(JSON.stringify(record));
  const data = new MemData(bytes);

  console.log("\nUploading record to 0G Storage…", record.id);
  const [tx, upErr] = await indexer.upload(data, RPC_URL, signer);
  if (upErr) die("Upload failed: " + upErr);
  const rootHash = tx.rootHash;
  console.log("✅ Uploaded. rootHash:", rootHash, "| txHash:", tx.txHash);

  // 3: read it back by rootHash. Storage finality can lag a moment, so retry.
  console.log("\nReading it back by rootHash…");
  let text = null;
  for (let attempt = 1; attempt <= 8; attempt++) {
    const [blob, dlErr] = await indexer.downloadToBlob(rootHash);
    if (!dlErr && blob) {
      text = await blob.text();
      break;
    }
    console.log(`  attempt ${attempt} not ready (${dlErr}); waiting 5s…`);
    await new Promise((r) => setTimeout(r, 5000));
  }
  if (text === null) die("Download never succeeded after retries.");

  const readBack = JSON.parse(text);
  console.log("✅ Read back:", readBack);

  if (JSON.stringify(readBack) !== JSON.stringify(record)) {
    die("Round-trip mismatch! Stored and retrieved records differ.");
  }
  console.log("\n🎉 ROUND TRIP OK — write/read against 0G Storage confirmed.");
}

main().catch((e) => die(e?.stack || String(e)));
