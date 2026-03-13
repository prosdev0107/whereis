const nodemailer = require('nodemailer');

let transporter = null;

/**
 * Initialize the email transporter.
 * Uses SMTP env vars if set, otherwise creates an Ethereal test account.
 * Ethereal captures emails without actually delivering them — perfect for demos.
 */
async function getTransporter() {
  if (transporter) return transporter;

  if (process.env.SMTP_HOST) {
    // Production / real SMTP
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    // Ethereal test account (emails are captured, not delivered)
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log(`[Email] Using Ethereal test account: ${testAccount.user}`);
  }

  return transporter;
}

/**
 * Send a check-in confirmation email.
 * Returns the Ethereal preview URL (if using Ethereal) or null.
 */
async function sendCheckinConfirmation(checkin) {
  const transport = await getTransporter();

  const { email, location_name, country, latitude, longitude, timestamp } = checkin;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #1a1a2e;">🌍 Check-in Confirmed</h2>
      <p>Hi <strong>${email}</strong>,</p>
      <p>Your location has been recorded:</p>
      <table style="border-collapse: collapse; width: 100%; margin: 16px 0;">
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #eee; color: #666;">Location</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: 600;">📍 ${location_name}, ${country}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #eee; color: #666;">Coordinates</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">${latitude.toFixed(4)}, ${longitude.toFixed(4)}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #eee; color: #666;">Timestamp</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">${timestamp}</td>
        </tr>
      </table>
      <p style="color: #888; font-size: 13px;">— Whereis @ Dimagi</p>
    </div>
  `;

  const info = await transport.sendMail({
    from: process.env.SMTP_FROM || '"Whereis @ Dimagi" <whereis@dimagi.com>',
    to: email,
    subject: `Check-in confirmed: ${location_name}, ${country}`,
    html,
  });

  // If using Ethereal, log the preview URL so we can view the email
  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    console.log(`[Email] Preview: ${previewUrl}`);
  }

  return previewUrl || null;
}

module.exports = { sendCheckinConfirmation };
