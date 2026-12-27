# Period Tracker

React, Vite and Capacitor prototype for recording period dates, flow, symptoms and mood, with calendar-based estimates.

## Run locally
Requires Node.js 24.
```sh
npm ci
npm run dev
```
Open the displayed Vite URL. No backend, database or credentials are needed. `npm run build` builds the static website.

## Data & health information
The app stores records only in local storage on this device. No remote database is contacted by the current UI; the old public Netlify endpoint returns 410. Use fictional demo records only. Browser storage is not encrypted and can be erased via browser site-data settings. The legacy Express/MongoDB example in `backend/` is retained for local development only, not an authenticated production service. Do not deploy it with personal records.

Calendar predictions are approximate, not medical advice, and should not be used for contraception or fertility decisions.

## Verify
```sh
npm run build
npm run lint
node --test tests/*.test.js
```
