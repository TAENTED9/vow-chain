import { useEffect, useRef } from "react";

export interface ChatMsg {
  id: string;
  role: "user" | "ai";
  text: string;
}

export default function Chat({
  messages,
  input,
  setInput,
  onSend,
  writing,
}: {
  messages: ChatMsg[];
  input: string;
  setInput: (v: string) => void;
  onSend: () => void;
  writing: boolean;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, writing]);

  return (
    <section className="flex h-full flex-col rounded-xl border border-white/10 bg-white/[0.02]">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
          >
            <div
              className={
                m.role === "user"
                  ? "max-w-[85%] rounded-2xl rounded-br-sm bg-cyan-600/90 px-4 py-2.5 text-[15px] text-white"
                  : "max-w-[85%] rounded-2xl rounded-bl-sm bg-white/[0.06] px-4 py-2.5 text-[15px] text-white/90"
              }
            >
              {m.text}
            </div>
          </div>
        ))}

        {writing && (
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-white/[0.06] px-4 py-2.5 text-[15px] text-white/60">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />
                Writing to 0G Storage… (can take ~10–30s on testnet)
              </span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSend();
        }}
        className="flex items-center gap-2 border-t border-white/10 p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={writing}
          placeholder={
            writing ? "Recording to 0G…" : "Tell me what you'll do…"
          }
          className="flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-[15px] text-white placeholder:text-white/30 outline-none focus:border-cyan-500/50 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={writing || !input.trim()}
          className="rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </section>
  );
}
