# 🌸 Period Tracker App

A beautiful period tracking mobile app built with React + Vite + Capacitor + MongoDB.

---

## 📁 Project Structure

```
period-tracker-app/
├── src/                  ← React frontend
│   ├── PeriodTracker.jsx ← Main app component
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── backend/              ← Node.js + Express API
│   ├── server.js
│   ├── package.json
│   └── .env              ← Your MongoDB URI goes here
├── capacitor.config.ts   ← Capacitor settings
├── vite.config.js        ← Vite settings
└── .env                  ← Frontend API URL

```

---

## 🚀 Setup Instructions

### Step 1 — Backend (MongoDB API)

```powershell
cd backend
npm install
```

Edit `backend/.env` and add your MongoDB password:
```
MONGO_URI=mongodb+srv://kvmohanish_db_user:YOUR_NEW_PASSWORD@cluster0.tteyk9i.mongodb.net/periodtracker
PORT=4000
```

Start the backend:
```powershell
node server.js
```

---

### Step 2 — Frontend (React App)

Find your PC's IP address:
```powershell
ipconfig
# Look for IPv4 Address e.g. 192.168.1.100
```

Edit `.env` in the root folder:
```
VITE_API_URL=http://192.168.1.100:4000/api
```

Install & build:
```powershell
npm install
npm run build
```

---

### Step 3 — Build Android APK with Capacitor

```powershell
npx cap init "Period Tracker" com.periodtracker.app --web-dir dist
npx cap add android
npx cap sync android
npx cap open android
```

In Android Studio:
1. Wait for Gradle sync to finish
2. Plug in phone with USB Debugging ON
3. Press ▶️ Run

---

## 🔧 Prerequisites

- Node.js (nodejs.org)
- Android Studio (developer.android.com/studio)
- Java JDK 17+
- MongoDB Atlas account (mongodb.com/atlas)

---

## 🔒 Security

- NEVER share your `.env` file
- NEVER commit `.env` to Git
- Reset your MongoDB password at atlas.mongodb.com if exposed

---

## Online Hosting With Netlify

This project can run as one hosted Netlify site:

- React frontend is built to `dist/`
- API routes are served by Netlify Functions from `netlify/functions/`
- MongoDB Atlas remains the database

In Netlify, set this environment variable before deploying:

```
MONGO_URI=your_mongodb_atlas_connection_string
```

Build settings:

```
Build command: npm run build
Publish directory: dist
Functions directory: netlify/functions
```

The production frontend uses:

```
VITE_API_URL=/api
```

So the hosted app calls API routes on the same domain, with no local IP address needed.
