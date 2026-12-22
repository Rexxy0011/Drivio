# Drivio

I built Drivio because renting a car across African cities still means dealership counters, endless paperwork, and surprise fees.
I wanted a peer-to-peer rental platform where hosts verify once, renters book in minutes, and everything from payments to admin approvals works end to end.

Live demo: https://drivio-one.vercel.app  
Admin demo (1-click Read-Only): https://drivio-one.vercel.app/admin/login

## What it does
- search cars by country, city, and live pick-up/return date availability
- browse multi-photo vehicle galleries with upfront daily totals
- book and pay via Flutterwave with 15-minute holds and auto-refunds on owner cancellation
- switch any account to a host to upload up to 6 photos plus registration and insurance docs
- manage listings, toggle availability, and track bookings and monthly revenue from the owner dashboard
- review pending vehicles, registration/insurance documents, all listings, and bookings in the admin portal
- explore the admin portal safely with 1-click Read-Only Demo Admin mode (enforced at the API layer)
- recover accounts with a 6-digit OTP forgot-password flow

## Stack
React, Vite, Tailwind, Node, Express, MongoDB, ImageKit, Flutterwave

## Running it locally
```bash
# backend
cd server
npm install
cp .env.example .env
npm run server

# frontend (in a new terminal)
cd client
npm install
cp .env.example .env
npm run dev
```

You will need your own API keys in `server/.env` and `client/.env`. Check each `.env.example` for the full list.

Built by Rex.
