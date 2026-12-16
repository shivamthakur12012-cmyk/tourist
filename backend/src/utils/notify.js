const nodemailer = require('nodemailer');
const Notification = require('../models/Notification');
const env = require('../config/env');

let mailTransporter = null;

function getTransporter() {
  if (mailTransporter) return mailTransporter;
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    mailTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return mailTransporter;
}

async function sendEmailIfConfigured({ to, subject, html, text }) {
  if (!to) return { sent: false, reason: 'missing_recipient' };
  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, reason: 'smtp_not_configured' };
  }
  try {
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject,
      html,
      text,
    });
    return { sent: true };
  } catch (err) {
    console.error('Email send error:', err.message);
    return { sent: false, reason: err.message };
  }
}

async function sendSmsIfConfigured({ to, body }) {
  if (!to) return { sent: false, reason: 'missing_recipient' };
  if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !env.TWILIO_SMS_FROM) {
    return { sent: false, reason: 'twilio_not_configured' };
  }
  try {
    const auth = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64');
    const params = new URLSearchParams({
      To: to,
      From: env.TWILIO_SMS_FROM,
      Body: body,
    });
    const resp = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      }
    );
    if (!resp.ok) {
      const errText = await resp.text();
      return { sent: false, reason: `twilio_http_${resp.status}: ${errText}` };
    }
    return { sent: true };
  } catch (err) {
    console.error('SMS send error:', err.message);
    return { sent: false, reason: err.message };
  }
}

function getIntegrationStatus() {
  return {
    emailConfigured: Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS),
    smsConfigured: Boolean(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_SMS_FROM),
    whatsappConfigured: Boolean(
      env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_WHATSAPP_FROM
    ),
    stripeConfigured: Boolean(env.STRIPE_SECRET_KEY),
    razorpayConfigured: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
    googleMapsConfigured: Boolean(env.GOOGLE_MAPS_API_KEY),
    mapboxConfigured: Boolean(env.MAPBOX_ACCESS_TOKEN),
    googleSheetsConfigured: Boolean(
      env.GOOGLE_SHEETS_WEBHOOK_URL ||
        (env.GOOGLE_SHEET_ID && env.GOOGLE_SERVICE_ACCOUNT_EMAIL && env.GOOGLE_PRIVATE_KEY)
    ),
    googleSheetId: env.GOOGLE_SHEET_ID || '',
  };
}

async function createAndDispatchNotification({
  io = null,
  userId,
  userEmail = '',
  bookingId = null,
  bookingCode = '',
  title,
  message,
  type = 'system',
  link = '',
  sendEmail = false,
}) {
  if (!userId) return null;
  const channelsSent = ['in_app'];

  const notification = await Notification.create({
    userId,
    bookingId,
    bookingCode,
    title,
    message,
    type,
    channelsSent,
    link,
  });

  if (io) {
    io.to(`user:${String(userId)}`).emit('notification:new', notification);
  }

  if (sendEmail && userEmail) {
    const emailRes = await sendEmailIfConfigured({
      to: userEmail,
      subject: `[IndiaCompanion] ${title}`,
      text: `${message}${bookingCode ? `\nBooking ID: ${bookingCode}` : ''}`,
      html: `<div style="font-family:sans-serif;color:#0B1D3A;">
        <h2>${title}</h2>
        <p>${message}</p>
        ${bookingCode ? `<p><strong>Booking ID:</strong> ${bookingCode}</p>` : ''}
      </div>`,
    });
    if (emailRes.sent) {
      notification.channelsSent.push('email');
      await notification.save();
    }
  }

  return notification;
}

module.exports = {
  createAndDispatchNotification,
  sendEmailIfConfigured,
  sendSmsIfConfigured,
  getIntegrationStatus,
};
