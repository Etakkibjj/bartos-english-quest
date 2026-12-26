# Barto's English Quest — Summer Explorer

A mobile-first, offline-capable Progressive Web App (PWA) for an 11-year-old learner preparing for a bilingual school year.

## Publish with GitHub Pages

1. Create a **public** GitHub repository, for example `bartos-english-quest`.
2. Unzip this project on your computer.
3. Upload **the contents of this folder** to the repository root (not the outer folder and not the ZIP). Keep `icons/` and `screenshots/` as folders.
4. In GitHub, open **Settings → Pages**.
5. Choose **Deploy from a branch**, branch `main`, folder `/ (root)`, then Save.
6. Wait for the Pages deployment to finish. The app URL will be `https://YOUR-USERNAME.github.io/bartos-english-quest/`.
7. Open the URL on Android with Chrome. Use the install button in the app if Chrome provides it, or Chrome menu ⋮ → **Install app** / **Add to Home screen**.

All URLs in the manifest and service worker are relative, so the project works from a GitHub Pages repository subpath without editing the code.

## What is included

- 84 daily missions across 12 themed weeks.
- Daily 10-minute structure: warm-up, vocabulary, reading/science discovery, speaking, challenge.
- English audio using the device's built-in Speech Synthesis voices.
- XP, levels, emerald rewards, streaks, achievements, world map and skill tracker.
- Local progress stored in the browser on this device.
- PWA manifest, 192/512 PNG icons, maskable icons, Apple touch icon and service worker.
- Offline app shell after the first successful online load.
- Family/teacher report and JSON progress export.

## Android installation: important distinction

This is a standards-based **installable PWA**, not an APK. After deployment over HTTPS, supported Android browsers can install it as an app with its own icon and standalone window. A browser decides when and how to show its install prompt; the app also provides manual installation instructions. GitHub Pages does not compile or sign an APK. Publishing a Play Store app or distributing an APK requires an additional Android wrapper/build and signing step (for example, Trusted Web Activity or Capacitor).

## Privacy and safety

- No account, advertising, analytics, external tracking or server-side child profile.
- Progress is stored locally in browser storage.
- No microphone permission is requested; speaking is self-checked and voice is not recorded.
- Speech playback uses browser/device speech synthesis. Availability and offline operation of English voices depend on the Android device's installed voice data.
- Parents should supervise use and keep the device/browser profile consistent to retain local progress.

## Design note

The visual design uses original block-world / voxel-inspired shapes, colours and icons. It does not include official Minecraft logos, characters, textures or other Mojang/Microsoft assets.

## Files

- `index.html` — app shell
- `styles.css` — responsive, high-contrast interface with large readable type
- `curriculum.js` — all 84 missions
- `app.js` — lessons, progress, rewards, audio and installation behaviour
- `manifest.webmanifest` — PWA metadata
- `service-worker.js` — offline cache and update handling
- `icons/` — app icons
- `screenshots/` — install-promotion screenshots
- `PLAN_VERANO.md` — teaching plan and progression
- `ANDROID_INSTALL.md` — deployment and Android installation checklist
