import { Resend } from "resend";

/** Escape user-supplied text before interpolating it into email HTML. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendEditTokenEmail(
  to: string,
  businessName: string,
  editToken: string
) {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const FROM = process.env.EMAIL_FROM || "noreply@yellowbook.us";
  const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const editUrl = `${APP_URL}/edit/${editToken}`;

  try {
    await resend.emails.send({
      from: FROM,
      to,
      subject: `Your listing for "${businessName.replace(/[\r\n]+/g, " ")}" — Edit Link`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #D97706;">US-Bangladesh Yellow Pages 2026</h2>
          <p>Thank you for submitting your business listing for <strong>${escapeHtml(businessName)}</strong>.</p>
          <p>Your listing is now <strong>pending review</strong>. An admin will review it shortly.</p>
          <p>If you need to make changes, use the link below:</p>
          <p style="margin: 24px 0;">
            <a href="${escapeHtml(editUrl)}"
               style="background: #D97706; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600;">
              Edit Your Listing
            </a>
          </p>
          <p style="color: #666; font-size: 14px;">
            Keep this email safe — the edit link is your only way to modify your listing.
            If you edit your listing, it will be reset to pending review.
          </p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
          <p style="color: #999; font-size: 12px;">
            US-Bangladesh Yellow Pages 2026
          </p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Failed to send edit token email:", error);
  }
}

export async function sendListingApprovedEmail(
  to: string,
  businessName: string
) {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const FROM = process.env.EMAIL_FROM || "noreply@yellowbook.us";
  try {
    await resend.emails.send({
      from: FROM,
      to,
      subject: `Your listing for "${businessName.replace(/[\r\n]+/g, " ")}" has been approved!`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #D97706;">US-Bangladesh Yellow Pages 2026</h2>
          <p>Great news! Your business listing for <strong>${escapeHtml(businessName)}</strong> has been <strong style="color: #16a34a;">approved</strong>.</p>
          <p>It will now appear in the directory for authorized viewers.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
          <p style="color: #999; font-size: 12px;">
            US-Bangladesh Yellow Pages 2026
          </p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Failed to send approval email:", error);
  }
}

export async function sendListingRejectedEmail(
  to: string,
  businessName: string,
  reason?: string
) {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const FROM = process.env.EMAIL_FROM || "noreply@yellowbook.us";
  try {
    await resend.emails.send({
      from: FROM,
      to,
      subject: `Update on your listing for "${businessName.replace(/[\r\n]+/g, " ")}"`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #D97706;">US-Bangladesh Yellow Pages 2026</h2>
          <p>Your business listing for <strong>${escapeHtml(businessName)}</strong> was not approved at this time.</p>
          ${reason ? `<p><strong>Reason:</strong> ${escapeHtml(reason)}</p>` : ""}
          <p>If you believe this was an error, please contact us.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
          <p style="color: #999; font-size: 12px;">
            US-Bangladesh Yellow Pages 2026
          </p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Failed to send rejection email:", error);
  }
}
