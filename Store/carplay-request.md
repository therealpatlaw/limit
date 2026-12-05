# CarPlay entitlement request — Limit

Form: https://developer.apple.com/contact/request/carplay/ (sign in as the
account holder). Name, email and organisation are prefilled.

**What the form actually asks for a Driving Task request** (checked against
the form's own script, carplay.js, on 2026-12-05): only the App Type and
acceptance of the CarPlay Entitlement Addendum. The description, features,
App Store URL and screenshot fields exist on the page but are hidden for
every category except Public Safety, Automaker and Navigation. So:

1. App Type → **Driving Task**
2. Tick "By checking this box and clicking Agree, I agree to the Terms and Conditions."
3. Click **Agree**.

Apple replies by email. Driving Task entitlements are granted per app
after Apple reviews the account; if they ask what the app does or what
CarPlay features are planned, the answers below are ready to send. Keep
the screenshots in `Store/carplay/` for the same reason.

---

## App Type

**Driving Task**

## Tell us about your app.

Limit is a speed-limit alert app for drivers in Singapore, on the App Store since December 2026 (free, no ads, no account, no network use).

It does one driving task: keeping the driver under the legal speed limit. The app reads the posted limit for the road the car is on from an on-device OpenStreetMap dataset of Singapore roads, compares it with the GPS speed, and plays a continuous three-note chime the moment the driver is over the limit. The chime stops as soon as they slow down. An amber state warns a few km/h before the limit. Where the dataset has no limit for a road, or outside Singapore, the driver sets a manual limit with one tap.

It is the same job as the speed warning devices fitted to buses and taxis in Singapore, done by the phone the driver already carries. Limit is not a navigation app: it has no map, no routing, no points of interest and no search. It runs with the screen off and the phone in a pocket, and already plays its chime through the car via a playback audio session that ducks music and navigation audio.

App Store: https://apps.apple.com/sg/app/limit/id6842275366
Privacy policy: https://therealpatlaw.github.io/limit/privacy
Source and road data (ODbL): https://github.com/therealpatlaw/limit

## What specific CarPlay features do you plan to implement?

A Driving Task app built only from the CarPlay framework templates, with no custom drawing and no text entry:

1. CPInformationTemplate as the root screen, showing the current speed, the posted limit, the road name and the state (Within limit, Approaching limit, Over limit). The values update live from the app's existing speed monitor, so the driver sees at a glance why the chime is sounding without touching the phone.
2. A CPListTemplate to choose a manual limit (40 to 90 km/h) for roads with no recorded limit, reached by a single button on the root screen. One tap to set, then back to the information screen.
3. A short CPAlertTemplate when the over-limit state begins, with a single Dismiss action, so the reason for the chime is visible on the car display. It clears automatically when the driver is back under the limit.
4. The chime itself stays as it is today: AVAudioSession playback with ducking, so it comes through the car speakers over music or navigation.

No navigation, no points of interest, no browsing, nothing that invites the driver's attention beyond a glance. Minimum iOS 17. The app is already on the App Store with the location and audio background modes; the CarPlay scene adds the display only.

## App Store URL (optional)

https://apps.apple.com/sg/app/limit/id6842275366

## Screenshots (JPG, 2 MB max, up to three)

- `Store/carplay/01-within-limit.jpg` — driving at 75 under a 90 limit, East Coast Parkway
- `Store/carplay/02-over-limit.jpg` — 99 under a 90 limit, red "Slow down" state
- `Store/carplay/03-carplay-mock.jpg` — mock-up of the proposed CPInformationTemplate screen

## After approval

The entitlement shows up under Certificates, IDs & Profiles as a CarPlay
capability for the app's provisioning profile. Then: add the CarPlay
framework scene delegate, the CPInformationTemplate root, the manual-limit
list, bump the build, and have Pat run `Tools/archive_and_upload.sh 6653J8J36W`.
