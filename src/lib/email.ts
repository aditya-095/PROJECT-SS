import nodemailer from "nodemailer";
import { formatINR } from "@/lib/listings";

interface SendEmailResult {
  delivered: boolean;
  mode: "smtp" | "console-preview";
}

function getBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  );
}

function createTransporter() {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.replace(/\s+/g, "");

  if (!user || !pass) {
    return null;
  }

  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || "587");

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendVerificationCodeEmail(params: {
  to: string;
  name: string;
  code: string;
}): Promise<SendEmailResult> {
  const subject = `${params.code} is your Side Street verification code`;
  const text = [
    `Hello ${params.name},`,
    ``,
    `Your Side Street verification code is: ${params.code}`,
    ``,
    `This code expires in 15 minutes. Enter it on Side Street to verify your email address and activate your account.`,
    `If you did not request this code, you can ignore this email.`,
  ].join("\n");

  const html = `
    <div style="font-family: Georgia, serif; background: #F6F2EA; padding: 28px; color: #1C201D;">
      <div style="max-width: 520px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E4DDD0; border-radius: 16px; padding: 28px;">
        <p style="font-family: sans-serif; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #767B73; margin: 0;">Side Street · Email Verification</p>
        <h1 style="font-size: 24px; font-weight: 500; margin: 10px 0 8px;">Verify your email address</h1>
        <p style="font-family: sans-serif; font-size: 14px; line-height: 1.6; color: #5E645D; margin: 0 0 20px;">
          Hello ${params.name}, enter the 6-digit code below to confirm your email and sign in to Side Street:
        </p>
        <div style="font-family: monospace; font-size: 32px; font-weight: 700; letter-spacing: 0.25em; text-align: center; background: #EEF4F0; color: #193B32; border: 1px solid #CDE0D5; border-radius: 12px; padding: 16px; margin-bottom: 20px;">
          ${params.code}
        </div>
        <p style="font-family: sans-serif; font-size: 12px; color: #767B73; margin: 0;">
          This code expires in 15 minutes.
        </p>
      </div>
    </div>
  `;

  return sendMailSafe({
    to: params.to,
    subject,
    text,
    html,
  });
}

export async function sendPasswordResetCodeEmail(params: {
  to: string;
  name: string;
  code: string;
}): Promise<SendEmailResult> {
  const subject = `${params.code} is your Side Street password reset code`;
  const text = [
    `Hello ${params.name},`,
    ``,
    `Your Side Street password reset code is: ${params.code}`,
    ``,
    `This code expires in 15 minutes. Enter it on Side Street to choose a new password.`,
    `If you did not request a password reset, you can safely ignore this email.`,
  ].join("\n");

  const html = `
    <div style="font-family: Georgia, serif; background: #F6F2EA; padding: 28px; color: #1C201D;">
      <div style="max-width: 520px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E4DDD0; border-radius: 16px; padding: 28px;">
        <p style="font-family: sans-serif; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #767B73; margin: 0;">Side Street · Password Reset</p>
        <h1 style="font-size: 24px; font-weight: 500; margin: 10px 0 8px;">Reset your password</h1>
        <p style="font-family: sans-serif; font-size: 14px; line-height: 1.6; color: #5E645D; margin: 0 0 20px;">
          Hello ${params.name}, enter the 6-digit code below on Side Street to set a new password for your account:
        </p>
        <div style="font-family: monospace; font-size: 32px; font-weight: 700; letter-spacing: 0.25em; text-align: center; background: #EEF4F0; color: #193B32; border: 1px solid #CDE0D5; border-radius: 12px; padding: 16px; margin-bottom: 20px;">
          ${params.code}
        </div>
        <p style="font-family: sans-serif; font-size: 12px; color: #767B73; margin: 0;">
          This code expires in 15 minutes. If you didn&apos;t request this, you can safely ignore this email.
        </p>
      </div>
    </div>
  `;

  return sendMailSafe({
    to: params.to,
    subject,
    text,
    html,
  });
}

async function sendMailSafe(options: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<SendEmailResult> {
  const transporter = createTransporter();
  const from =
    process.env.SMTP_FROM?.trim() ||
    (process.env.SMTP_USER
      ? `Side Street <${process.env.SMTP_USER}>`
      : "Side Street <no-reply@sidestreet.local>");

  if (!transporter) {
    console.info(
      `[Side Street Email Preview]\nTo: ${options.to}\nSubject: ${options.subject}\n${options.text}\n---`
    );
    return { delivered: false, mode: "console-preview" };
  }

  try {
    await transporter.sendMail({
      from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
    return { delivered: true, mode: "smtp" };
  } catch (error) {
    console.error("Nodemailer send error:", error);
    return { delivered: false, mode: "console-preview" };
  }
}

export async function sendBookingRequestEmailToOwner(params: {
  ownerEmail: string;
  ownerName: string;
  tenantName: string;
  listingTitle: string;
  locality: string;
  city: string;
  monthlyRent: number;
  message?: string | null;
  confirmToken: string;
  declineToken: string;
  expiresAt: Date;
}): Promise<SendEmailResult> {
  const baseUrl = getBaseUrl();
  const confirmUrl = `${baseUrl}/bookings/respond?token=${encodeURIComponent(
    params.confirmToken
  )}&action=confirm`;
  const declineUrl = `${baseUrl}/bookings/respond?token=${encodeURIComponent(
    params.declineToken
  )}&action=decline`;
  const expiryStr = params.expiresAt.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const subject = `New booking request for ${params.listingTitle} — Side Street`;

  const text = [
    `Hello ${params.ownerName},`,
    ``,
    `${params.tenantName} has requested to book "${params.listingTitle}" (${params.locality}, ${params.city}) at ${formatINR(params.monthlyRent)}/month.`,
    params.message ? `Tenant note: "${params.message}"` : "",
    ``,
    `This single-use request expires in 24 hours (${expiryStr}).`,
    ``,
    `Confirm booking: ${confirmUrl}`,
    `Decline request: ${declineUrl}`,
    ``,
    `You can also respond from your Owner Dashboard: ${baseUrl}/dashboard/owner`,
  ]
    .filter(Boolean)
    .join("\n");

  const html = `
    <div style="font-family: Georgia, serif; background: #F6F2EA; padding: 28px; color: #1C201D;">
      <div style="max-width: 560px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E4DDD0; border-radius: 16px; padding: 28px;">
        <p style="font-family: sans-serif; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #767B73; margin: 0;">Side Street · Booking Request</p>
        <h1 style="font-size: 24px; font-weight: 500; margin: 10px 0 8px;">New request from ${params.tenantName}</h1>
        <p style="font-family: sans-serif; font-size: 14px; line-height: 1.6; color: #5E645D; margin: 0 0 18px;">
          Hello ${params.ownerName}, a tenant has sent a booking request for <strong>${params.listingTitle}</strong> (${params.locality}, ${params.city}) at <strong>${formatINR(params.monthlyRent)}/month</strong>.
        </p>
        ${
          params.message
            ? `<div style="font-family: sans-serif; font-size: 13px; background: #FAF8F4; border: 1px solid #E4DDD0; border-radius: 10px; padding: 12px 14px; margin-bottom: 18px;">"${params.message}"</div>`
            : ""
        }
        <p style="font-family: sans-serif; font-size: 12px; color: #767B73; margin: 0 0 20px;">
          These single-use links expire in 24 hours (by ${expiryStr}). Contact details are shared only if you confirm.
        </p>
        <div style="font-family: sans-serif;">
          <a href="${confirmUrl}" style="display: inline-block; background: #193B32; color: #FAF8F4; text-decoration: none; padding: 11px 22px; border-radius: 999px; font-size: 13px; font-weight: 600; margin-right: 10px;">Confirm Booking</a>
          <a href="${declineUrl}" style="display: inline-block; background: #FAF8F4; color: #8F3D26; border: 1px solid #E8C5BA; text-decoration: none; padding: 11px 22px; border-radius: 999px; font-size: 13px; font-weight: 600;">Decline Request</a>
        </div>
      </div>
    </div>
  `;

  return sendMailSafe({
    to: params.ownerEmail,
    subject,
    text,
    html,
  });
}

export async function sendBookingDecisionEmailToTenant(params: {
  tenantEmail: string;
  tenantName: string;
  listingTitle: string;
  locality: string;
  city: string;
  decision: "CONFIRMED" | "DECLINED";
  ownerName: string;
  ownerPhone?: string;
  ownerWhatsapp?: string;
}): Promise<SendEmailResult> {
  const baseUrl = getBaseUrl();
  const isConfirmed = params.decision === "CONFIRMED";

  const subject = isConfirmed
    ? `Booking confirmed: ${params.listingTitle} — Side Street`
    : `Booking update: ${params.listingTitle} — Side Street`;

  const text = isConfirmed
    ? [
        `Hello ${params.tenantName},`,
        ``,
        `Great news! ${params.ownerName} has confirmed your booking request for "${params.listingTitle}" (${params.locality}, ${params.city}).`,
        ``,
        `Owner Contact Details:`,
        `Phone: ${params.ownerPhone}`,
        `WhatsApp: ${params.ownerWhatsapp}`,
        ``,
        `Rent and deposit are paid directly between you and the owner via UPI or cash.`,
        `View your booking: ${baseUrl}/dashboard/tenant`,
      ].join("\n")
    : [
        `Hello ${params.tenantName},`,
        ``,
        `Your booking request for "${params.listingTitle}" (${params.locality}, ${params.city}) was declined by the owner.`,
        `You are now free to send a new booking request on Side Street: ${baseUrl}/search`,
      ].join("\n");

  const html = isConfirmed
    ? `
      <div style="font-family: Georgia, serif; background: #F6F2EA; padding: 28px; color: #1C201D;">
        <div style="max-width: 560px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E4DDD0; border-radius: 16px; padding: 28px;">
          <p style="font-family: sans-serif; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #193B32; margin: 0;">Booking Confirmed</p>
          <h1 style="font-size: 24px; font-weight: 500; margin: 10px 0 8px;">Your place is confirmed</h1>
          <p style="font-family: sans-serif; font-size: 14px; line-height: 1.6; color: #5E645D;">
            Hello ${params.tenantName}, <strong>${params.ownerName}</strong> confirmed your booking for <strong>${params.listingTitle}</strong> (${params.locality}, ${params.city}).
          </p>
          <div style="font-family: sans-serif; background: #EEF4F0; border: 1px solid #CDE0D5; border-radius: 12px; padding: 14px 16px; margin: 18px 0;">
            <p style="margin: 0 0 6px; font-size: 12px; font-weight: 700; color: #193B32;">Direct Owner Contact</p>
            <p style="margin: 0; font-size: 14px; color: #1C201D;">Phone: <strong>${params.ownerPhone}</strong></p>
            <p style="margin: 4px 0 0; font-size: 14px; color: #1C201D;">WhatsApp: <strong>${params.ownerWhatsapp}</strong></p>
          </div>
          <p style="font-family: sans-serif; font-size: 12px; color: #767B73;">
            Pay rent and deposit directly to the owner via UPI or cash after inspecting the property.
          </p>
        </div>
      </div>
    `
    : `
      <div style="font-family: Georgia, serif; background: #F6F2EA; padding: 28px; color: #1C201D;">
        <div style="max-width: 560px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E4DDD0; border-radius: 16px; padding: 28px;">
          <p style="font-family: sans-serif; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #767B73; margin: 0;">Booking Update</p>
          <h1 style="font-size: 24px; font-weight: 500; margin: 10px 0 8px;">Request not confirmed</h1>
          <p style="font-family: sans-serif; font-size: 14px; line-height: 1.6; color: #5E645D;">
            Hello ${params.tenantName}, your request for <strong>${params.listingTitle}</strong> was declined. You can now explore and book another listing on Side Street.
          </p>
          <a href="${baseUrl}/search" style="display: inline-block; font-family: sans-serif; background: #193B32; color: #FAF8F4; text-decoration: none; padding: 10px 20px; border-radius: 999px; font-size: 13px; font-weight: 600; margin-top: 10px;">Browse Homes</a>
        </div>
      </div>
    `;

  return sendMailSafe({
    to: params.tenantEmail,
    subject,
    text,
    html,
  });
}
