"use client";

import { useEffect, useMemo, useState } from "react";
import Chat, { type ChatMsg } from "@/components/Chat";
import Timeline from "@/components/Timeline";
import { parseMessage } from "@/lib/parse";
import { loadRecord, storeRecord } from "@/lib/client";
import { addPointer, clearPointers, getPointers } from "@/lib/store";
import { assembleViews, companion, latestPending, type LoadedEntry } from "@/lib/vows";
import type { CheckInRecord, CommitmentRecord } from "@/lib/types";

const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

export default function Home() {
  const [messages, setMessages] = useState<ChatMsg[]>([
    { id: uid(), role: "ai", text: companion.greeting() },
  ]);
  const [entries, setEntries] = useState<LoadedEntry[]>([]);
  const [input, setInput] = useState("");
  const [writing, setWriting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const views = useMemo(() => assembleViews(entries), [entries]);

  // On load, read the full history back FROM 0G STORAGE (not a local DB):
  // localStorage only holds the list of rootHashes; the records come from 0G.
  useEffect(() => {
    const pointers = getPointers();
    if (pointers.length === 0) {
      setLoading(false);
      return;
    }
    (async () => {
      const results = await Promise.allSettled(
        pointers.map(async (p) => ({
          record: await loadRecord(p.rootHash),
          ref: { rootHash: p.rootHash, txHash: p.txHash },
        })),
      );
      const ok = results
        .filter((r): r is PromiseFulfilledResult<LoadedEntry> => r.status === "fulfilled")
        .map((r) => r.value);
      const failed = results.length - ok.length;
      setEntries(ok);
      if (failed > 0) setLoadError(`${failed} entr${failed === 1 ? "y" : "ies"} unavailable`);
      setLoading(false);
    })();
  }, []);

  const pushAi = (text: string) =>
    setMessages((m) => [...m, { id: uid(), role: "ai", text }]);

  async function handleSend() {
    const text = input.trim();
    if (!text || writing) return;

    setMessages((m) => [...m, { id: uid(), role: "user", text }]);
    setInput("");

    const parsed = parseMessage(text);

    if (parsed.kind === "none") {
      pushAi(companion.smalltalk());
      return;
    }

    if (parsed.kind === "commitment") {
      const record: CommitmentRecord = {
        type: "commitment",
        id: uid(),
        text: parsed.text,
        createdAt: new Date().toISOString(),
        status: "pending",
      };
      setWriting(true);
      try {
        const ref = await storeRecord(record);
        addPointer({ ...ref, type: "commitment" });
        setEntries((e) => [...e, { record, ref }]);
        pushAi(companion.commitmentLogged(record.text, ref));
      } catch (e) {
        pushAi(companion.writeFailed(e instanceof Error ? e.message : String(e)));
      } finally {
        setWriting(false);
      }
      return;
    }

    // check-in: attach to the most recent still-pending commitment.
    const pending = latestPending(views);
    if (!pending) {
      pushAi(companion.noPendingCheckIn());
      return;
    }
    const record: CheckInRecord = {
      type: "checkin",
      id: uid(),
      commitmentId: pending.commitment.id,
      status: parsed.status,
      createdAt: new Date().toISOString(),
    };
    setWriting(true);
    try {
      const ref = await storeRecord(record);
      addPointer({ ...ref, type: "checkin" });
      setEntries((e) => [...e, { record, ref }]);
      pushAi(companion.checkInLogged(parsed.status, pending.commitment.text, ref));
    } catch (e) {
      pushAi(companion.writeFailed(e instanceof Error ? e.message : String(e)));
    } finally {
      setWriting(false);
    }
  }

  function handleReset() {
    if (
      !confirm(
        "Clear this browser's local index? Your records stay permanently on 0G Storage — this only forgets the pointers in this browser.",
      )
    )
      return;
    clearPointers();
    setEntries([]);
    setMessages([{ id: uid(), role: "ai", text: companion.greeting() }]);
    setLoadError(null);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-6">
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <span className="text-cyan-400">⛓</span> Vowchain
          </h1>
          <p className="mt-1 max-w-xl text-sm text-white/50">
            An AI accountability companion. Every commitment and check-in is
            written permanently to{" "}
            <span className="text-white/70">0G Storage</span> — your track record
            can&apos;t be erased, even by you.
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-white/50">
            0G Galileo testnet · 16601
          </span>
          {entries.length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="text-xs text-white/30 underline-offset-2 hover:text-white/60 hover:underline"
            >
              clear local index
            </button>
          )}
        </div>
      </header>

      <div className="grid flex-1 grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-[70vh] min-h-[420px]">
          <Chat
            messages={messages}
            input={input}
            setInput={setInput}
            onSend={handleSend}
            writing={writing}
          />
        </div>
        <div className="h-[70vh] min-h-[420px]">
          <Timeline views={views} loading={loading} loadError={loadError} />
        </div>
      </div>

      <footer className="mt-6 text-center text-xs text-white/25">
        Data lives on 0G Storage, content-addressed by rootHash. The badge links
        to the on-chain transaction — proof it isn&apos;t sitting in a database we
        control.
      </footer>
    </main>
  );
}
