import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";
const RESEND_ENDPOINT = "https://api.resend.com/emails";
const EMAIL_TIMEOUT_MS = 5000;

function parseSender(fromHeader: string): { name: string; email: string } {
  const trimmed = fromHeader.trim();
  const match = trimmed.match(/^(.+?)\s*<([^>]+)>$/);
  if (match && match[1] && match[2]) {
    return { name: match[1].trim().replace(/^"|"$/g, ""), email: match[2].trim() };
  }
  return { name: "Krickbuzz Live", email: trimmed };
}

function buildOtpContent(otp: string) {
  const subject = `${otp} is your Krickbuzz Live login code`;
  const text = [
    "Krickbuzz Live — Sign In Verification",
    "",
    `Your one-time login code is: ${otp}`,
    "",
    "This code expires in 10 minutes. If you did not request it, you can safely ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; border: 1px solid #E5E7EB; border-radius: 12px; overflow: hidden; background: #FFFFFF;">
      <div style="background: #0F141E; padding: 20px 24px;">
        <span style="color: #FFFFFF; font-size: 20px; font-weight: 800; letter-spacing: -0.02em;">
          Kric<span style="color: #00B14F;">k</span>buzz
        </span>
        <span style="display: inline-block; margin-left: 8px; padding: 2px 8px; border-radius: 999px; background: #00B14F; color: #0F141E; font-size: 10px; font-weight: 800; letter-spacing: 0.08em; vertical-align: middle;">LIVE</span>
      </div>
      <div style="padding: 28px 24px; color: #111827;">
        <h1 style="margin: 0 0 8px; font-size: 18px; font-weight: 800;">Your login verification code</h1>
        <p style="margin: 0 0 20px; font-size: 14px; color: #6B7280; line-height: 1.5;">
          Enter this 6-digit code in Krickbuzz Live to sign in. It expires in <strong>10 minutes</strong>.
        </p>
        <div style="background: #EAF6EF; border: 1px solid #BFE6CE; border-radius: 10px; padding: 18px; text-align: center; letter-spacing: 0.35em; font-size: 28px; font-weight: 800; color: #007532; font-variant-numeric: tabular-nums;">
          ${otp}
        </div>
        <p style="margin: 20px 0 0; font-size: 12px; color: #6B7280; line-height: 1.5;">
          If you didn&apos;t request this code, you can safely ignore this email.
        </p>
      </div>
    </div>
  `.trim();

  return { subject, text, html };
}

async function sendViaBrevo(
  apiKey: string,
  toEmail: string,
  content: { subject: string; text: string; html: string }
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EMAIL_TIMEOUT_MS);

  try {
    const response = await fetch(BREVO_ENDPOINT, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: parseSender(env.EMAIL_FROM),
        to: [{ email: toEmail }],
        subject: content.subject,
        textContent: content.text,
        htmlContent: content.html,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      logger.error(
        {
          event: "otp_email_failed",
          provider: "brevo",
          statusCode: response.status,
          errorBody: errorText.slice(0, 300),
        },
        "Brevo API returned error while sending OTP email"
      );
      return false;
    }

    logger.info({ event: "otp_email_sent", provider: "brevo" }, "OTP email sent via Brevo");
    return true;
  } catch (err) {
    logger.error(
      {
        event: "otp_email_failed",
        provider: "brevo",
        errorMessage: err instanceof Error ? err.message : String(err),
      },
      "Failed to deliver OTP email via Brevo"
    );
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaResend(
  apiKey: string,
  toEmail: string,
  content: { subject: string; text: string; html: string }
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EMAIL_TIMEOUT_MS);

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [toEmail],
        subject: content.subject,
        text: content.text,
        html: content.html,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      logger.error(
        {
          event: "otp_email_failed",
          provider: "resend",
          statusCode: response.status,
          errorBody: errorText.slice(0, 300),
        },
        "Resend API returned error while sending OTP email"
      );
      return false;
    }

    logger.info({ event: "otp_email_sent", provider: "resend" }, "OTP email sent via Resend");
    return true;
  } catch (err) {
    logger.error(
      {
        event: "otp_email_failed",
        provider: "resend",
        errorMessage: err instanceof Error ? err.message : String(err),
      },
      "Failed to deliver OTP email via Resend"
    );
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function sendOtpEmail(toEmail: string, otp: string): Promise<boolean> {
  const brevoKey = env.BREVO_API_KEY?.trim();
  const resendKey = env.RESEND_API_KEY?.trim();
  const content = buildOtpContent(otp);

  if (brevoKey) {
    return sendViaBrevo(brevoKey, toEmail, content);
  }

  if (resendKey) {
    return sendViaResend(resendKey, toEmail, content);
  }

  if (process.env.NODE_ENV !== "production") {
    logger.info(
      { event: "otp_email_dev_mode", to: toEmail, otp },
      "No email provider API key set; dev OTP generated (suppressed in production)"
    );
  } else {
    logger.warn(
      { event: "otp_email_skipped", reason: "missing_email_provider_key" },
      "Neither BREVO_API_KEY nor RESEND_API_KEY configured; unable to deliver OTP email"
    );
  }
  return false;
}
