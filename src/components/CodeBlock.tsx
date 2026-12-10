import { FileCode2, Library } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { tokenize, type TokenType } from "@/lib/highlight";
import { CODE_LANGUAGE_LABELS, LIBRARY_SOURCE_HINTS } from "@/lib/project-specs";

const TOKEN_CLASSES: Record<TokenType, string> = {
  plain: "",
  comment: "text-slate-500 italic",
  string: "text-emerald-300",
  preprocessor: "text-pink-300",
  number: "text-amber-300",
  keyword: "text-violet-300",
  function: "text-sky-300",
};

export function CodeBlock({
  code,
  language,
  libraries,
}: {
  code: string;
  language: string | null;
  libraries: string[];
}) {
  const languageLabel = language ? CODE_LANGUAGE_LABELS[language] ?? language : "Code";
  const lineCount = code.split("\n").length;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
        <FileCode2 className="h-4 w-4 text-brand-600" />
        <h2 className="text-sm font-bold text-ink">Firmware</h2>
        <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
          {languageLabel}
        </span>
      </div>

      {libraries.length > 0 && (
        <div className="flex flex-col gap-2 border-b border-slate-200 px-4 py-3 sm:flex-row sm:items-center">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Library className="h-3.5 w-3.5 text-slate-400" />
            Required libraries
          </span>
          <div className="flex flex-wrap gap-1.5">
            {libraries.map((lib) => (
              <span
                key={lib}
                className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700"
              >
                {lib}
              </span>
            ))}
          </div>
          {language && LIBRARY_SOURCE_HINTS[language] && (
            <span className="text-[11px] text-slate-500 sm:ml-auto">
              {LIBRARY_SOURCE_HINTS[language]}
            </span>
          )}
        </div>
      )}

      <div className="theme-fixed relative bg-ink">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
          <span className="font-mono text-[11px] text-slate-400">
            {lineCount} lines
          </span>
          <CopyButton text={code} label="Copy code" />
        </div>
        <pre className="max-h-[32rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-100">
          <code>
            {tokenize(code, language).map((token, i) =>
              token.type === "plain" ? (
                token.text
              ) : (
                <span key={i} className={TOKEN_CLASSES[token.type]}>
                  {token.text}
                </span>
              )
            )}
          </code>
        </pre>
      </div>
    </section>
  );
}
