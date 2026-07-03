const nodemailer = require('nodemailer');

let transporter;

const getTransporter = () => {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
};

/**
 * Sends an email. Failures are logged but never thrown, so a broken SMTP
 * config can never block an order/status-update API call from succeeding.
 */
const sendEmail = async ({ to, subject, html, text }) => {
  try {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.warn('[sendEmail] SMTP not configured, skipping email send:', subject);
      return { skipped: true };
    }

    const info = await getTransporter().sendMail({
      from: process.env.EMAIL_FROM || 'Last Mile Delivery <no-reply@lastmile.com>',
      to,
      subject,
      text: text || undefined,
      html,
    });

    return info;
  } catch (error) {
    console.error('[sendEmail] Failed to send email:', error.message);
    return { error: error.message };
  }
};

module.exports = sendEmail;
