# FleetPro (mobile app)

Expo React Native app for **drivers and dispatchers**. It only talks to the existing backend in
`../backend`; it has no server or database of its own. After sign-in the app picks the screens
from the user's permissions, like the web sidebar:

- **Driver** (`trips.viewOwn`): Home, My Trips, Expenses, Alerts, Profile — features below.
- **Dispatcher / manager** (`trips.view` / `trips.viewAll` / `dashboard.dispatch`):
  - Home – dispatch dashboard (trips today, unassigned, assigned, on the road, free vehicles/drivers)
  - Trips – Trip Management: search, status filter, load more; New trip request
  - Schedule – trips starting on a chosen day
  - Fleet – vehicles and drivers with live status, documents, licences, recent trips
  - Trip screen – assign / reassign (only free vehicles & drivers), edit, cancel;
    approve / reject / review & close when the role has `trips.approve`

Demo dispatcher: `dispatcher@fleet.local` / `Demo@12345`.

## Driver features

- Sign in (token kept in the phone's secure storage), change password, sign out
- Home: driver KPIs, active trip, trips waiting to be accepted, upcoming trips
- My Trips with status filters
- Trip screen: accept / reject, start (odometer), pause / resume, complete (odometer),
  journey updates (location, note, delay, issue), call the customer, open the route in Maps
- Expenses: submit against a trip with receipt photos (camera or gallery), see status,
  resubmit returned expenses
- Alerts: live notifications with an unread badge (Socket.IO)

All endpoints are listed in [src/api/index.js](src/api/index.js).

## Run it on your phone (no deploy needed)
1. Start the backend: `cd ../backend && npm run dev`
2. Find your PC's Wi-Fi IP (`ipconfig` → IPv4 Address) and put it in `mobile/.env.local`:
   ```
   EXPO_PUBLIC_API_URL=http://192.168.x.x:5000/api
   ```
   (copy `.env.example` if `.env.local` doesn't exist)
3. `npm install` then `npx expo start`
4. Install **Expo Go** on the phone (same Wi-Fi as the PC) and scan the QR code.

If the phone shows "Cannot reach the server", allow Node.js through Windows Firewall
for private networks, and check the phone can open `http://<PC-IP>:5000/api/health` in its browser.

Demo login (after `npm run seed:demo` in the backend): `driver@fleet.local` / `Demo@12345`.
The driver role needs its permissions granted (`npm run seed:permissions` or Role Management).

## Build an installable app (APK / store)
When the backend is live, set `EXPO_PUBLIC_API_URL=https://your-domain.com/api`, then:
```
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview   # APK to share directly
npx eas-cli@latest build --platform android                     # Play Store bundle
```
Release builds need **HTTPS**: Android and iOS block plain `http://` in production apps.
