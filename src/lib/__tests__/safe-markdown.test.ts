import { test } from "node:test";
import assert from "node:assert/strict";
import { SafeMarkdown } from "../../components/SafeMarkdown";

function blocks(content: string) {
  const root = SafeMarkdown({ content }) as unknown as { props: { children: unknown[] } };
  return root.props.children;
}

test("renders lines starting with # that aren't headings without hanging", () => {
  // Each of these used to loop forever (mid-stream "#", deep heading, #include).
  assert.equal(blocks("Wiring\n#").length, 1);
  assert.equal(blocks("#### Step 4\nConnect VCC").length, 2);
  assert.equal(blocks("#include <Servo.h>\nint x;").length, 1);
  assert.equal(blocks("#").length, 1);
});

test("every streamed prefix of a reply renders", () => {
  const reply = "## Wiring\n1. `VCC` to **5V**\n#### Note\n```cpp\n#define PIN 9\n```\n#include <Wire.h>\nDone.";
  for (let n = 0; n <= reply.length; n++) blocks(reply.slice(0, n));
});

test("renders tables and callouts as their own blocks", () => {
  const md = "Intro\n| Pin | ESP32 |\n|-----|-------|\n| TRIG | GPIO 5 |\n| ECHO | GPIO 18<br>via divider |\n> ⚠️ Never feed 5 V into a GPIO.\nAfter.";
  const out = blocks(md) as Array<{ type: string }>;
  assert.deepEqual(out.map((b) => b.type), ["p", "div", "blockquote", "p"]);
});

test("plainText swaps decorative symbols for words", async () => {
  const { plainText } = await import("../../components/SafeMarkdown");
  assert.equal(plainText("ECHO → GPIO 18"), "ECHO to GPIO 18");
  assert.equal(plainText("Use 7–12 V"), "Use 7 to 12 V");
  assert.equal(plainText("Beginner · Weekend"), "Beginner, Weekend");
  assert.equal(plainText("TT motor ×2"), "TT motor 2 pieces");
  assert.equal(plainText("⚠️ Unplug first"), "Unplug first");
  assert.equal(plainText("Wire it — carefully"), "Wire it, carefully");
});

test("horizontal rules and single-star emphasis don't show as symbols", () => {
  const out = blocks("Part one\n---\nPart *two*") as Array<{ props: { children: unknown } }>;
  assert.equal(out.length, 2);
  assert.deepEqual(out[1].props.children, ["Part two"]);
});
