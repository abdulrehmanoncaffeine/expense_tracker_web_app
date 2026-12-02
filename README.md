# Expense Tracker — Offline PWA

A personal expense tracker built to keep track of money without sending financial data to someone else's server. Revolutionary concept, apparently.

Built with React and Vite, this project started as an Expo/React Native application before being migrated into a browser-based Progressive Web App.

## Features

- Track expenses locally on your device.
- Access the app offline after its initial load.
- Install it as a Progressive Web App.
- Export data through JSON backups.
- Restore previously exported JSON backups.
- Export ledger data as CSV.
- No accounts, backend, analytics or cloud synchronization.

## Tech Stack

**Languages & Web Technologies**
- JavaScript
- HTML
- CSS

**Frameworks & Tools**
- React
- Vite
- Progressive Web App (PWA)
- Browser-local storage

## Privacy & Data Storage

- All application data stays in the browser/device profile where the app is installed.
- No backend or cloud synchronization.
- No login or account required.
- No analytics.

Your data stays yours. Quite literally.

## Run Locally

Install the dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

For testing from your phone on the same Wi-Fi, open the Network URL Vite prints, for example:

`http://192.168.1.24:5173/`

## Production Build

```bash
npm run build
npm run preview
```

The production files are emitted to `dist/`.

## Deploy

Upload the **contents of `dist/`** to any static HTTPS host.

The app must be served over HTTPS for normal PWA installation outside localhost.

For Android Chrome, open the deployed HTTPS URL and use Chrome's **Install app** / **Add to Home screen** option.

## Offline Behavior

The service worker caches the app shell and any same-origin assets requested while the app is used.

After the app has loaded successfully once, it can continue opening and functioning without an internet connection.

## Backups & Exports

- **Settings → Export Backup:** Download a JSON backup.
- **Settings → Restore Backup:** Restore that JSON file into the browser's local data store.
- **Ledger:** Export transaction data as CSV.

## Important Migration Note

The old Android/Expo SQLite database is separate from browser storage.

Existing data should be moved through the app's JSON backup/restore mechanism.

## Developer

Built independently by [Abdul Rehman](https://github.com/abdulrehmanoncaffeine).

---

*Because "where did my money go?" isn't a budgeting strategy.*
