// Minimal, dependency-free syntax highlighter for the two firmware languages
// RoboCraft supports. It only classifies tokens; rendering is up to the caller,
// so no HTML is ever built from user-supplied code.

export type TokenType =
  | "plain"
  | "comment"
  | "string"
  | "preprocessor"
  | "number"
  | "keyword"
  | "function";

export interface Token {
  type: TokenType;
  text: string;
}

const CPP_KEYWORDS = [
  "auto", "bool", "boolean", "break", "byte", "case", "char", "class", "const",
  "constexpr", "continue", "default", "delete", "do", "double", "else", "enum",
  "false", "float", "for", "if", "int", "int8_t", "int16_t", "int32_t", "long",
  "new", "nullptr", "return", "short", "signed", "size_t", "static", "struct",
  "switch", "true", "uint8_t", "uint16_t", "uint32_t", "unsigned", "void",
  "volatile", "while", "HIGH", "LOW", "INPUT", "OUTPUT", "INPUT_PULLUP",
];

const PYTHON_KEYWORDS = [
  "and", "as", "assert", "async", "await", "break", "class", "continue", "def",
  "del", "elif", "else", "except", "False", "finally", "for", "from", "global",
  "if", "import", "in", "is", "lambda", "None", "nonlocal", "not", "or", "pass",
  "raise", "return", "True", "try", "while", "with", "yield",
];

const NUMBER = String.raw`\b(?:0[xX][0-9a-fA-F]+|0[bB][01]+|\d+(?:\.\d+)?)[uUlLfF]*\b`;
const FUNCTION = String.raw`\b[A-Za-z_]\w*(?=\s*\()`;
const words = (list: string[]) => String.raw`\b(?:${list.join("|")})\b`;

// Group order: comment, string, preprocessor, number, keyword, function.
const CPP_PATTERN = new RegExp(
  [
    String.raw`(\/\/[^\n]*|\/\*[\s\S]*?\*\/)`,
    String.raw`("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')`,
    String.raw`(^[ \t]*#[a-z]+[^\n]*)`,
    `(${NUMBER})`,
    `(${words(CPP_KEYWORDS)})`,
    `(${FUNCTION})`,
  ].join("|"),
  "gm"
);

const PYTHON_PATTERN = new RegExp(
  [
    String.raw`(#[^\n]*)`,
    String.raw`("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')`,
    "((?!))", // Never matches: Python has no preprocessor, but group numbering must stay aligned.
    `(${NUMBER})`,
    `(${words(PYTHON_KEYWORDS)})`,
    `(${FUNCTION})`,
  ].join("|"),
  "gm"
);

const GROUP_TYPES: TokenType[] = [
  "comment",
  "string",
  "preprocessor",
  "number",
  "keyword",
  "function",
];

export function tokenize(code: string, language: string | null | undefined): Token[] {
  const pattern = language === "MICROPYTHON" ? PYTHON_PATTERN : CPP_PATTERN;
  const tokens: Token[] = [];
  let cursor = 0;

  for (const match of code.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > cursor) {
      tokens.push({ type: "plain", text: code.slice(cursor, start) });
    }
    const groupIndex = match.slice(1).findIndex((g) => g !== undefined);
    tokens.push({ type: GROUP_TYPES[groupIndex] ?? "plain", text: match[0] });
    cursor = start + match[0].length;
  }

  if (cursor < code.length) {
    tokens.push({ type: "plain", text: code.slice(cursor) });
  }
  return tokens;
}
