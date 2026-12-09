// The emails a student gets when a moderator reviews their project.
// Titles, names and notes are user-written, so everything is escaped.

import type { OutgoingEmail } from "@/lib/email";

interface ReviewEmailInput {
  to: { email: string; name: string };
  projectTitle: string;
  /** Absolute URL of the live project page (approved) or edit page (rejected). */
  link: string;
}

export function approvedEmail(input: ReviewEmailInput): OutgoingEmail {
  const { to, projectTitle, link } = input;
  const subject = `Your project "${clip(projectTitle)}" is live on RoboCraft`;
  const text = [
    `Hi ${to.name},`,
    "",
    `Good news: a moderator reviewed "${projectTitle}" and approved it. It's now live on RoboCraft under your name and shows up in component searches and on your portfolio.`,
    "",
    `See it here: ${link}`,
    "",
    "Thanks for sharing your build!",
    "The RoboCraft team",
  ].join("\n");

  const html = layout(`
    <p>Hi ${escapeHtml(to.name)},</p>
    <p>Good news: a moderator reviewed <strong>${escapeHtml(projectTitle)}</strong> and approved it.
    It's now live on RoboCraft under your name and shows up in component searches and on your portfolio.</p>
    ${button(link, "View your project")}
    <p>Thanks for sharing your build!<br>The RoboCraft team</p>
  `);

  return { to, subject, text, html };
}

export function rejectedEmail(input: ReviewEmailInput & { reason: string }): OutgoingEmail {
  const { to, projectTitle, link, reason } = input;
  const subject = `Changes needed for "${clip(projectTitle)}"`;
  const text = [
    `Hi ${to.name},`,
    "",
    `A moderator reviewed "${projectTitle}" and it needs some changes before it can go live.`,
    "",
    "Moderator's note:",
    reason,
    "",
    `Fix these points and resubmit here: ${link}`,
    "Once you resubmit, a moderator will check it again.",
    "",
    "The RoboCraft team",
  ].join("\n");

  const html = layout(`
    <p>Hi ${escapeHtml(to.name)},</p>
    <p>A moderator reviewed <strong>${escapeHtml(projectTitle)}</strong> and it needs some changes before it can go live.</p>
    <div style="margin:16px 0;padding:12px 16px;border-left:4px solid #d97706;background:#fffbeb;border-radius:6px">
      <div style="font-size:12px;font-weight:700;color:#92400e;text-transform:uppercase;letter-spacing:.04em">Moderator's note</div>
      <div style="margin-top:6px;white-space:pre-wrap;color:#1f2937">${escapeHtml(reason)}</div>
    </div>
    <p>Fix these points and resubmit. Once you do, a moderator will check it again.</p>
    ${button(link, "Edit and resubmit")}
    <p>The RoboCraft team</p>
  `);

  return { to, subject, text, html };
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function clip(title: string): string {
  return title.length > 60 ? `${title.slice(0, 57)}...` : title;
}

// Brevo rewrites every <a href> through its click-tracking domain, which some
// networks and ad blockers can't reach. The address is also printed as plain
// text (not a link tag) so mail apps link it directly to the site.
function button(href: string, label: string): string {
  const url = escapeHtml(href);
  return `<p style="margin:24px 0 8px"><a href="${url}" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#0f172a;color:#ffffff;text-decoration:none;font-weight:600">${escapeHtml(label)}</a></p>
<p style="margin:0 0 24px;font-size:13px;color:#64748b">If the button does not open, copy this address into your browser:<br><span style="color:#0f172a;word-break:break-all">${url}</span></p>`;
}

function layout(body: string): string {
  return `<!DOCTYPE html><html><body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#1f2937">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:28px">
<div style="font-weight:800;font-size:18px;color:#0f172a;margin-bottom:16px">RoboCraft</div>
${body}
</div></body></html>`;
}
