# POS System

A Point of Sale prototype for retail shops, restaurants and cafés, built with React Native, Expo (SDK 58), TypeScript and Expo Router. It runs on Android, iOS, tablets and the web.

**Prototype status:** everything runs on local mock data. There is no backend, database, authentication or real payment processing yet. Card, QR and bank-transfer payments are simulated, and refunds/voids only change the mock record.

## Getting started

```bash
npm install
npm start          # start the dev server, then scan the QR code with Expo Go
```

| Command              | What it does                                         |
| -------------------- | ---------------------------------------------------- |
| `npm run web`        | Open in a web browser                                |
| `npm run android`    | Open on an Android device or emulator                |
| `npm run ios`        | Open on an iOS simulator (macOS only)                |
| `npm run typecheck`  | TypeScript validation (`tsc --noEmit`)               |
| `npm run lint`       | ESLint with the Expo config                          |
| `npm run test:logic` | Money, order, store and report logic tests (via tsx) |
| `npm run doctor`     | Expo Doctor compatibility checks                     |

Add packages with `npx expo install <package>` so versions match the Expo SDK.

## Modules

Dashboard · Point of Sale · Transactions · Products · Categories · Inventory · Customers · Employees · Reports · Settings

- **Tablet landscape and desktop:** collapsible sidebar; the POS shows the catalogue and the current order side by side.
- **Phones (< 768 px):** bottom navigation (Home, Sell, Sales, Products, More); the POS shows the catalogue with a cart summary bar that opens a dedicated cart and checkout screen.

## Money

All amounts are stored as integer sen (BND 12.50 is `1250`). Percentages are basis points (10% is `1000`). Formatting and parsing live in `src/utils/money.ts`; order totals (discount, then optional tax) in `src/utils/order.ts`. Floating-point maths is never used for money.

## Project structure

```
src/
  app/          Expo Router routes. Thin files that re-export feature screens.
  components/
    ui/         Design system: AppText, Button, Card, Badge, Input, Select, AppModal, ConfirmDialog, DataTable, Toast, ...
    charts/     View-based bar, ranked and segment charts (no native SVG dependency)
    layout/     AppShell, Sidebar, BottomNav, Screen, goToModule
  features/     One folder per module: screens, modals and feature hooks
  constants/    Theme tokens, navigation config, labels and permissions
  hooks/        Responsive layout helpers
  store/        App state: pure reducer (reducer.ts) + React context and action creators
  data/         Centralised mock data (catalogue, people, generated 90-day sales history, settings)
  types/        Shared TypeScript types
  utils/        Money, order, date, report and id helpers (pure, unit-tested)
  services/     Reserved for future API integration
scripts/
  test-logic.ts Logic tests for utils and store
```

Import from `src` with the `@/` alias, for example `import { Colors } from '@/constants/theme'`.

## Next steps (not implemented)

Backend/MySQL integration in `src/services`, authentication and server-side permissions, real payment gateways, printer and barcode-scanner hardware, product photo uploads, dark mode and Bahasa Melayu translations.
