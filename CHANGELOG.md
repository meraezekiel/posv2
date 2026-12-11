# Changelog

History of what has been built, so a later session can pick up where the last one stopped.
Newest first. Dates are when the work was done.

## 2026-12-10 / 11 — Cash out, audit trail, light and dark mode

Branch `feature/cash-out-integrity`, PR #1. Run the three new Supabase migrations in order:
`20261210120000_cash_outs`, `20261210140000_cash_out_integrity`,
`20261211090000_cash_out_current_matches_trail`.

### Added

- **Cash out from Sell.** An owner-only button opens the PIN, then the form (the same flow as
  End of Day). A chip on Sell shows today's total and opens Sell's own Cash out history.
  Reports shows today's cash out and the full history by day, voided entries marked.
- **Audit trail for every cash out.** Each step (recorded, edited, voided) keeps who and when.
  An edit needs the owner PIN and a reason and keeps the original; a void needs the PIN again.
  Everyone can see cash outs and their trail; only the owner can change today's.
- **`cash_outs` table and a dashboard Cash out page.** Add and update only, no delete. The server
  refuses a row whose amount, time, reason, note or status doesn't match its trail, keeps who
  and when fixed, keeps a void final, and stamps when it received each step. Every refusal
  says "audit trail", so the phone reports it instead of retrying.
- **Sync gaps are shown, not hidden.** A cash out that hasn't reached the dashboard is counted on
  Settings, Reports and the history screen, offline or refused, and the count clears on
  sign-out. Cash outs upload first and after 0.8 s. The phone sends its cash out ids, so the
  dashboard checks each one arrived and flags a phone clock that is ahead or a step that
  arrived hours late.
- **Amount read-back.** "Take out ₱X?" before saving, with an extra warning at ₱10,000 or more,
  or over what the drawer should hold. A double tap or identical entry within 3 s is kept once.
- **Light and dark mode** in the web dashboard's colours. The app follows the phone's setting
  and switches live. Screens read colours through `useColors` / `makeStyles`
  (`src/theme/theme.ts`); palettes are in `src/theme/tokens.ts`.
- **Unique barcodes.** The product form blocks a duplicate and names the product that has it;
  Generate makes a new one.
- `.env.example` for the Supabase and dashboard settings.

### Fixed

- Each sale stacked another Sell screen; new sale now goes back to the existing one.
- Cash outs are rounded to centavos.
- Wrong owner-PIN tries and the 30-second lock now survive cancelling the PIN sheet.
- Reports could get stuck on Cash out history; it now always has its overview underneath.
- Dashboard cash out pages are ordered by time and id, so pages can't repeat or skip rows.
- The package.json shortcuts moved to `scripts/*.cmd`: changing package.json scripts changes the
  EAS runtime version, and installed APKs then ignore updates.

### Checked

Tested on the P80 in Expo Go and on the dashboard side by side with a test account: the server
refusing tampered rows, a refused edit shown on the phone while later cash outs still sync,
the per-id dashboard check, and the warning clearing on sign-out. Not tested on the device: the
warning while offline (needs the P80 on USB to turn Wi-Fi off), pages past 1,000 rows. Expo Go
keeps the status bar strip black, so its light-mode colour needs a real build to check.

## 2026-09-19 — Images, persistence, VAT fix

### Added

- **Local persistence** (`src/store/persistence.ts`). The whole POS state is kept as one JSON
  blob in AsyncStorage under `posv2:state:v1`, written 400 ms after any change. The store
  hydrates on launch and the root layout holds a blank screen until fonts *and* saved data are
  ready, so a returning user never sees setup flash past.
  - Persisted: setup completion, store profile, VAT setting, owner PIN, products and stock,
    sales history, sale numbering, categories, held sales, printer/scanner settings, users,
    the day's cash count and closed state, and the in-progress cart.
  - Not persisted on purpose: being signed in (the PIN screen greets every launch) and
    half-typed payment amounts.
- **Photos for products and the store logo** (`src/components/ImageField`). Tapping the Logo box
  in setup step 2, or the Photo box on a product, opens a sheet with Take a photo / Choose from
  gallery / Remove. Picked images are copied into app storage (`src/domain/images.ts`) because
  Android clears its cache and a referenced file would later show as a blank box. Product photos
  appear as the thumbnail in the product list and on the product detail page.
- **"Start fresh · erase this phone"** in Settings → Backup and restore. Persistence made the
  seed data permanent, so there had to be a way back to first-run setup. Behind a confirmation.

### Fixed

- **"No VAT" could not be selected during setup.** `vatEnabled` was read inside the store's
  context `useMemo` but missing from its dependency array, so the tap updated state that no
  screen ever re-rendered with. The same class of bug would be caught by
  `react-hooks/exhaustive-deps`, which does not run here — see Known gaps.
- Split payments did not reach the drawer count: the cash half was captured from a stale
  closure, so end-of-day under-counted. Split amounts also now reset between sales.

## 2026-09-18 — Remaining flows (handoff 3)

Built from `Mobile POS Prototype.dc.html` (third export).

### Added

- **Onboarding**, six steps: welcome, store details (gated on a name), currency and VAT, owner
  PIN typed twice with a mismatch warning, camera permission with allow/deny states, first
  products.
- **Login / cashier select** with the PIN pad and a 30-second lockout after five wrong tries.
- **Product detail**: price, cost and margin, barcode, on-hand / sold / alert tiles, stock
  movement history, and delete behind a confirmation.
- **Categories**: add, rename, reorder.
- **Held sales**: Hold on the cart parks it, Resume restores it, Discard asks first.
- **Cart line sheet**: override a line's price, quick −5/−10/−20% discounts, remove the line.
- **Split payment**: part cash, part GCash, with "Put the rest on GCash" and a covered check.
- **Settings sub-pages**: printer (search, pair, paper width, auto-print, test page), scanner
  (beep, vibrate, scan mode, pair), users (deactivate/reactivate, add a cashier), backup.
- Shared **confirmation dialog** and **busy overlay**.

### Fixed

- The More tab was dead: its folder had no `_layout`, so the tab's route name did not match and
  navigation threw.
- Reason chips overflowed off-screen instead of wrapping.

## 2026-09-18 — Phase 2 (handoff 2)

### Added

- **Sales history** grouped by day, method filters, status badges, struck-through voided totals.
- **Sale detail** with reprint/share, and **void** / **refund** behind an owner-PIN sheet
  (demo PIN 1234, five tries then a 30-second lockout). Same-day-only void rule.
- **Refund**: pick items (partial or full), reason, stock goes back, sale marked partly refunded.
- **Inventory**: all / low / out filters, stock-in and adjustment with reasons and negatives.
- **Reports**: range chips, range total, sales/average/profit tiles with a "% of sales costed"
  note, best sellers, payment split, low-stock list.
- **End of day**: starting cash, today's cash sales, expected vs counted, over/short, close day.
- **More**: user card, store / hardware / data groups.
- **Cashier role**: Switch in More flips owner/cashier — voids, refunds and profit disappear.
- Completing a sale now writes it into history and takes the stock off the shelf.

### Fixed

- Toast crashed the app (animated style on a plain `View`).
- The Products tab reopened a stale quick-add form; that form now lives in the Sell stack.

## 2026-09-16 — Part 1 (handoff 1)

Expo SDK 57 app scaffolded and the first prototype built: Sell (live camera, reticle, torch and
scan-mode chips, cart, sticky charge bar), unknown-barcode quick add, Payment (cash pad, GCash,
Utang), Receipt, Products list and the add/edit form, and the five-tab bar. Design tokens taken
from the Nocturne export.

## Known gaps

Rechecked 2026-12-11.

- **Real barcode scanning is unverified.** The scanner is wired to expo-camera
  (EAN-13/8, UPC, Code128, QR, 1.5 s duplicate guard, torch), but every test used the
  tap-to-simulate path — no physical barcode has been scanned yet.
- **Store profile and Tax and currency in More reopen onboarding** (the prototype's own
  behaviour), so editing them means stepping through setup again.
- **The app has no automated tests.** Checks are `npx tsc --noEmit`, `npm run lint` (compare
  the problem count before and after) and driving the phone over adb. The dashboard has vitest.
- Sales history is one JSON blob; fine for a sari-sari store's volume, but SQLite is the move if
  it ever grows to tens of thousands of sales.
- Done since the September list: receipts print and share through the phone's print service
  with the store logo, restore from a backup works, products carry a category with real
  counts, and eslint is installed.

## Conventions

- `FILE_STRUCTURE.md` is mandatory: every component lives in
  `ComponentName/implementation/ComponentName.tsx` with a `useComponentNameHandler.ts`, extra
  hooks under `implementation/handler/`, and child components nested in their parent's folder.
  Route files in `src/app` stay thin and just render the component.
- `AGENTS.md`: read the versioned Expo docs (https://docs.expo.dev/versions/v57.0.0/) before
  writing code against an SDK module.
- Run on the phone with `adb reverse tcp:8081 tcp:8081` and
  `NODE_OPTIONS=--dns-result-order=ipv4first npx expo start --localhost`; Metro otherwise binds
  to IPv6 only and Expo Go cannot reach it.
