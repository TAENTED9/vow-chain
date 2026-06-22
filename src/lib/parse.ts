// Prompt-free commitment + check-in detection. Pure regex/keyword parsing — no
// LLM, no API key, nothing to rate-limit. Runs anywhere (client or server).
//
// Two intents:
//   - commitment: the user states a promise ("I'll finish the assignment Friday")
//   - checkin:    the user reports back ("I did it" -> kept / "I missed it" -> broken)

export type ParseResult =
  | { kind: "commitment"; text: string }
  | { kind: "checkin"; status: "kept" | "broken" }
  | { kind: "none" };

// Intent-bearing openers that signal a new promise.
const COMMITMENT_RE =
  /\bi(?:['’]?ll|\s+will|\s+am\s+going\s+to|['’]?m\s+going\s+to|\s+am\s+gonna|['’]?m\s+gonna|\s+promise\s+to|\s+commit\s+to|\s+pledge\s+to|\s+plan\s+to|\s+intend\s+to|\s+vow\s+to)\b/i;

// Checked FIRST and order-sensitive: "I didn't" must beat "I did".
const BROKEN_RE =
  /\b(i\s+missed(?:\s+it)?|missed\s+it|i\s+did\s*n['’]?t|i\s+did\s+not|did\s*n['’]?t\s+do\s+it|i\s+failed|failed\s+it|i\s+broke\s+it|broke\s+it|i\s+could\s*n['’]?t|could\s+not|skipped\s+it|i\s+forgot|no,?\s+i\s+did\s*n['’]?t)\b/i;

const KEPT_RE =
  /\b(i\s+did\s+it|i\s+did|did\s+it|i\s+kept\s+it|kept\s+it|i\s+finished|finished\s+it|i\s+completed|completed\s+it|i\s+made\s+it|got\s+it\s+done|nailed\s+it|all\s+done|✅|done\b)\b/i;

/**
 * Classify a single user message. Check-in detection wins over commitment so a
 * reply like "I did it!" is never mistaken for a fresh promise.
 */
export function parseMessage(message: string): ParseResult {
  const text = message.trim();
  if (!text) return { kind: "none" };

  if (BROKEN_RE.test(text)) return { kind: "checkin", status: "broken" };
  if (KEPT_RE.test(text)) return { kind: "checkin", status: "kept" };
  if (COMMITMENT_RE.test(text)) return { kind: "commitment", text };

  return { kind: "none" };
}
