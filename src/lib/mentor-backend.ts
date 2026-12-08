import type { MentorMessage } from "@/lib/mentor";
import { isNvidiaConfigured, nvidiaModel, streamChat } from "@/lib/nvidia";

/** A model that streams the mentor's reply as text chunks. */
export interface MentorBackend {
  streamReply(input: {
    system: string;
    messages: MentorMessage[];
    signal: AbortSignal;
  }): AsyncGenerator<string>;
}

/**
 * The model behind the Project Mentor: NVIDIA NIM when NVIDIA_API_KEY is set,
 * otherwise null, and POST /api/chat/mentor answers 503.
 */
export function getMentorBackend(): MentorBackend | null {
  if (!isNvidiaConfigured()) return null;
  return {
    streamReply: ({ system, messages, signal }) =>
      streamChat({
        model: nvidiaModel("mentor"),
        messages: [{ role: "system", content: system }, ...messages],
        signal,
        temperature: 0.3,
        maxTokens: 1_500,
      }),
  };
}
