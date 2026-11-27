# Kaizen Fit Gym

A personal gym and body tracker that installs on your phone's home screen and works offline. Your data stays on the phone; nothing is sent to a server.

## What it does

- **Plan:** one routine per weekday, starting from the Kaizen home plan, with no squats on Thursday. There are 73 exercises you can search or filter by muscle, plus your own custom ones. You can load starter plans (Push/Pull/Legs, Upper/Lower, Full body, 5×5), move today's session to another day, and set a backup exercise for when a machine is taken.
- **Train:** weights and reps are filled in from last time. Weight goes up only when every set reaches the top of the rep range; missed reps never add weight. There's a rest timer with beep, vibration or screen flash, record pop-ups, plate maths, warm-up and drop sets, an optional effort column (RPE or RIR), and the screen stays on during a workout.
- **Progress:**
  - estimated 1-rep-max chart for each exercise
  - muscle map (trained in the last 7 days, or not trained recently)
  - weekly volume and a year-long training calendar
  - full history, which you can edit or add past workouts to; records are recalculated after edits
- **Body:** weight chart with goal line and weekly trend, measurements, and progress photos with a before/after slider. Photos stay on the phone, and location data is removed when you add them.
- **Data:** export a backup (`.json`, optionally with photos), export a spreadsheet (`.csv`), and import workouts from Strong or Hevy.

- **Sign-in:** a 4–6 digit PIN on a keypad. The PIN also encrypts all workouts, body data and photos on the device (PBKDF2-SHA256 with 250k rounds → AES-GCM-256), so they can't be read without it. Five wrong tries pause sign-in, with a longer wait each time. It locks automatically after the app has been in the background for a while (1 minute to 1 hour, or never), and there's a Lock button and Change PIN in Settings. **Forgot PIN = the data can't be recovered.** Restore from a backup instead.

The app doesn't set calorie or protein targets. Take those from your trainer.

## Install on a phone

Open the site link on the phone, then:
- **Android (Chrome):** menu ⋮ → *Install app* (or *Add to Home screen*).
- **iPhone (Safari):** Share → *Add to Home Screen*.

> Each phone or browser keeps its own data. Use **Settings → Export backup** regularly, and **Import** to move to a new phone.

## Run locally

```bash
node dev/serve.cjs   # http://localhost:5197
node dev/test.cjs    # logic tests
```

There's no build step: `index.html`, `core.js` (logic) and `app.js` (screens) are served as they are. When you deploy an update, change `CACHE` in `sw.js` so installed phones pick up the new version.

Inspired by the open-source [openGym](https://github.com/DuarteSantos8/openGym) project; no openGym code is used.

The anatomical body map shapes in `body-map.js` come from [react-muscle-highlighter](https://github.com/soroojshehryar/react-muscle-highlighter) (MIT License, © 2024 My Muscle Contributors).
