import test from "node:test";
import assert from "node:assert/strict";
import { tokenize, type TokenType } from "../highlight";

function typesOf(code: string, language: string) {
  return tokenize(code, language)
    .filter((t) => t.type !== "plain")
    .map((t) => [t.type, t.text] as [TokenType, string]);
}

test("tokenize round-trips the source exactly", () => {
  const code = '#include <Wire.h>\n// hi\nvoid setup() { int x = 0x1F; Serial.println("a\\"b"); }\n';
  assert.equal(
    tokenize(code, "ARDUINO_CPP").map((t) => t.text).join(""),
    code
  );
});

test("classifies Arduino C++ tokens", () => {
  assert.deepEqual(typesOf('#include <Servo.h>\nconst int PIN = 3; // servo\nscanner.write(90);', "ARDUINO_CPP"), [
    ["preprocessor", "#include <Servo.h>"],
    ["keyword", "const"],
    ["keyword", "int"],
    ["number", "3"],
    ["comment", "// servo"],
    ["function", "write"],
    ["number", "90"],
  ]);
});

test("keeps comment and string contents as single tokens", () => {
  assert.deepEqual(typesOf('/* if (x) */ "for while"', "ARDUINO_CPP"), [
    ["comment", "/* if (x) */"],
    ["string", '"for while"'],
  ]);
});

test("classifies MicroPython tokens with aligned groups", () => {
  assert.deepEqual(typesOf('from machine import Pin  # led\nled = Pin(2)\nprint("on")', "MICROPYTHON"), [
    ["keyword", "from"],
    ["keyword", "import"],
    ["comment", "# led"],
    ["function", "Pin"],
    ["number", "2"],
    ["function", "print"],
    ["string", '"on"'],
  ]);
});
