# Drivio

Drivio is a peer-to-peer car rental platform that streamlines how renters discover, book, and pay for vehicles across African cities. It offers verified listings, Flutterwave payments with automated refunds, and dedicated portals for both car owners and administrators.

## Tech Stack

- **Frontend (`client/`):** React 19, Vite 7, Tailwind CSS v4, React Router v7, Axios, Motion, Flutterwave React v3
- **Backend (`server/`):** Node.js (ESM), Express 5, Mongoose 9 (MongoDB), JWT, bcrypt, Multer, ImageKit, Flutterwave

## Live Demo Access

Recruiters and reviewers can safely explore the Admin Portal without credentials:

1. Open `/admin/login` on the running app.
2. Click **"Try Demo Admin (Read-Only)"** below the sign-in form.
3. Browse the platform overview stats, pending verification queue (including sample vehicle registration and insurance documents), all listings, and recent bookings.

Demo Admin mode is gated server-side via `ENABLE_DEMO_ADMIN=true` and strictly enforced at the API layer — all `GET` endpoints work normally, while every mutating request (`POST`, `PUT`, `PATCH`, `DELETE`), media upload, password reset, and payment action returns `403 DEMO_READ_ONLY`.

## Local Setup

### 1. Backend (`server/`)

```bash
cd server
cp .env.example .env
# Fill in your MongoDB, JWT, ImageKit, Flutterwave, and Admin variables
npm install
npm run server
```

To optionally pre-seed the sandboxed Demo Admin account and non-sensitive sample pending listings (without touching existing data):

```bash
cd server
node scripts/seedDemoData.js
```

### 2. Frontend (`client/`)

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

## Key Features

- Date-range availability search and secure online car booking
- Flutterwave payment integration with 15-minute booking holds and automatic cancellation refunds
- Owner dashboard for multi-photo listings (up to 6 images), availability toggles, bookings, and monthly revenue
- Admin verification portal for reviewing vehicle registration and insurance documents, all listings, and recent bookings
- JWT authentication with 6-digit OTP password recovery and server-enforced Read-Only Demo Admin mode
