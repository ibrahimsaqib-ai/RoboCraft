// Text helpers for model output. Pure functions, shared by the NVIDIA client
// and its tests.

const THINK_OPEN = "<think>";
const THINK_CLOSE = "</think>";

/**
 * Removes <think>...</think> reasoning from a streamed reply. Tags can be
 * split across chunks, so text that might be the start of a tag is held back
 * until the next chunk decides it.
 */
export function createThinkFilter() {
  let buffer = "";
  let thinking = false;

  function push(chunk: string): string {
    buffer += chunk;
    let out = "";
    for (;;) {
      const tag = thinking ? THINK_CLOSE : THINK_OPEN;
      const at = buffer.indexOf(tag);
      if (at !== -1) {
        if (!thinking) out += buffer.slice(0, at);
        buffer = buffer.slice(at + tag.length);
        thinking = !thinking;
        continue;
      }
      // Keep a possible partial tag at the end for the next chunk.
      const keep = partialSuffix(buffer, tag);
      if (!thinking) out += buffer.slice(0, buffer.length - keep);
      buffer = buffer.slice(buffer.length - keep);
      return out;
    }
  }

  function flush(): string {
    const rest = thinking ? "" : buffer;
    buffer = "";
    return rest;
  }

  return { push, flush };
}

/** Length of the longest suffix of `text` that is a prefix of `tag`. */
function partialSuffix(text: string, tag: string): number {
  for (let n = Math.min(tag.length - 1, text.length); n > 0; n--) {
    if (text.endsWith(tag.slice(0, n))) return n;
  }
  return 0;
}

/** Drops <think> blocks from a complete reply. */
export function stripThinking(text: string): string {
  const filter = createThinkFilter();
  return (filter.push(text) + filter.flush()).trim();
}

/**
 * Pulls the JSON object out of a reply that may wrap it in prose or a
 * ```json fence. Returns null when there is no parseable object.
 */
export function extractJsonObject(text: string): unknown {
  const cleaned = stripThinking(text);
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidates = [fenced?.[1], cleaned];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start === -1 || end <= start) continue;
    try {
      const value: unknown = JSON.parse(candidate.slice(start, end + 1));
      if (typeof value === "object" && value !== null && !Array.isArray(value)) return value;
    } catch {
      // Try the next candidate.
    }
  }
  return null;
}

/**
 * Splits a server-sent-events stream into the payloads of its `data:` lines.
 * Feed it decoded text; it returns the complete payloads seen so far.
 */
export function createSseParser() {
  let buffer = "";
  return function push(text: string): string[] {
    buffer += text;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    const payloads: string[] = [];
    for (const line of lines) {
      if (line.startsWith("data:")) payloads.push(line.slice(5).trim());
    }
    return payloads;
  };
}
