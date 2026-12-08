import nodemailer, { type Transporter } from "nodemailer";

export type Mail = { to: string | string[]; subject: string; text: string; html?: string };
export type MailResult = { ok: true } | { ok: false; error: string };
/** Anything that can send a mail. Tests pass in a fake one. */
export type Mailer = (mail: Mail) => Promise<MailResult>;

export function emailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

let transporter: Transporter | null = null;

/**
 * Sends one email through the SMTP account in the environment settings (for example Gmail with an app password).
 * It never throws: a mail problem must not break the thing that asked for the mail.
 */
export const sendMail: Mailer = async (mail) => {
  if (!emailConfigured()) return { ok: false, error: "Email is not set up on this server (the SMTP settings are missing)." };
  try {
    const port = Number(process.env.SMTP_PORT) || 465;
    transporter ??= nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 8_000,
      greetingTimeout: 8_000,
      socketTimeout: 12_000,
    });
    await transporter.sendMail({
      from: process.env.MAIL_FROM || `Replyly <${process.env.SMTP_USER}>`,
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
    return { ok: true };
  } catch (e) {
    transporter = null; // build a fresh connection next time
    return { ok: false, error: e instanceof Error ? e.message : "The email could not be sent." };
  }
};
