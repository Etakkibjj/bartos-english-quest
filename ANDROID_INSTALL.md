# GitHub Pages and Android installation checklist

## Before upload

- [ ] Extract the ZIP.
- [ ] Upload the **contents** of the extracted folder to the repository root.
- [ ] Keep the `icons/` and `screenshots/` folders intact.
- [ ] Confirm that `index.html`, `app.js`, `curriculum.js`, `styles.css`, `manifest.webmanifest`, `service-worker.js` and `.nojekyll` are in the root.

## GitHub Pages

1. Create a public repository named `bartos-english-quest`.
2. Upload the project contents to the default `main` branch.
3. Open **Settings → Pages**.
4. Under Build and deployment, select **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`, then Save.
6. Wait until GitHub Pages reports a successful deployment.
7. Open `https://YOUR-USERNAME.github.io/bartos-english-quest/`.

## Verify these URLs

Replace `YOUR-USERNAME` with the GitHub account name:

- `https://YOUR-USERNAME.github.io/bartos-english-quest/` — app home
- `.../manifest.webmanifest` — JSON manifest
- `.../service-worker.js` — service worker JavaScript
- `.../icons/icon-192.png` — square icon
- `.../icons/icon-512.png` — large icon
- `.../icons/maskable-512.png` — adaptive/maskable icon

## Install on Android

1. Use Chrome on Android and open the HTTPS GitHub Pages URL.
2. Wait for the page to load fully and use the in-app **Install app** button when Chrome exposes the install event.
3. If it does not appear, open Chrome's three-dot menu (⋮) and choose **Install app** or **Add to Home screen** (the exact label depends on Chrome/device version).
4. Confirm the installation. The app should open in a standalone window with its own icon.
5. Open it once while online, navigate through a lesson, then test offline mode.

## PWA notes

- Manifest icons include PNG 192×192 and 512×512 plus maskable variants.
- `start_url`, `scope`, asset paths and service worker registration are relative to the repository path, so the project works on GitHub Pages project sites without hard-coded account or repository names.
- PWA installation UI is controlled by the browser and may vary by device. No website can force Chrome to show an install prompt in every situation.
- Offline app shell is cached at service-worker installation. Browser speech synthesis may require a downloaded English voice and does not necessarily work offline on every Android model.
- Progress is saved in local storage on the same browser/device. Use Family & Teacher Report → Export progress before moving devices or clearing site data.

## PWA vs native Android app

This project is a complete installable **PWA** hosted on HTTPS. It is not an APK/AAB and is not automatically published to Google Play. A signed APK/AAB requires a separate Android packaging and signing workflow, such as Trusted Web Activity or Capacitor.
