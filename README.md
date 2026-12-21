<div align="center">

<img src="public/icon.svg" alt="Closer app icon" width="84" />

# Closer — Together across the miles 💗

**A cute, free, zero-ads app for long-distance couples** — works on **iPhone** (Add to Home Screen + Web Push), **Android** (native Kotlin/Compose APK + rotating Love Note widget), and **desktop web**.

[![Live App](https://img.shields.io/badge/Live%20App-closer--ldr--app.cloud.run-E56B8A?style=for-the-badge)](https://closer-ldr-app.cloud.run)
[![Android APK](https://img.shields.io/badge/Download-Android%20APK-9B89D9?style=for-the-badge&logo=android&logoColor=white)](https://closer-ldr-app.cloud.run/download/closer-ldr.apk)
[![Release v1.0.0](https://img.shields.io/badge/Release-v1.0.0-34222E?style=for-the-badge)](https://github.com/nighthawkk/closer-ldr/releases/tag/v1.0.0)

<br />

<img src="docs/screenshots/banner-hero.png" alt="Closer hero showcase showing Blush & Cream Light Mode and Midnight Velvet Dark Mode" width="100%" />

</div>

---

## 📱 Get Closer on Your Phone

| Platform | How to Install | Extras Included |
| :--- | :--- | :--- |
| **Android (`.apk`)** | **[Download from closer-ldr-app.cloud.run](https://closer-ldr-app.cloud.run/download/closer-ldr.apk)** *(or [GitHub v1.0.0 mirror](https://github.com/nighthawkk/closer-ldr/raw/main/releases/closer-ldr-android.apk), 7.7 MB)* | Native Jetpack Compose hub + rotating **Closer Love Note** home screen widget |
| **iPhone (iOS 16.4+)** | Open [closer-ldr-app.cloud.run](https://closer-ldr-app.cloud.run) in **Safari → Share → Add to Home Screen** | Fullscreen app icon + native **lock-screen Web Push alerts** (tap the Bell icon once added) |
| **Android / Desktop PWA** | Open in **Chrome / Edge** → **Add to Home screen** / Install | Fullscreen experience + real-time push alerts without installing an `.apk` |

> **No login wall:** Preview every screen immediately without signing in. Only sign in with Google when you're ready to pair with your partner using a 6-character invite code.

---

## 📸 Screenshots & Tour

<p align="center">
  <img src="docs/screenshots/showcase-notes-memories.png" alt="Closer sticky notes, live doodles, and Polaroid Memory Jar" width="100%" />
</p>

<p align="center">
  <img src="docs/screenshots/showcase-games-prompts.png" alt="Closer live mini-games scoreboard and blurred daily prompts in Midnight Velvet Dark Mode" width="100%" />
</p>

<p align="center">
  <img src="docs/screenshots/showcase-phones-push.png" alt="Closer cross-platform iPhone Home Screen, Android APK, and smart Web Push showcase" width="100%" />
</p>

### Individual Screens

| Home (Light) | Home (Dark) | Notes & Doodles |
| :---: | :---: | :---: |
| <img src="docs/screenshots/home-light.png" alt="Home screen in Blush & Cream Light Mode" width="240" /> | <img src="docs/screenshots/home-dark.png" alt="Home screen in Midnight Velvet Dark Mode" width="240" /> | <img src="docs/screenshots/notes-light.png" alt="Live Sticky Notes wall and Doodle tab" width="240" /> |

| Games & Scoreboard (Dark) | Daily Prompts & Milestones | Polaroid Memory Jar |
| :---: | :---: | :---: |
| <img src="docs/screenshots/games-dark.png" alt="Live 2-player games and Scoreboard in Dark Mode" width="240" /> | <img src="docs/screenshots/us-light.png" alt="Daily Couple Prompt with blurred answer lock and milestones" width="240" /> | <img src="docs/screenshots/memories-light.png" alt="Polaroid Memory Jar with pastel frames and washi tape" width="240" /> |

---

## ✨ Features

- **Reunion Countdown Hero (Optional Date)** — Live ticking `DAYS · HRS · MIN · SEC` countdown with a flight progress arc. When the next meetup date isn't fixed yet, leave it blank (or tap **Clear**) for a sweet unbooked state.
- **Our Last Hug Timer** — Live elapsed-time counter (`DAYS AGO · HRS · MIN`) since you last met, complete with a handwritten memory note, inline editor, and one-tap **Hugged Today! 🫂** reset.
- **Draggable Home Cards** — Reorder every Home screen card (*Our Next Hug*, *Our Last Hug*, *Under the Same Sky*, *Thinking of You*, and *Quick Jump*) using smooth GPU `translate3d` drag handles with saved device ordering.
- **Light & Midnight Velvet Dark Mode** — Defaults to warm **Blush & Cream** light mode with a 1-tap Sun/Moon toggle in the header and zero-flash persistence. The Shared Doodle canvas adapts automatically without modifying saved strokes.
- **Smart Web Push Notifications (iOS 16.4+ & Android)** — Real VAPID push alerts for partner joins, pings, sticky notes, mini-game turns, *Would You Rather* reveals, daily prompts, and Polaroids. Includes **2-layer foreground suppression** so banners stay silent whenever Closer is open and visible on screen.
- **Dual Time-Zone Clocks & Mood Bubbles** — Live local clocks for both partners with day/night indicators, editable city/timezone, and mood pills.
- **"Thinking of You" Haptic Pings** — One-tap *Miss You*, *Kiss*, *Warm Hug*, and *Goodnight* nudges with custom whispers, phone vibration, and floating hearts.
- **Live Sticky Notes Wall & Shared Doodle Canvas** — Pastel sticky notes in handwritten `Caveat` font (pin, love reaction, delete own) plus a touch-friendly real-time shared drawing canvas with 6 pastel inks, brush sizes, undo, and clear.
- **Live 2-Player Mini-Games + Scoreboard** — Server-adjudicated *Love Grid (Tic-Tac-Toe)*, *Four Hearts (Connect 4)*, and *Would You Rather* (22 LDR prompts with secret reveal). Includes **Our Scoreboard** with head-to-head counts, filter pills, tug-of-war win bar, win streaks, **Soulmate Sync %**, and **Cupid Bot** solo warm-up mode.
- **Daily Couple Prompt, Milestones & Bucket List** — Daily question with blurred partner answer lock until you respond, anniversary counter, milestones timeline, and categorized watchlist/bucket list.
- **Polaroid Memory Jar** — Tilted pastel Polaroid cards with washi-tape accents, handwritten captions, stickers, and client-side compressed photo uploads.
- **5 Built-In 9:16 Story Cards** — Client-side canvas exports formatted for Instagram Stories & WhatsApp Status: *Our Last Hug*, *Reunion Countdown*, *Live Doodle*, *Would You Rather Match!*, and *Polaroid Memories*.
- **Space & Profile Editor** — Edit your **nickname, city, timezone, space name, reunion label/date, anniversary, and last hug** anytime from the top-right couple pill (`Space & Profile`).
- **Native Android App (`android/`)** — Kotlin + Jetpack Compose hub with 7 quick-jump tiles launching Chrome Custom Tabs against the live app, adaptive overlapping-hearts launcher icon, and a rotating **Closer Love Note** home screen widget.

---

## 🛠️ Project Structure

```text
.
├── src/                    # React 19 + TypeScript + Tailwind v4 frontend
│   ├── components/         # Tabs, draggable cards, modals, admin stats view
│   └── lib/                # Firebase, API client, Web Push, Story Card canvas
├── public/                 # PWA manifest, PNG icons, OG card, sw.js service worker
├── docs/screenshots/       # Showcase banners & live Retina screenshots for README
├── server.js               # Express + Firebase Admin SDK + Web Push (VAPID) API
├── firestore.rules         # Hardened Firestore security rules (couple-scoped)
├── firebase-blueprint.json # Firestore data model schema
├── android/                # Native Kotlin + Jetpack Compose Android app & widget
├── releases/               # Compiled Android APK (v1.0.0)
└── package.json
```

---

## 🚀 Local Development

```bash
bun install
bun run build
npm start
```

### Deploy Firestore Security Rules

```bash
gcloud alpha firebase security-rules release "cloud.firestore/closer-ldr-db" \
  --source=firestore.rules \
  --project="melodic-wares-wskhn" \
  --quiet
```

### Deploy to Google Cloud Run

```bash
gcloud alpha run deploy closer-ldr \
  --project="melodic-wares-wskhn" \
  --source . --no-build --base-image=nodejs22 --run-upload \
  --region="asia-east1" --allow-unauthenticated \
  --max=1 --no-cpu-boost --quiet
```

### Build Native Android Debug APK

```bash
cd android
ANDROID_HOME=/opt/android-sdk gradle assembleDebug --no-daemon
```

The compiled APK is output to `android/app/build/outputs/apk/debug/app-debug.apk`.
