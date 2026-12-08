import type { MentorMessage } from "@/lib/mentor";

/** A model that streams the mentor's reply as text chunks. */
export interface MentorBackend {
  streamReply(input: {
    system: string;
    messages: MentorMessage[];
    signal: AbortSignal;
  }): AsyncGenerator<string>;
}

/**
 * The model behind the Project Mentor, or null while none is connected.
 * Phase 11 plugs the NVIDIA NIM client (src/lib/nvidia.ts) in here; until
 * then POST /api/chat/mentor answers 503 and the panel says so.
 */
export function getMentorBackend(): MentorBackend | null {
  return null;
}
