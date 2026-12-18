# Closer — Together across the miles 💗

A cute, elegant, real-time app for long-distance couples — available as both a **mobile-first live PWA** and a **native Kotlin + Jetpack Compose Android app** with a home screen love note widget.

**Live App:** [https://closer-ldr-app.cloud.run](https://closer-ldr-app.cloud.run)

## 📱 Download Android App (APK)

➡️ **[Download closer-ldr-android.apk (7.7 MB)](https://github.com/nighthawkk/closer-ldr/raw/main/releases/closer-ldr-android.apk)** · [View v1.0.0 Release Notes](https://github.com/nighthawkk/closer-ldr/releases/tag/v1.0.0)

Install on Android 8.0+ (allow *"Install unknown apps"* if prompted) — includes a native Jetpack Compose hub, Chrome Custom Tabs pointing to the live app, and a rotating **Closer Love Note** home screen widget.

Or open [https://closer-ldr-app.cloud.run](https://closer-ldr-app.cloud.run) in Chrome on Android and tap **⋮ → Add to Home screen** to install it as a fullscreen PWA.

---

## ✨ Features

- **Reunion Countdown Hero (Optional Date)** — Live ticking `DAYS · HRS · MIN · SEC` countdown with a cute flight progress arc. If the next meetup date isn't fixed yet, leave it blank (or tap **Clear**) to show a sweet *"Next meetup not booked yet — soon, my love ✨"* card.
- **Our Last Hug Card** — Live ticking elapsed-time counter (`DAYS AGO · HRS · MIN`) since your last meetup, complete with a handwritten memory note, inline editor, and a one-tap **Hugged Today! 🫂** button.
- **Draggable Home Cards** — Reorder any Home screen card (*Our Next Hug*, *Our Last Hug*, *Under the Same Sky*, *Thinking of You*, and *Quick Jump*) with smooth touch/mouse drag handles, haptic feedback, and saved device ordering.
- **Dual Time-Zone Clocks & Mood Bubbles** — Live local clocks for both partners with day/night indicators, editable city/timezone, and live mood pills.
- **"Thinking of You" Haptic Pings** — One-tap *Miss You*, *Kiss*, *Warm Hug*, and *Goodnight* nudges with custom whispers, phone vibration, and floating heart animations.
- **Couple Pairing & Invite Codes** — Sign in with Google and link two phones using a 6-character invite code.
- **Live Sticky Notes Wall & Shared Doodle Canvas** — Pastel sticky notes in handwritten `Caveat` font (pin, love reaction, delete own) plus a touch-friendly real-time shared drawing canvas with 6 pastel inks, brush sizes, undo, and clear.
- **Live 2-Player Mini-Games** — Server-adjudicated *Love Grid (Tic-Tac-Toe)*, *Four Hearts (Connect 4)*, and *Would You Rather* (22 LDR prompts with secret reveal). Plays live with your partner or against **Cupid Bot** while waiting to pair.
- **Daily Couple Prompt, Milestones & Bucket List** — Daily question with blurred partner answer lock until you respond, anniversary counter, milestones timeline, and categorized watchlist/bucket list.
- **Polaroid Memory Jar** — Slightly tilted pastel Polaroid cards with washi-tape accents, handwritten captions, stickers, and client-side compressed photo uploads.
- **Native Android App (`android/`)** — Kotlin + Jetpack Compose hub screen with 7 quick-jump tiles launching Chrome Custom Tabs against the live app, adaptive overlapping-hearts launcher icon, and a rotating **Closer Love Note** home screen widget.

---

## 🛠️ Project Structure

```text
.
├── src/                    # React 19 + TypeScript + Tailwind v4 frontend
├── public/                 # PWA manifest & icon
├── server.js               # Express + Firebase Admin SDK API (pairing, games, daily prompts)
├── firestore.rules         # Hardened Firestore security rules (couple-scoped)
├── firebase-blueprint.json # Firestore data model schema
├── android/                # Native Kotlin + Jetpack Compose Android app & widget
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
