# Offline POS

A point-of-sale app for small shops that works fully offline on a phone. The owner sells, tracks stock and closes the day on the phone; when the phone is online, sales and products sync to Supabase so the owner can check the business from a web dashboard.

Built with **Expo / React Native** (TypeScript) for the app and **React + Vite** for the owner dashboard.

## Features

**Selling**
- Product grid with search, categories and barcode / QR scanning with the phone camera
- Cart with per-line price override and quick discounts, hold and resume sales
- Cash, GCash (with reference number) and split payments
- Partial refunds and an oversell guard
- Printable receipts through the phone's print service, including paired Bluetooth thermal printers (via a print-service app such as RawBT)

**Stock and customers**
- Products with photos, cost, price and margin, low-stock alerts and a stock movement history
- Utang (credit) tabs per customer

**Day close and reports**
- End-of-day cash count: start with the cash left in the drawer, record cash the owner takes out, and give a reason when the drawer is short or over
- Past days list, sales reports with custom date ranges and CSV export

**Shop setup**
- Six-step onboarding: store details, currency and VAT, owner PIN, camera permission, first products
- Cashier accounts with PIN sign-in and a lockout after five wrong tries
- Backup and restore to a file, and "start fresh" to erase the phone

**Offline first, cloud optional**
- The whole app state is saved on the phone (AsyncStorage), so it works with no signal
- Cloud sync sends only what changed since the last sync to Supabase (Postgres with row level security), with a sync status icon
- Owner dashboard (`dashboard/`): sales overview with charts and ranges, sales list and sale details, password reset
- Over-the-air updates with EAS Update; APK builds with EAS Build

## Stack

| Part | Tech |
|---|---|
| Mobile app | Expo, React Native, Expo Router, TypeScript, Reanimated, AsyncStorage, expo-camera, expo-print |
| Cloud | Supabase (Postgres, Auth, row level security) |
| Owner dashboard | React, Vite, React Router, Recharts, Vitest |
| Builds | EAS Build (APK), EAS Update |

## Project layout

```
src/
  app/          screens (Expo Router): sell, sales, products, reports, more, login, onboarding
  components/   one folder per component: implementation/ + a use…Handler hook
  domain/       business logic: sales, stock, receipts, day close, cash-out, backup, CSV
  cloud/        Supabase client and sync
  store/        app state and on-device persistence
dashboard/      owner web dashboard (Vite)
supabase/       database migrations
```

## Run it

```bash
npm install
npx expo start          # open in Expo Go, an emulator or a dev build
npm run typecheck
npm run build:apk       # Android APK through EAS Build
```

Cloud sync is optional. To turn it on, create a Supabase project, apply `supabase/migrations`, and set the Supabase URL and anon key for the app and the dashboard.

```bash
cd dashboard && npm install && npm run dev
```

