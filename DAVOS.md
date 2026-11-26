# Davos meetings

The **Meetings** tab shows each delegate the meetings with ministers that the
AP Globale Davos team has set up for them at the WEF Annual Meeting (18–22 Jan 2027).

- `/#/meetings`: delegate view. Sign in with email + access code. A delegate only ever gets their own meetings.
- `/#/meetings/<id>`: one meeting: both clocks (Davos CET and the phone's own zone), map link, agenda, briefing, delegation, contact, "Add to calendar" (.ics).
- `/#/davos-admin`: AP Globale team view (separate passcode): every meeting, delegates with their access codes, ministers, double-booking and sheet-error checks, CSV export. It's read-only, because the sheet is where edits happen.

Until a Google Sheet is connected, the app serves **sample data** (fictional
people) from `api/_lib/sample-data.js`.

| Local demo | |
|---|---|
| Delegate | `demo@apglobale.test` / `DAVOS-2027` |
| Admin passcode | `admin-demo` (only works locally or with `DAVOS_DEMO_MODE=1`) |

## Running locally

```
npm run dev        # node dev-server.mjs 8080  (static app + /api)
```

`server.ps1` still serves the static files, but it can't run the API, so the Meetings tab needs the Node dev server.

## How it works

- `api/davos/*.js` are Vercel Functions. `login` checks email + access code and returns a signed session token (HMAC, 21 days).
  `meetings` returns only that person's meetings, without other delegates' emails or codes.
  If you change someone's access code in the sheet, every session they have stops working.
- The server re-reads the sheet at most every 30 s. While the app is open it polls every 60 s and whenever it returns to the foreground,
  so an edit reaches phones within about 1.5 minutes.
- The app keeps the last copy on the phone for offline use and shows "Offline · saved at …" when it can't connect.
- Changes (new, time/place/status changed, cancelled, removed) get a "New"/"Updated" tag, a dot on the tab, and a
  phone notification if the delegate turned on alerts.
  **Limitation:** these notifications fire only while the app is open or in the background tab. Notifying a phone whose app is fully
  closed needs Web Push (VAPID keys, saving subscriptions, a scheduled job that compares sheet versions). That is not built yet.

## Google Sheet layout

One spreadsheet with three tabs. Row 1 holds the headers (case and spacing don't matter).

**Ministers**: `ID | Name | Title | Country | Ministry | Photo URL`

**Requesters**: `ID | Name | Email | Organisation | Access Code`

**Meetings**: `ID | Minister IDs | Requester IDs | Start | End | Venue | Room | Address | Map URL | Topic | Agenda | Briefing | Contact Name | Contact Phone | Contact Email | Status | Updated At`

- `Start` / `End`: Davos local time, written as `2027-01-19 10:00`.
- `Minister IDs` / `Requester IDs`: comma-separated IDs, for example `MIN03, MIN07` or `REQ001, REQ014, …` (about 10 per meeting).
- `Status`: `confirmed`, `pending` or `cancelled` (anything else counts as pending).
- `Map URL` is optional. Without it, the app links to Google Maps using the venue and address.
- Rows with bad times, or IDs that don't exist, are listed under "Sheet problems" in the admin panel.

## Vercel settings (environment variables)

| Variable | Needed | What it is |
|---|---|---|
| `DAVOS_SESSION_SECRET` | yes | Long random string used to sign sessions. |
| `DAVOS_ADMIN_PASSCODE` | yes | Passcode for `/#/davos-admin`. |
| `GOOGLE_SHEET_ID` | for live data | The ID in the sheet URL (`/d/<ID>/edit`). |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | for live data | The service-account key JSON. Share the sheet with that account's email as **Viewer**. |
| `DAVOS_DEMO_MODE` | optional | `1` = allow the built-in demo secret and passcode on a deployed review build. Don't set it in production. |

Without the first two (and without demo mode), a deployed build answers "not configured" rather than running insecurely.
