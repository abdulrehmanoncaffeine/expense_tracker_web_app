# Expense Tracker — Offline PWA

A private, offline expense tracker migrated from the original Expo/React Native app.

## What it is

- React + Vite
- Browser-local data storage
- Installable PWA
- Offline after the app has been loaded once
- No backend
- No login
- No analytics
- No cloud sync

Your data stays in the browser/device profile where the app is installed.

## Run locally

```bash
npm install
npm run dev
```

For testing from your phone on the same Wi-Fi:

```bash
npm run dev
```

Then open the Network URL Vite prints, for example:

`http://192.168.1.24:5173/`

## Production build

```bash
npm run build
npm run preview
```

The production files are emitted to `dist/`.

## Deploy

Upload the **contents of `dist/`** to any static HTTPS host. The app must be served over HTTPS for normal PWA installation outside localhost.

For Android Chrome, open the deployed HTTPS URL and use Chrome's **Install app** / **Add to Home screen** option.

## Offline behavior

The service worker caches the app shell and any same-origin assets requested while the app is used. After the app has loaded successfully once, it can continue opening and functioning without an internet connection.

## Backups

Use Settings → Export Backup to download a JSON backup.

Use Settings → Restore Backup to restore that JSON file into the browser's local data store.

The Ledger screen can export CSV.

## Important migration note

The old Android/Expo SQLite database is separate from browser storage. Existing data should be moved through the app's JSON backup/restore mechanism.
