# IndiaCompanion — Foreign Tourist Travel Management & Service Marketplace

Complete MERN + Socket.IO platform exclusively designed for international tourists visiting India (Delhi, Agra, Jaipur / Golden Triangle & scalable to additional destinations).

## Architecture Overview

- **Backend (`backend/`)**: Node.js, Express, MongoDB + Mongoose, Socket.IO, Zod validation, JWT + HTTP-only cookie auth, AES-256-GCM encryption for sensitive fields (passport numbers), Helmet, CORS, Mongo Sanitize, Rate Limiting, Multer file uploads, Stripe & Razorpay payment adapters.
- **Frontend (`frontend/`)**: React 18, Vite, Tailwind CSS v4 (Deep Navy `#0B1D3A`, Warm White `#FAF8F5`, Sand `#EFE8DC`, Muted Gold `#C59B43`, Playfair Display + Plus Jakarta Sans), React Router, Socket.IO Client, Leaflet Interactive Maps.

## Three Official Main Services (Strictly Enforced)

1. `COMPLETE_TOURIST_PACKAGE` — **Complete Tourist Package** (`Configure Tourist Package`)
2. `PROFESSIONAL_TOURIST_GUIDE` — **Complete Professional Tourist Package** (`Configure Professional Package`)
3. `PREMIUM_LUXURY_EXPERIENCE` — **Premium Luxury Experience** (`Plan Luxury Experience`)

Creation of any 4th main service is blocked on the backend (`403 Forbidden`). All optional add-ons link strictly to one or more of these three official services.

## Environment Configuration (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and configure:
- `MONGODB_URI`: Persistent MongoDB connection string. (In `NODE_ENV=development`, if local MongoDB is unreachable, `backend/src/config/db.js` falls back to `MongoMemoryServer` and seeds initial data automatically; in production, `MONGODB_URI` is strictly required.)
- `JWT_SECRET`, `JWT_REFRESH_SECRET`, `ENCRYPTION_KEY`: Production secrets.
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (recommended for international tourist card payments) and/or `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. When unconfigured in dev/test, explicit Sandbox Test Mode is shown.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`: Email notifications.
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_SMS_FROM`, `TWILIO_WHATSAPP_FROM`: Optional SMS/WhatsApp dispatchers.
- `GOOGLE_MAPS_API_KEY`, `MAPBOX_ACCESS_TOKEN`: Optional Maps API keys (interactive map defaults to OpenStreetMap via Leaflet when unconfigured).

## Database Models (`backend/src/models/`)

- `User`, `Tourist`, `Guide`, `Driver`, `Vehicle`, `Hotel`, `Partner`, `Destination`, `Airport`
- `Service`, `OptionalAddon`, `Booking`, `BookingService`, `BookingAddon`, `ServiceTask`
- `Itinerary`, `Trip`, `DriverLocation`
- `Payment`, `Refund`, `Invoice`
- `Complaint`, `ComplaintMessage`, `EmergencyIncident`
- `Review`, `Notification`, `AuditLog`, `PlatformSetting`

## Running Locally

```bash
# 1. Start Backend (http://localhost:5000)
npm run dev:backend

# 2. Start Frontend (http://localhost:5173)
npm run dev:frontend

# 3. Run Automated Backend Integration Tests
npm run test:backend

# 4. Build Frontend Production Bundle
npm run build:frontend
```

## Seeded Development Accounts (Password: `Password123!`)

- Tourist: `elena.rossi@example.com`
- Admin: `admin@indiacompanion.com`
- Super Admin: `superadmin@indiacompanion.com`
- Operations: `ops@indiacompanion.com`
- Guide: `guide.aarav@indiacompanion.com`
- Driver: `driver.rajesh@indiacompanion.com`
- Customer Support: `support@indiacompanion.com`
- Emergency Support: `emergency@indiacompanion.com`
