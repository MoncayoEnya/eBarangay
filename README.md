# eBarangay Resident Mobile App (Expo)

Companion to the eBarangay admin web app. Residents can register, request barangay
documents, file incident reports, track status live, and read announcements/events.
It uses the **same Firebase project**, so officials see everything in the admin dashboard.

## Run it (no VS Code needed to *view* it)
1. Install **Expo Go** on your phone (App Store / Play Store).
2. On a computer with Node 20+: `npm install --legacy-peer-deps` then `npx expo start`
3. Scan the QR code with Expo Go (phone and computer on the same Wi-Fi; use `npx expo start --tunnel` if not).

Any editor works (or none) — you only need a terminal to start the dev server.

## How it connects to the admin app
| Resident action | Firestore | Admin screen |
|---|---|---|
| Register | `users/{uid}` with `role: "resident"`, `isActive: true` | Settings → Users |
| Request document | `documents` (same schema, status `Pending`) | Documents |
| File report | `incidents` (same schema, status `Open`) | Incidents |
| Announcements / events | read-only from `announcements`, `events` | — |

Mobile requests carry `source: "resident-mobile"`. Status changes made by officials appear live on the phone.

## Before real use — IMPORTANT
1. **Publish `firestore.rules.suggested`** (Firebase Console → Firestore → Rules). Your current rule lets any signed-in
   user read/write everything, which would expose all records to residents. The suggested rules limit residents to their own requests/reports.
   Check the admin app still works for your officials after publishing (they need `role` ≠ `resident` in `users`).
2. Edit `src/config.ts`: barangay name, hotline, puroks.
3. Resident accounts are active immediately (`verified: false`). If you want officials to approve first, set `isActive: false` in `src/auth.tsx` register() and activate in the admin Settings.
4. Request IDs from the phone look like `DC-2026-1234567` (time-based) so they never collide with the admin's sequence.

## Structure
`app/` screens (expo-router) · `src/auth.tsx` login/register · `src/services.ts` Firestore · `src/config.ts` document types & puroks

## Added features
- **Verification:** new residents show as *Pending* until an official taps **Verify resident** (admin patch in `admin-patches/`). The phone updates live.
- **Photo evidence** (up to 3) on incident reports, shown in the admin Incidents view.
- **Request for a family member** (name + relationship); payment account banner (fill `PAYMENT_ACCOUNTS` in `src/config.ts`).
- **Date/time pickers**, **duplicate-registration guard** (same name + birth date), **urgent-notice banner**.
- **Status alerts:** when an official changes a request/report, the phone shows an alert and a tab badge (while the app is open).
- Barangay logo as the app icon.

## Not included (needs more from you)
Remote push notifications when the app is closed (needs a development build + a server/Cloud Function to send them),
GCash/Maya automatic payment checking, health/welfare/waste modules, Filipino/Cebuano translation.

## Signed PDF for residents
When an official approves a request in the admin app (draws the signature, enters control no.), the signed document is saved on the request.
The resident then sees **Download signed PDF** on that request and can save, print or send it. Requires the admin patch (`admin-patches/`, incl. `npm install qrcode-generator` in the admin project).

## Services tab (emergency, health, welfare)
- **Emergency / SOS:** files a High-severity incident (category "Emergency SOS") with GPS, so it shows at once in admin Incidents. Also lists active DRRM alerts and evacuation centers.
- **Health:** books into `health_appointments` (admin Health Services → Appointments); shows the resident's immunization records.
- **Social welfare:** residents apply to active programs; applications are saved as `Pending` in `welfare_beneficiaries`.
Remember to publish the updated `firestore.rules.suggested`.

## Live features
- **Messages:** chat with officials inside every request and report (officials reply from the admin popup).
- **Timeline:** every step with time, plus the steps still to come.
- **Pickup queue:** once a document is Approved, reserve a pickup time and queue number; see how many are ahead.
- **Barangay map:** hall, MRF, evacuation centers (pins set by officials in Settings), distance and directions.
- **Community:** vote in polls, RSVP to events, acknowledge announcements. Officials manage these on the admin **Engagement** page.
