// Server-side client for NVIDIA's OpenAI-compatible chat API (NVIDIA NIM).
// NVIDIA_API_KEY never leaves the server: routes call these helpers and pass
// only the generated text on.

import { createSseParser, createThinkFilter, stripThinking } from "@/lib/ai-text";

const ENDPOINT = "https://integrate.api.nvidia.com/v1/chat/completions";
// Picked by testing embedded questions (logic levels, servo power, code bugs):
// the large Nemotron answers correctly and, with thinking off, starts in ~2 s.
export const DEFAULT_NVIDIA_MODEL = "nvidia/nemotron-3-ultra-550b-a55b";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ChatOptions {
  messages: ChatMessage[];
  signal?: AbortSignal;
  /** Overrides NVIDIA_MODEL for this call. */
  model?: string;
  temperature?: number;
  maxTokens?: number;
  /** Gives up after this long; streaming calls count until the reply ends. */
  timeoutMs?: number;
  /**
   * Reasoning models think before answering, which delays the reply by tens
   * of seconds. Off by default; set NVIDIA_THINKING=on to turn it back on.
   */
  thinking?: boolean;
}

function thinkingEnabled(options: ChatOptions): boolean {
  return options.thinking ?? process.env.NVIDIA_THINKING === "on";
}

export class NvidiaError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "NvidiaError";
  }
}

export function isNvidiaConfigured(): boolean {
  return Boolean(process.env.NVIDIA_API_KEY);
}

export function nvidiaModel(kind: "mentor" | "generator" = "mentor"): string {
  const specific = kind === "generator" ? process.env.NVIDIA_GENERATOR_MODEL : undefined;
  return specific || process.env.NVIDIA_MODEL || DEFAULT_NVIDIA_MODEL;
}

async function request(options: ChatOptions, stream: boolean): Promise<Response> {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) throw new NvidiaError("NVIDIA_API_KEY isn't set.", 503);

  const signals = [AbortSignal.timeout(options.timeoutMs ?? 90_000)];
  if (options.signal) signals.push(options.signal);

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: stream ? "text/event-stream" : "application/json",
    },
    body: JSON.stringify({
      model: options.model ?? nvidiaModel(),
      messages: options.messages,
      temperature: options.temperature ?? 0.4,
      max_tokens: options.maxTokens ?? 1_500,
      stream,
      ...(thinkingEnabled(options) ? {} : { chat_template_kwargs: { enable_thinking: false } }),
    }),
    signal: AbortSignal.any(signals),
    cache: "no-store",
  });

  if (!res.ok) {
    // NVIDIA's error bodies can echo the request; log a short slice only.
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    console.error(`NVIDIA API ${res.status}: ${detail}`);
    throw new NvidiaError(errorMessage(res.status), res.status);
  }
  return res;
}

function errorMessage(status: number): string {
  if (status === 401 || status === 403) return "The AI service rejected our API key.";
  if (status === 404) return "The configured AI model isn't available.";
  if (status === 429) return "The AI service is busy right now. Try again in a minute.";
  return "The AI service had a problem. Try again.";
}

/** Streams the reply text, with any <think> reasoning removed. */
export async function* streamChat(options: ChatOptions): AsyncGenerator<string> {
  const res = await request(options, true);
  if (!res.body) throw new NvidiaError("The AI service sent no reply.", 502);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const parse = createSseParser();
  const think = createThinkFilter();

  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      for (const payload of parse(decoder.decode(value, { stream: true }))) {
        if (payload === "[DONE]") continue;
        const text = deltaText(payload);
        if (!text) continue;
        const visible = think.push(text);
        if (visible) yield visible;
      }
    }
    const rest = think.flush();
    if (rest) yield rest;
  } finally {
    await reader.cancel().catch(() => {});
  }
}

function deltaText(payload: string): string {
  try {
    const data = JSON.parse(payload) as {
      choices?: Array<{ delta?: { content?: string | null } }>;
    };
    return data.choices?.[0]?.delta?.content ?? "";
  } catch {
    return "";
  }
}

/** Returns the whole reply at once, with any <think> reasoning removed. */
export async function completeChat(options: ChatOptions): Promise<string> {
  const res = await request(options, false);
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | null }; finish_reason?: string }>;
  };
  const choice = data.choices?.[0];
  const text = stripThinking(choice?.message?.content ?? "");
  if (!text) throw new NvidiaError("The AI service sent an empty reply.", 502);
  return text;
}
