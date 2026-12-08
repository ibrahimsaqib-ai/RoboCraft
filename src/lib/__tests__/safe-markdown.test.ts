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
