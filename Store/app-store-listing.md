# App Store listing for Limit

Everything App Store Connect asks for, ready to paste. Items marked **TODO** need a decision or a URL from you.

## Identity

| Field | Value |
|---|---|
| Name | Limit |
| Subtitle (30 chars max) | Speed-limit chime for Singapore |
| Bundle ID | com.patlaw.SpeedGuard |
| SKU | limit-ios |
| Primary category | Navigation |
| Secondary category | Utilities |
| Price | Free (recommended; paid needs the Paid Apps agreement, tax and banking forms) |
| Availability | Singapore first (the built-in road map covers Singapore only). Add territories later. |
| Age rating | 4+ (answer No to every content question; "Unrestricted web access" No) |
| Copyright | 2026 Pat Law |
| Privacy policy URL | https://therealpatlaw.github.io/limit/privacy |
| Support URL | https://github.com/therealpatlaw/limit/issues |
| Marketing URL | optional |

## Promotional text (170 chars, editable without a new build)

The van-style speed warning, on your phone. A chime sounds the moment you pass the limit of the road you are on, and stops when you slow down.

## Description

Limit does one thing: it tells you, out loud, the instant you go over the speed limit.

Start it, mount your phone, and drive. When your speed passes the limit of the road you are on, a chime repeats every second, the screen flashes red and the phone vibrates, until you ease back under the limit. It is the same idea as the speed warning fitted to vans and lorries in Singapore, for your own car.

KNOWS THE LIMIT
Every drivable road in Singapore is built into the app, with its posted limit from OpenStreetMap. The limit updates by itself as you turn from a 50 km/h road onto a 70 km/h expressway and back, with no mobile data needed. Roads without a recorded sign get Singapore's legal default of 50 km/h (80 km/h on expressways). With Voice on, the app says the new limit as it changes.

WORKS IN YOUR POCKET
Monitoring keeps running with the screen locked or the phone face down. The chime plays even with the ring switch on silent and ducks your music or navigation audio while it sounds.

TUNE IT TO YOUR DRIVING
Set a tolerance of a few km/h above the limit, an amber warning band below it, and choose any mix of chime, vibration and voice. Outside Singapore, or if you prefer, set the limit yourself with one tap.

PRIVATE BY DESIGN
Your location is used only on your phone. Nothing is sent anywhere, there are no accounts and no analytics.

Limit is an aid, not a guarantee. GPS speed lags the car by about a second, map data can be wrong or out of date, and temporary limits at roadworks are not in the data. Posted signs and your own attention take precedence.

Map data © OpenStreetMap contributors, Open Database License.

## Keywords (100 chars max, comma separated)

speed,limit,speeding,alert,chime,warning,camera,singapore,driving,speedometer,gps,km/h

## What's New (version 1.0)

First release.

## App Privacy questionnaire

Answer **"No, we do not collect data from this app."**

Reasoning Apple accepts: location is processed on the device only, is not stored beyond the session, and is never transmitted. Settings stored in UserDefaults are not "collected" under Apple's definition. If the reviewer pushes back, the fallback answer is: Location → Precise Location → used for App Functionality → Not linked to user → Not used for tracking.

## App Review information

Sign-in required: No.

Notes for the reviewer (paste into the Notes field):

> Limit measures driving speed from GPS and sounds a continuous chime when the user exceeds the speed limit of the road they are on.
>
> Background modes: "location" keeps speed measurement running when the screen locks or the user switches to a navigation app, which is the normal way the app is used in a car. "audio" lets the warning chime start while the app is in the background. Both stop when the user taps Stop. The app requests When In Use location only; background updates are enabled with allowsBackgroundLocationUpdates while monitoring, so the blue location indicator is shown.
>
> Speed limits come from an OpenStreetMap extract of Singapore roads bundled inside the app (SpeedGuard/Resources/sg_speed_limits.json). The app makes no network requests.
>
> To test without driving: open Settings (chevron, top right) and tap "Test alert for 3 seconds" to hear the chime. Or on a simulator use Features > Location > Freeway Drive with the manual limit set to 60.

Contact: **TODO** phone number and email (required by Apple; not shown to users).

## Screenshots

Required: 6.9-inch iPhone, 1320 × 2868 px portrait, between 3 and 10 images. `Store/screenshots/` holds raw captures from the iPhone 18 Pro Max simulator taken by `Tools/capture_screenshots.sh`:

1. `01-idle.png` – start screen with the 50 km/h sign
2. `02-driving.png` – cruising under the limit on the ECP
3. `03-near.png` – amber warning band
4. `04-over.png` – red alert state
5. `05-settings.png` – settings and About

Upload them as they are, or add captions in a design tool. The same images can be reused for the 6.5-inch slot if App Store Connect asks for it.

## Build settings to check before archiving

- `MARKETING_VERSION` 1.0 and `CURRENT_PROJECT_VERSION` 1 in the project (bump the build number for every upload).
- `DEVELOPMENT_TEAM` must be the paid team's ID, not the Personal Team.
- Both `REPLACE-ME` URLs in `SpeedGuard/Models/AppInfo.swift` replaced.

## Open Database License obligations

The bundled speed-limit file is a derivative database of OpenStreetMap. The ODbL requires:

1. Attribution in the app – done, Settings › About.
2. The derivative database offered under the ODbL – publish `SpeedGuard/Resources/sg_speed_limits.json` together with `Tools/build_speed_limits.py` and `Tools/overpass_query.txt` at the URL set as `sourceURL`. A public GitHub repository of this project satisfies this.
