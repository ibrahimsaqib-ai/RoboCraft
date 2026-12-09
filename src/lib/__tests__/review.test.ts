import { test } from "node:test";
import assert from "node:assert/strict";
import { approvedEmail, escapeHtml, rejectedEmail } from "../review-emails";
import { parseProjectSubmission, webUrl } from "../project-submission";

const to = { email: "student@example.com", name: "Ali <b>" };

test("escapes user-written text in email HTML", () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  const mail = rejectedEmail({
    to,
    projectTitle: "<script>alert(1)</script>",
    link: "http://localhost:3000/my-projects/1/edit",
    reason: "Schematic is missing <img src=x onerror=alert(1)>",
  });
  assert.ok(!mail.html.includes("<script>"));
  assert.ok(!mail.html.includes("<img"));
  assert.ok(mail.html.includes("&lt;img src=x onerror=alert(1)&gt;"));
  assert.ok(mail.text.includes("Schematic is missing <img"));
});

test("approval and rejection emails carry the right link and note", () => {
  const approved = approvedEmail({ to, projectTitle: "Line Follower", link: "https://robocraft.app/projects/line-follower" });
  assert.match(approved.subject, /is live/);
  assert.ok(approved.html.includes("https://robocraft.app/projects/line-follower"));

  const rejected = rejectedEmail({ to, projectTitle: "Line Follower", link: "https://robocraft.app/my-projects/9/edit", reason: "Add the code." });
  assert.match(rejected.subject, /Changes needed/);
  assert.ok(rejected.text.includes("Add the code."));
  assert.ok(rejected.html.includes("/my-projects/9/edit"));

  // The address also appears as plain text, outside any <a> tag, so it still
  // works when the email service's click-tracking domain is blocked.
  const plain = approved.html.replace(/<a [^>]*>[^<]*<\/a>/g, "");
  assert.ok(plain.includes("https://robocraft.app/projects/line-follower"));
});

test("long titles are clipped in the subject", () => {
  const mail = approvedEmail({ to, projectTitle: "x".repeat(100), link: "https://a.b" });
  assert.ok(mail.subject.length < 100);
});

test("webUrl only accepts http(s) addresses", () => {
  assert.equal(webUrl(""), null);
  assert.equal(webUrl(undefined), null);
  assert.equal(webUrl("javascript:alert(1)"), false);
  assert.equal(webUrl("data:text/html,hi"), false);
  assert.equal(webUrl("not a url"), false);
  assert.equal(webUrl(" https://github.com/me/bot "), "https://github.com/me/bot");
});

const valid = {
  title: "Blink Check",
  summary: "Blinks an LED to check the board works.",
  difficulty: "BEGINNER",
  buildTime: "WEEKEND",
  domain: "ROBOTICS",
  markdownGuide: "## Steps\nWire the LED and upload.",
  bom: [{ componentId: "uno", quantity: 1, isOptional: false, notes: "" }],
};

test("a valid submission parses and dedupes the BOM", () => {
  const result = parseProjectSubmission({
    ...valid,
    bom: [...valid.bom, { componentId: "uno", quantity: 3 }, { componentId: "led", quantity: 250, isOptional: true }],
    tags: ["LED", " Arduino "],
    pinoutTable: [{ module: "LED", pin: "+", targetPin: "D13" }, { module: "", pin: "x", targetPin: "y" }],
  });
  assert.ok("submission" in result, "error" in result ? result.error : "");
  const { fields, bom } = result.submission;
  assert.deepEqual(bom.map((b) => b.componentId), ["uno", "led"]);
  assert.equal(bom[1].quantity, 99);
  assert.deepEqual(fields.tags, ["led", "arduino"]);
  assert.deepEqual(fields.pinoutTable, [{ module: "LED", pin: "+", targetPin: "D13", notes: "" }]);
  assert.equal(fields.codeSnippet, null);
  assert.equal(fields.codeLanguage, null);
});

test("rejects a BOM with only optional parts and unsafe links", () => {
  assert.ok("error" in parseProjectSubmission({ ...valid, bom: [{ componentId: "uno", isOptional: true }] }));
  assert.ok("error" in parseProjectSubmission({ ...valid, bom: [] }));
  assert.ok("error" in parseProjectSubmission({ ...valid, githubUrl: "javascript:alert(1)" }));
  assert.ok("error" in parseProjectSubmission({ ...valid, difficulty: "EASY" }));
  assert.ok("error" in parseProjectSubmission({ ...valid, title: "abc" }));
});
