"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUp, GraduationCap, Lock, Square, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { SafeMarkdown } from "@/components/SafeMarkdown";
import {
  MAX_HISTORY,
  MAX_USER_MESSAGE_LENGTH,
  QUICK_PROMPTS,
  type MentorMessage,
} from "@/lib/mentor";

type Status = "idle" | "waiting" | "streaming";

const SESSION_EXPIRED = "Your session has expired. Sign in again to keep chatting.";

/**
 * Slide-over AI teacher for one project. The server grounds every reply in
 * the project's BOM, pinout, power specs, code and guide; guests see a
 * sign-in prompt instead of the chat.
 */
export function ProjectMentorChat({
  slug,
  blueprintId,
  projectTitle,
  isSignedIn,
}: {
  /** The project to talk about: a catalog project or an AI blueprint. */
  slug?: string;
  blueprintId?: string;
  projectTitle: string;
  isSignedIn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<MentorMessage[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  // Which reply the student rated, keyed by its message index: true = helpful.
  const [feedback, setFeedback] = useState<Record<number, boolean>>({});
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const busy = status !== "idle";

  // Escape closes the panel; the page behind it stops scrolling while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    inputRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, status, error]);

  // Stop any reply still streaming when the page unmounts.
  useEffect(() => () => abortRef.current?.abort(), []);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy || content.length > MAX_USER_MESSAGE_LENGTH) return;

    const history: MentorMessage[] = [...messages, { role: "user", content }];
    setMessages(history);
    setInput("");
    setError(null);
    setStatus("waiting");

    const controller = new AbortController();
    abortRef.current = controller;
    let received = false;

    try {
      const res = await fetch("/api/chat/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, blueprintId, messages: history.slice(-MAX_HISTORY) }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(
          res.status === 401
            ? SESSION_EXPIRED
            : data?.error ?? "The mentor couldn't answer. Try again."
        );
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (!chunk) continue;
        if (!received) {
          received = true;
          setStatus("streaming");
          setMessages((prev) => [...prev, { role: "assistant", content: chunk }]);
        } else {
          setMessages((prev) => {
            const last = prev[prev.length - 1];
            return [...prev.slice(0, -1), { ...last, content: last.content + chunk }];
          });
        }
      }
      if (!received) throw new Error("The mentor sent an empty reply. Try again.");
    } catch (err) {
      if (controller.signal.aborted) {
        // Stopped by the user: keep any partial answer, drop an unanswered question.
        if (!received) restoreQuestion(content);
      } else {
        if (!received) restoreQuestion(content);
        setError(err instanceof Error ? err.message : "The mentor couldn't answer. Try again.");
      }
    } finally {
      abortRef.current = null;
      setStatus("idle");
    }
  }

  function restoreQuestion(content: string) {
    setMessages((prev) => prev.slice(0, -1));
    setInput(content);
  }

  // Rate one reply. The question is the user turn right before it; both are
  // snapshotted server-side so we can measure the mentor's accuracy.
  async function rate(index: number, helpful: boolean) {
    const answer = messages[index]?.content;
    const question = messages[index - 1]?.content;
    if (!answer || !question) return;
    setFeedback((prev) => ({ ...prev, [index]: helpful }));
    try {
      await fetch("/api/feedback/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, blueprintId, question, answer, helpful }),
      });
    } catch {
      // A rating is best-effort; the chat keeps working if it fails.
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  function onInputKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(input);
    }
  }

  const nextPath = encodeURIComponent(blueprintId ? `/blueprints/${blueprintId}` : `/projects/${slug}`);
  const tooLong = input.length > MAX_USER_MESSAGE_LENGTH;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition-colors hover:bg-ink-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 sm:bottom-5 sm:right-5"
        >
          <GraduationCap className="h-4.5 w-4.5 text-brand-500" />
          Ask the Mentor
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close the mentor"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="absolute inset-0 cursor-default bg-black/40"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="mentor-title"
            className="relative flex h-dvh w-full flex-col bg-white shadow-2xl motion-safe:animate-[mentor-in_200ms_ease-out] sm:max-w-md"
          >
            <header className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink">
                <GraduationCap className="h-5 w-5 text-brand-500" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 id="mentor-title" className="text-sm font-bold text-ink">
                  Project Mentor
                </h2>
                <p className="truncate text-xs text-slate-500">{projectTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <p className="flex gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs leading-relaxed text-amber-900">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>
                AI answers can be wrong. Check wiring and voltages against the pinout table and
                Power &amp; Safety card before powering on, and never work on mains voltage.
              </span>
            </p>

            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-5" aria-live="polite">
              {!isSignedIn ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center">
                  <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-xs">
                    <Lock className="h-4.5 w-4.5 text-slate-500" />
                  </span>
                  <h3 className="mt-3 text-sm font-bold text-ink">
                    Sign in to chat with the mentor
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    The mentor knows this project&apos;s parts, wiring, power and code. Create a
                    free account to ask it anything about the build.
                  </p>
                  <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
                    <Link
                      href={`/login?next=${nextPath}`}
                      className="rounded-xl bg-ink px-4 py-2 text-center text-sm font-semibold text-white hover:bg-ink-hover"
                    >
                      Sign in
                    </Link>
                    <Link
                      href={`/signup?next=${nextPath}`}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-center text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Create free account
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.length === 0 && (
                    <div>
                      <p className="text-sm leading-relaxed text-slate-700">
                        Hi! I know this project&apos;s parts list, wiring, power needs and code.
                        Ask me anything, or start with one of these:
                      </p>
                      <div className="mt-3 flex flex-col gap-2">
                        {QUICK_PROMPTS.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            disabled={busy}
                            onClick={() => void send(prompt)}
                            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 transition-colors hover:border-brand-200 hover:bg-brand-50 disabled:opacity-50"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {messages.map((message, i) =>
                    message.role === "user" ? (
                      <div key={i} className="flex justify-end">
                        <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-ink px-3.5 py-2.5 text-sm text-white">
                          {message.content}
                        </p>
                      </div>
                    ) : (
                      <div key={i} className="max-w-full space-y-3 text-sm">
                        <SafeMarkdown content={message.content} />
                        {!(i === messages.length - 1 && status !== "idle") &&
                          (feedback[i] === undefined ? (
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <span>Was this helpful?</span>
                              <button
                                type="button"
                                onClick={() => void rate(i, true)}
                                aria-label="This reply was helpful"
                                className="rounded-md p-1 text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-700"
                              >
                                <ThumbsUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void rate(i, false)}
                                aria-label="This reply was not helpful"
                                className="rounded-md p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700"
                              >
                                <ThumbsDown className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <p className="flex items-center gap-1.5 text-xs text-slate-400">
                              {feedback[i] ? (
                                <ThumbsUp className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <ThumbsDown className="h-3.5 w-3.5 text-rose-600" />
                              )}
                              Thanks for the feedback.
                            </p>
                          ))}
                      </div>
                    )
                  )}

                  {status === "waiting" && (
                    <p className="flex items-center gap-2 text-xs text-slate-500" role="status">
                      <span className="flex gap-1" aria-hidden>
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400 motion-safe:animate-bounce" />
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400 motion-safe:animate-bounce [animation-delay:120ms]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400 motion-safe:animate-bounce [animation-delay:240ms]" />
                      </span>
                      Mentor is thinking…
                    </p>
                  )}

                  {error && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
                    >
                      {error}
                    </p>
                  )}
                </div>
              )}
            </div>

            {isSignedIn && (
              <form onSubmit={onSubmit} className="border-t border-slate-200 p-3">
                <div className="flex items-end gap-2 rounded-2xl border border-slate-300 bg-white p-2 focus-within:border-slate-400 focus-within:ring-2 focus-within:ring-slate-200">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={onInputKeyDown}
                    rows={2}
                    placeholder="Ask about wiring, power, code…"
                    aria-label="Message the mentor"
                    className="max-h-40 min-h-[2.5rem] flex-1 resize-none bg-transparent px-1.5 py-1 text-sm text-slate-900 outline-none placeholder:text-slate-400"
                  />
                  {busy ? (
                    <button
                      type="button"
                      onClick={() => abortRef.current?.abort()}
                      aria-label="Stop the reply"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-800 hover:bg-slate-300"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!input.trim() || tooLong}
                      aria-label="Send"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-white hover:bg-ink-hover disabled:bg-slate-200 disabled:text-slate-400"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="mt-1.5 px-1 text-[11px] text-slate-400">
                  {tooLong ? (
                    <span className="text-red-600">
                      {input.length.toLocaleString("en-US")} /{" "}
                      {MAX_USER_MESSAGE_LENGTH.toLocaleString("en-US")} characters
                    </span>
                  ) : (
                    "Press Enter to send. Hold Shift and press Enter for a new line."
                  )}
                </p>
              </form>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
