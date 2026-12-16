# Google Sheets Lead Sync Setup (`Touriest_leads`)

IndiaCompanion automatically pushes submitted **Plan Your Trip Enquiries** (`/api/catalog/trip-enquiries`) and **Tourist Registrations** (`/api/auth/register` — excluding passwords) to your Google Sheet once configured in `backend/.env`.

> **Security Note:** Never store user passwords in a spreadsheet. Your sheet `Password` column (`C1`) should be renamed to `Phone` so only safe lead contact & itinerary details are recorded.

## Option A — Recommended: 2-Minute Apps Script Webhook (No Google Cloud Console Needed)

1. Open your Google Sheet **Touriest_leads** (`1R4Dh1aj5GhurdDkgNn8A0Bx1o0cA0_NhvYDHCGjcJ7U`).
2. Update Row 1 headers (`A1:N1`) to:
   `Full name | Email address | Phone | Country | Lead ID | Lead Type | Service | Route | Starting Date | Duration | Budget | Accommodation | Special Requirements | Submitted At`
3. Click **Extensions → Apps Script** and paste:

```javascript
const SHARED_SECRET = ''; // Optional: match GOOGLE_SHEETS_WEBHOOK_SECRET in backend/.env

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents || '{}');
    if (SHARED_SECRET && data.secret !== SHARED_SECRET) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'Unauthorized' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(data.sheetTab || 'Sheet1') || ss.getSheets()[0];

    sheet.appendRow([
      data.fullName || '',
      data.email || '',
      data.phone || '',
      data.country || '',
      data.leadId || '',
      data.leadType || '',
      data.service || '',
      data.route || '',
      data.startingDate || '',
      data.tripDuration || '',
      data.budgetPerPerson || '',
      data.accommodationCategory || '',
      data.specialRequirements || '',
      data.submittedAt || new Date().toISOString(),
    ]);

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: err.message })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
```

4. Click **Deploy → New deployment → Type: Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
5. Copy the generated `https://script.google.com/macros/s/.../exec` URL into `backend/.env`:
   ```env
   GOOGLE_SHEETS_WEBHOOK_URL=https://script.google.com/macros/s/YOUR_DEPLOYED_ID/exec
   ```
6. Restart the backend server **outside the sandbox** (with network access) so it can reach Google Apps Script and MongoDB Atlas.

## Option B — Google Cloud Service Account (Sheets v4 API)

Set in `backend/.env` and share the Google Sheet with the Service Account email (Editor):

```env
GOOGLE_SHEET_ID=1R4Dh1aj5GhurdDkgNn8A0Bx1o0cA0_NhvYDHCGjcJ7U
GOOGLE_SHEET_TAB=Sheet1
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-sa@your-project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```
