# BLE Micro:bit D-Pad (Ionic 8)

An Ionic Angular 8 application that scans for Bluetooth Low Energy peripherals, connects to a BBC micro:bit, and exposes a D-Pad control surface with brightness, power, and sound toggles.

## Features

- 🚀 **BLE scanner** with pull-to-refresh and native status toasts.
- 📡 **Session hand-off** so the selected peripheral is available on the detail screen.
- 🎮 **Directional pad controls** that send micro:bit command payloads.
- 💡 **Device controls** for power, sound, and brightness characteristics.
- ⚙️ Built for the latest Ionic/Angular stack with the modern `@awesome-cordova-plugins/ble` wrapper and Capacitor 7.

## Prerequisites

- Node.js 18 LTS or newer
- Ionic CLI (optional but helpful): `npm install -g @ionic/cli`
- Android Studio / Xcode if you plan to build native apps
- A micro:bit (or other BLE peripheral) advertising the expected service/characteristic UUIDs

## Getting Started

```pwsh
# install dependencies
npm install

# run the web build (browser preview lacks BLE but useful for layout)
npm run start

# lint & unit checks
npm run lint
npm test
```

> ⚠️ Browsers generally block raw BLE scanning. Use `ionic cap run android --livereload` (or iOS equivalent) on a device/emulator for full functionality.

## Native Platform Sync

After adding Cordova/Capacitor plugins (already applied for BLE) or when you update web code:

```pwsh
npx cap sync
```

For Android:

```pwsh
npx cap open android
```

Build and deploy from Android Studio as usual.

## Project Structure Highlights

- `src/app/home/` – Scanner page showing discovered peripherals
- `src/app/detail/` – Connection, toggles, and D-pad commands
- `src/app/services/ble-session.service.ts` – Transfers the selected device between routes
- `src/app/pads/` – Static replica of the D-pad layout

## Notes

- The app expects the micro:bit service UUID `e95d93af-251d-470a-a062-fa1922dfa9a8` with characteristic `e95d5404-251d-470a-a062-fa1922dfa9a8`. Update the constants in `detail.page.ts` if your firmware differs.
- When running on a physical device, ensure Bluetooth permissions are granted. Android 12+ also requires precise location permissions to complete BLE scans.

Happy building! 🎯
