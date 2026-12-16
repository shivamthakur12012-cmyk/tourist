const crypto = require('crypto');
const env = require('../config/env');

let cachedToken = { token: '', expiresAt: 0 };

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function isServiceAccountConfigured() {
  return Boolean(
    env.GOOGLE_SHEET_ID && env.GOOGLE_SERVICE_ACCOUNT_EMAIL && env.GOOGLE_PRIVATE_KEY
  );
}

function isWebhookConfigured() {
  return Boolean(env.GOOGLE_SHEETS_WEBHOOK_URL);
}

function isGoogleSheetsConfigured() {
  return isWebhookConfigured() || isServiceAccountConfigured();
}

async function getServiceAccountAccessToken() {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken.token && cachedToken.expiresAt - 60 > now) {
    return cachedToken.token;
  }

  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      scope: 'https://www.googleapis.com/auth/spreadsheets',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    })
  );

  const unsignedJwt = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsignedJwt);
  const signature = base64UrlEncode(signer.sign(env.GOOGLE_PRIVATE_KEY));
  const assertion = `${unsignedJwt}.${signature}`;

  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  });

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Google OAuth token error (${resp.status}): ${errText.slice(0, 200)}`);
  }

  const json = await resp.json();
  cachedToken = {
    token: json.access_token,
    expiresAt: now + Number(json.expires_in || 3600),
  };
  return cachedToken.token;
}

/**
 * Formats a lead (Trip Enquiry or Tourist Registration) without sensitive secrets/passwords.
 */
function buildLeadRow(lead) {
  return {
    leadId: lead.leadId || '',
    leadType: lead.leadType || 'trip_enquiry',
    fullName: lead.fullName || '',
    email: lead.email || '',
    phone: lead.phone || '',
    country: lead.country || '',
    service: lead.service || '',
    route: lead.route || '',
    startingDate: lead.startingDate || '',
    tripDuration: lead.tripDuration || '',
    budgetPerPerson: lead.budgetPerPerson || '',
    accommodationCategory: lead.accommodationCategory || '',
    interests: Array.isArray(lead.interests) ? lead.interests.join(', ') : lead.interests || '',
    specialRequirements: lead.specialRequirements || '',
    submittedAt: lead.submittedAt || new Date().toISOString(),
  };
}

async function appendViaWebhook(row) {
  const payload = {
    ...row,
    sheetId: env.GOOGLE_SHEET_ID || undefined,
    sheetTab: env.GOOGLE_SHEET_TAB || 'Sheet1',
    secret: env.GOOGLE_SHEETS_WEBHOOK_SECRET || undefined,
  };

  const resp = await fetch(env.GOOGLE_SHEETS_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  const text = await resp.text();
  if (!resp.ok) {
    throw new Error(`Webhook HTTP ${resp.status}: ${text.slice(0, 200)}`);
  }

  // Apps Script often returns JSON `{ ok: true }` or `{ status: 'success' }`
  try {
    const parsed = JSON.parse(text);
    if (parsed && parsed.ok === false) {
      throw new Error(parsed.error || 'Apps Script rejected lead payload');
    }
  } catch (err) {
    if (err.message && !err.message.includes('JSON')) {
      throw err;
    }
  }
}

async function appendViaServiceAccount(row) {
  const token = await getServiceAccountAccessToken();
  const range = encodeURIComponent(`${env.GOOGLE_SHEET_TAB || 'Sheet1'}!A:O`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    env.GOOGLE_SHEET_ID
  )}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

  const values = [
    [
      row.fullName,
      row.email,
      row.phone,
      row.country,
      row.leadId,
      row.leadType,
      row.service,
      row.route,
      row.startingDate,
      row.tripDuration,
      row.budgetPerPerson,
      row.accommodationCategory,
      row.interests,
      row.specialRequirements,
      row.submittedAt,
    ],
  ];

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Google Sheets API HTTP ${resp.status}: ${errText.slice(0, 200)}`);
  }
}

async function syncLeadToGoogleSheets(lead) {
  if (!isGoogleSheetsConfigured()) {
    return { synced: false, status: 'not_configured', reason: 'google_sheets_not_configured' };
  }

  const row = buildLeadRow(lead);
  try {
    if (isWebhookConfigured()) {
      await appendViaWebhook(row);
      return { synced: true, status: 'synced', method: 'webhook' };
    }
    await appendViaServiceAccount(row);
    return { synced: true, status: 'synced', method: 'service_account' };
  } catch (err) {
    console.error('[GoogleSheets] Lead sync failed:', err.message);
    return { synced: false, status: 'failed', reason: err.message };
  }
}

module.exports = {
  isGoogleSheetsConfigured,
  syncLeadToGoogleSheets,
};
