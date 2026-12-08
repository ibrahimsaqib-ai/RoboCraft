// Transactional email through Brevo's HTTP API (no SDK needed).
// Configure BREVO_API_KEY plus a sender verified in Brevo (MAIL_FROM_EMAIL).

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

export interface OutgoingEmail {
  to: { email: string; name?: string };
  subject: string;
  html: string;
  text: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM_EMAIL);
}

/** Sends one email. Never throws: the caller decides what a failure means. */
export async function sendEmail(
  message: OutgoingEmail
): Promise<{ ok: true } | { ok: false; error: string }> {
  const apiKey = process.env.BREVO_API_KEY;
  const fromEmail = process.env.MAIL_FROM_EMAIL;
  if (!apiKey || !fromEmail) {
    return { ok: false, error: "Email isn't configured (BREVO_API_KEY / MAIL_FROM_EMAIL)." };
  }

  try {
    const res = await fetch(BREVO_ENDPOINT, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { email: fromEmail, name: process.env.MAIL_FROM_NAME || "RoboCraft" },
        to: [message.to],
        subject: message.subject,
        htmlContent: message.html,
        textContent: message.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error(`Brevo rejected the email (${res.status}):`, detail.slice(0, 300));
      return { ok: false, error: `The email service answered ${res.status}.` };
    }
    return { ok: true };
  } catch (err) {
    console.error("Email send failed:", err);
    return { ok: false, error: "Couldn't reach the email service." };
  }
}
