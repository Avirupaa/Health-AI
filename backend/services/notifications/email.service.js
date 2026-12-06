import nodemailer from "nodemailer";

const normalizeUrl = (url) => (url || "").trim().replace(/([^:]\/)\/+/g, "$1");

export const sendEmail = async ({ to, subject, html }) => {
  const brevoApiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.SENDER_EMAIL || process.env.SMTP_USER;

  // Use Brevo HTTPS API in production (Render blocks outbound SMTP ports)
  if (brevoApiKey) {
    if (!senderEmail) {
      throw new Error("SENDER_EMAIL is missing in environment variables");
    }

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": brevoApiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: { name: "Health AI Care", email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        headers: {
          "X-Mailin-custom": "track_clicks:0",
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Brevo API failed (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    console.log(`📧 Email sent via Brevo to ${to}: ${data.messageId}`);
    return data;
  }

  // Fallback to Nodemailer for local development if BREVO_API_KEY is not set
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    throw new Error("BREVO_API_KEY or SMTP_USER/SMTP_PASS is missing");
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user, pass },
  });

  const info = await transporter.sendMail({
    from: `"Health AI Care" <${user}>`,
    to,
    subject,
    html,
  });

  console.log(`📧 Email sent via SMTP to ${to}: ${info.messageId}`);
  return info;
};

export const sendVerificationEmail = async ({ email, name, verifyUrl }) => {
  const cleanVerifyUrl = normalizeUrl(verifyUrl);

  return sendEmail({
    to: email,
    subject: "Health AI — Verify Your Email Address",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px; background-color: #FBEAD6; color: #3a3a2a;">
        <h2 style="color: #6B7556; margin-top: 0;">Verify Your Health AI Account</h2>
        <p>Hi <strong>${name}</strong>,</p>
        <p>Welcome to <strong>Health AI</strong>! Please confirm your email address by clicking the button below. This link expires in <strong>24 hours</strong>:</p>
        <div style="margin: 24px 0; text-align: center;">
          <a href="${cleanVerifyUrl}" style="background-color: #6B7556; color: #FBEAD6; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
            Verify Email
          </a>
        </div>
        <p style="color: #5a5a3a; font-size: 13px;">Or paste this link into your browser:<br/>
          <span style="color: #6B7556; word-break: break-all;">${cleanVerifyUrl}</span>
        </p>
        <p style="color: #94a3b8; font-size: 12px; margin-top: 20px;">If you did not create a Health AI account, you can safely ignore this email.</p>
      </div>
    `,
  });
};

export const sendPasswordResetEmail = async ({ email, name, resetUrl }) => {
  const cleanResetUrl = normalizeUrl(resetUrl);

  return sendEmail({
    to: email,
    subject: "Health AI — Reset Your Password",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px;">
        <h2 style="color: #0f766e;">Password Reset Request</h2>
        <p>Hi <strong>${name}</strong>,</p>
        <p>Click the button below to reset your Health AI password. This link expires in <strong>15 minutes</strong>:</p>
        <div style="margin: 24px 0; text-align: center;">
          <a href="${cleanResetUrl}" style="background-color: #0f766e; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p style="color: #475569; font-size: 13px;">Or paste this link into your browser:<br/>
          <span style="color: #0f766e; word-break: break-all;">${cleanResetUrl}</span>
        </p>
      </div>
    `,
  });
};