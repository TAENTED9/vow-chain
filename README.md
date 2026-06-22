# ⛓ Vowchain

> A chat-based accountability companion that writes every promise you make — and
> every check-in on whether you kept it — permanently to **0G Storage**, so your
> own track record can't be quietly erased.

Built for **The Zero Cup**, 0G's vibe coding tournament.

## The problem

Self-accountability apps store your commitments in a database they (and you)
control. When you break a promise, you can quietly edit or delete the record, so
the history of your broken vows simply disappears. The one person your
accountability tool can't hold accountable is you.

## The fix

In Vowchain, every commitment and every check-in is an **immutable,
content-addressed record on 0G Storage**. A check-in never edits a commitment in
place — it's a new entry that references the original, so the full history
(including the misses) is permanent. Each record is addressed by its `rootHash`
(a merkle hash of its bytes), which *is* the tamper-proof verification: change one
byte and the hash no longer matches what's on-chain.

> **On "AI companion":** the chat detects commitments and check-ins with
> **deterministic rule-based pattern matching** (`src/lib/parse.ts`) — no LLM and
> no API key. The companion's replies are templated. This was a deliberate choice
> for a reliable tournament build; nothing here implies LLM-based reasoning.

## 0G integration

| Component | Usage |
| --------- | ----- |
| **0G Storage** | Every record is written via `MemData` upload and read back via `downloadToBlob` — the source of truth for the timeline. |
| **0G Galileo testnet** (chain id `16601`) | RPC `https://evmrpc-testnet.0g.ai`, Turbo indexer `https://indexer-storage-testnet-turbo.0g.ai`. |
| **SDK** | [`@0gfoundation/0g-storage-ts-sdk`](https://www.npmjs.com/package/@0gfoundation/0g-storage-ts-sdk) `^1.2.10` + `ethers` v6, called from Node serverless routes (`/api/store`, `/api/load`). |

**Storage-only by design.** This build integrates 0G **Storage** and deliberately
does **not** use 0G Compute. The product thesis — a record you can't tamper with,
even yourself — is entirely a *storage* property, so scoping to Storage keeps the
tournament build focused and fully verifiable rather than spreading thin across
services.

## Run locally

```bash
npm install
cp .env.example .env.local      # then set PRIVATE_KEY to a FUNDED testnet key
npm run dev                     # http://localhost:3000
```

Fund a testnet wallet at the [0G faucet](https://faucet.0g.ai) — only the server
uses the key, to sign storage transactions. See [`.env.example`](.env.example)
for the full list of variables (`PRIVATE_KEY` required; RPC/indexer have
defaults). To verify the raw 0G round trip without the UI:

```bash
node --env-file=.env.local scripts/test-0g.mjs
```

## Architecture note — why the anti-tamper claim is real

0G Storage is content-addressed: it has no "list all my records" query, so
*something* must remember which `rootHash`es exist. Vowchain keeps **only that
list of hashes in the browser's `localStorage`** — never the record contents. The
records themselves, and their verification, live entirely on 0G. This split is
what makes the guarantee real rather than `localStorage` cosplaying as a database:
a tampered or fabricated local pointer resolves to nothing (or to content whose
hash doesn't match), so you can't forge or silently rewrite a vow. On reload the
timeline is rebuilt by fetching each record back **from 0G**, not from any local
copy.

## Live demo & on-chain proof

- **Live app:** *<!-- TODO: paste Vercel URL after deploy -->*
- **Example on-chain commitment tx:**
  [`0x38483c38…2e3ebdf`](https://chainscan-galileo.0g.ai/tx/0x38483c3852356b6ed90e6bdf20165eb2c652734e9faae4a53906eb5282e3ebdf)
  on [0GScan (Galileo)](https://chainscan-galileo.0g.ai) — a real Vowchain record
  written to 0G Storage.

**60-second demo:** type *"I'll finish the hackathon submission tonight"* → it's
written to 0G and appears as **Pending** with a Verified badge → type *"I did
it"* → a new **Kept** check-in is written on-chain → **reload the page** and the
whole timeline reloads from 0G Storage. Click any badge to see the transaction.

## Scope

Single-user local session (no auth), Storage-only (no Compute), no dispute logic.
Tonight's MVP — intentionally minimal.
