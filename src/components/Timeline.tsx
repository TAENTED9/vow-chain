import type { CommitmentStatus, CommitmentView, StoredRef } from "@/lib/types";

const TX_EXPLORER = "https://chainscan-galileo.0g.ai/tx/";

const STATUS_STYLES: Record<
  CommitmentStatus,
  { label: string; cls: string; dot: string }
> = {
  pending: {
    label: "Pending",
    cls: "text-amber-300 bg-amber-500/10 border-amber-500/30",
    dot: "bg-amber-400",
  },
  kept: {
    label: "Kept",
    cls: "text-emerald-300 bg-emerald-500/10 border-emerald-500/30",
    dot: "bg-emerald-400",
  },
  broken: {
    label: "Broken",
    cls: "text-rose-300 bg-rose-500/10 border-rose-500/30",
    dot: "bg-rose-400",
  },
};

function fmt(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const shortHash = (h: string) => `${h.slice(0, 10)}…${h.slice(-6)}`;

/** The "Verified on 0G" badge — proof the entry lives on-chain, not in my DB. */
function VerifiedBadge({ ref, label }: { ref: StoredRef; label: string }) {
  return (
    <a
      href={`${TX_EXPLORER}${ref.txHash}`}
      target="_blank"
      rel="noopener noreferrer"
      title={`rootHash (content merkle hash): ${ref.rootHash}\ntx: ${ref.txHash}\nClick to view the on-chain transaction`}
      className="group inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 font-mono text-[11px] text-cyan-300 transition hover:bg-cyan-500/20"
    >
      <span className="text-cyan-400">✓</span>
      <span className="font-sans font-medium">{label} on 0G</span>
      <span className="text-cyan-400/70">{shortHash(ref.rootHash)}</span>
      <span className="text-cyan-400/40 transition group-hover:text-cyan-300">
        ↗
      </span>
    </a>
  );
}

export default function Timeline({
  views,
  loading,
  loadError,
}: {
  views: CommitmentView[];
  loading: boolean;
  loadError: string | null;
}) {
  return (
    <section className="flex h-full flex-col">
      <header className="mb-3 flex items-baseline justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-white/60">
          Track record
        </h2>
        <span className="text-xs text-white/30">read from 0G Storage</span>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto pr-1">
        {loading && (
          <p className="animate-pulse text-sm text-white/40">
            Reading your history back from 0G Storage…
          </p>
        )}

        {loadError && !loading && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
            Couldn&apos;t load some entries from 0G: {loadError}
          </p>
        )}

        {!loading && views.length === 0 && !loadError && (
          <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-white/40">
            No commitments yet. Make one in the chat and it&apos;ll appear here —
            permanently written to 0G Storage.
          </div>
        )}

        {views.map((v) => {
          const s = STATUS_STYLES[v.status];
          return (
            <article
              key={v.commitment.id}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
            >
              <div className="mb-2 flex items-center justify-between gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${s.cls}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
                  {s.label}
                </span>
                <time className="text-xs text-white/35">
                  {fmt(v.commitment.createdAt)}
                </time>
              </div>

              <p className="text-[15px] leading-snug text-white/90">
                {v.commitment.text}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <VerifiedBadge ref={v.ref} label="Vow verified" />
                {v.checkInRef && (
                  <VerifiedBadge ref={v.checkInRef} label="Check-in verified" />
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
