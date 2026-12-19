# OPHEG Central

Android and iOS field app using the existing OPHEG volunteer backend at `https://api.opheg.com/api`. All 20 screen routes now use authenticated workspace data and permission-aware empty/error states; the sample record provider has been removed. Branding remains bundled from the website frontend.

**Requirements alignment:** versioned configurable collection forms and linked participant/visit/service records now have an initial local implementation. Actual Excel/CSV upload, full programme analytics and the remaining clinical/research workflows are still outstanding. See [ALIGNMENT-AUDIT.md](ALIGNMENT-AUDIT.md) for the requirement-by-requirement assessment and acceptance gates.

**Rollout status:** client/API code is prepared and tested. The Central tables were absent in the connected Supabase project at verification time. Apply `../opheg-backend/supabase/setup-central.sql` and deploy the final backend changes before using workspace features. See [CENTRAL-SETUP.md](../opheg-backend/CENTRAL-SETUP.md). The preview backend build succeeded; it has not been promoted to production.

## Run

1. `npm ci` installs the locked Expo SDK 55 dependencies.
2. `.env.example` contains the shared public API URL. `.env` is configured locally and ignored by Git. No database service credentials belong in this app.
3. Apply the database setup and deploy the backend as described above.
4. Build with `npm run android` or `npm run ios`. Use `npm start` for the development client. Restart Metro after environment changes.
5. `npm run web` reviews UI and signed-out connection states only; encrypted field sign-in/storage requires a native build.

For removable synthetic workspace data, see the [demo seed SQL](../opheg-backend/supabase/demo-central-data.sql) and [backend setup instructions](../opheg-backend/CENTRAL-SETUP.md). Run it only against a dedicated non-production Supabase project.

The SQLite build checks SQLCipher availability and refuses plaintext fallback. Native build configuration and real-device offline checks remain required before field rollout.

## Release builds

Run these commands from `opheg-central` after `npm install`:

| Command | Result |
| --- | --- |
| `npm run build` | Production cloud builds for Android and iOS |
| `npm run build:android` | Production Android App Bundle for Google Play |
| `npm run build:ios` | Production iOS build for App Store Connect |
| `npm run build:preview:android` | Internally distributed Android APK for device testing |
| `npm run build:preview:ios` | Internal iOS build for provisioned devices |
| `npm run build:preview` | Preview cloud builds for both platforms |
| `npm run build:local:android` | Production EAS build on your local Android toolchain |
| `npm run build:local:ios` | Production EAS build on your Mac with Xcode |
| `npm run icons:sync` | Refresh launcher resources in existing native projects |

The build scripts use the latest EAS CLI, require an Expo login and signing credentials, and do not automatically submit to stores. Local EAS builds still contact Expo for project/credential access. Forward extra flags with `--`, for example `npm run build:android -- --clear-cache`.

Launcher icons come from `assets/app-icon.png` (iOS/store icon) and `assets/adaptive-icon-foreground.png` on navy `#071F35` (Android legacy, round and adaptive icons). EAS generates native icons from `app.json`, since `android/` and `ios/` are excluded from uploads. For existing native projects, `npm run android` and `npm run ios` refresh icon resources before running. The SDK 55 icon adapter updates icon resources only, preserving Gradle and Xcode project settings. After changing icons, rebuild and reinstall the native app to see the new launcher icon; a JavaScript reload does not update it.

GitHub Actions runs typecheck, Expo config validation and iOS/Android bundle exports on pull requests and pushes to `main`. Pushing a `vX.Y.Z` tag starts the store-release workflow only when it matches `expo.version` in `app.json`; the workflow builds with EAS and submits Android to Google Play's internal track and iOS to App Store Connect for TestFlight. Separate version tags may run concurrently; reruns for the same tag are serialized. This does not publish a public store release. Production builds use EAS-managed remote build numbers.

Before the first tagged release:

1. In GitHub, create a protected environment named `store-release`, require reviewer approval, and add an `EXPO_TOKEN` secret scoped to that environment.
2. In EAS, configure the production `EXPO_PUBLIC_API_URL` to the approved HTTPS API and configure Android and Apple submission credentials for this project. EAS credentials stay in EAS; do not commit service-account files or store credentials in the repository.
3. Create the app records in Google Play Console and App Store Connect, and complete each store's privacy, data-safety, screenshots and export-compliance requirements. Google Play requires the first Android binary to be uploaded manually before EAS can submit later builds.
4. Update `expo.version` in `app.json`, merge that commit to `main`, then push its matching tag (for example `git tag v1.0.0 && git push origin v1.0.0`). The workflow rejects mismatched versions and tags whose commit is not on `main`.

For a local QA build, use `npx eas-cli build --profile preview --platform all`. `EXPO_PUBLIC_API_URL` is public client configuration, not a secret.

If EAS reports `Failed to upload the project tarball` with `socket hang up`, the upload stopped before the remote build began. Retry from `opheg-central` with `npx eas-cli@latest build --profile production --platform android`, then build iOS separately with `--platform ios`. Keep the existing EAS signing credentials. If upload failures recur, try another connection (such as a phone hotspot) and check whether a proxy or VPN interrupts HTTPS uploads to `storage.googleapis.com`. Network administrators should allow HTTPS PUT uploads to that host without changing the signed request headers. See [Expo upload troubleshooting](https://docs.expo.dev/build-reference/project-upload/#troubleshooting-upload-errors) and [Expo service status](https://status.expo.dev/).

The “no environment variables” notice is separate from an upload failure. The client falls back to `https://api.opheg.com/api`; configure `EXPO_PUBLIC_API_URL` in the EAS production environment if a different approved backend is required. Never put backend secrets in an `EXPO_PUBLIC_` variable.

Do not release to field users until the production backend setup/migrations and API deployment are complete, signed-in Android and iOS acceptance passes (including offline recovery, session expiry and permission revocation), and data retention, device-loss recovery and backup restoration have been approved and tested. This repository does not certify those external rollout gates as complete; see [ALIGNMENT-AUDIT.md](ALIGNMENT-AUDIT.md).

## Connected workflows

Volunteer sign-in uses a six-digit email OTP in both Central and the website. Enter your existing volunteer email, then the code from your latest email. Codes expire in 10 minutes, work once and allow five attempts. Resend is available after 60 seconds and replaces the previous code. Same-account session renewal and sign-out continue to use the shared backend. Codes stay in memory; only the resulting session is saved in SecureStore. Every active volunteer can create a project and becomes its manager. Project managers assign viewers, collectors and managers through People & Partners; they may remove assignments while the project owner retains manager access. Laboratory, finance, governance and research additionally require staff grants managed by an existing backend administrator.

Projects, datasets/forms, CSV source/mapping batches, laboratory records, visits, indicators, expense requests, partners, document references, operational governance records and research requests are now server records. Draft edits and workflow actions require the current record version. Stale changes are rejected without automatic merges. Restricted approvals are checked by PostgreSQL, independent of the UI.

CSV ingestion into canonical dataset rows, Excel parsing, document file transfer, research extract generation, payment execution and safeguarding case reporting are not provided by these record-register endpoints. Home and Insights label their scope as the latest 100 own confirmed encounters, rather than showing sample organisation totals.

## Offline fieldwork and safe saves

Data → Collection forms lets managers build and publish versioned forms with text, number, date, boolean and single-choice fields, required answers, units and numeric bounds. Collectors download forms before fieldwork, confirm the anonymous participant code, record the published collection consent statement and fill the generated form. Each published version keeps its own encrypted draft. **Save draft on device** before leaving the screen; **Complete** queues the submission and clears only that draft atomically. Use **Complete and add service to this visit** for repeated services to the same participant; otherwise completion starts a new visit.

Custom forms use the existing encrypted retry queue. The server validates against the collected version, links exact participant codes within the project, preserves repeat visits/services and stores separate collection consent records. New collections await project manager review with a reason; review is available under Collection forms while online. This approval does not verify a clinical result or authorize research. Cross-project participant linkage, clinical specialization, repeatable field groups and correction of returned answers remain future workflows. Existing standard encounters are preserved; Home/Insights continue to count those standard encounters.

Existing Central installations need `../opheg-backend/supabase/migrations/20261219_central_forms.sql` and the updated API. New installations can run the updated combined setup. These new workflows have local checks; authenticated release-device acceptance remains pending.

Standard field encounters retain all original sections: **Registration → Vitals → Clerking → Consultation → Lab → Referral → Review**. The horizontal step navigation lets you move directly to a section, with a final review before saving. Choose an assigned project, enter or generate an anonymous code, and tap recent community/activity suggestions only when appropriate. Measurements are optional; systolic and diastolic pressure have separate numeric inputs. History, consultation, specimen and referral notes each keep their own dedicated step and can also be opened from the review summary. A short encounter note and explicit consent remain required.

Standard encounter drafts automatically save to encrypted SQLite after a short pause in editing (650 ms), with a best-effort flush when the app goes into the background. The screen shows saving/saved/error status; **Save draft now** forces a save. An abrupt process kill before a pending save finishes can still lose the latest unsaved edits. Completion serializes with draft writes, atomically queues the immutable record and clears its draft, and invalidates older delayed saves. **Save & start next participant** starts with every field blank and consent off; no project, community, activity or clinical details carry forward. The separate published custom-form workflow still uses manual draft saving.

Each volunteer has a separate SQLCipher database and SecureStore session. Completed field records survive normal termination. Uploads retry on launch, foreground, connectivity return and while active, with persisted exponential backoff. Only a matching server acknowledgment marks a row uploaded. Validation, access or payload conflicts retain a local review copy. Expired sessions pause upload until renewal. No upload is guaranteed while the OS suspends the app.

Project snapshots are cached in the encrypted database. Restricted module records are read from the server and are not persisted in that snapshot. Workspace metadata writes require connectivity; each exact mutation is persisted before sending. An uncertain response can be retried with the same UUID after a restart using **Retry pending save**. A pending metadata mutation blocks later workspace saves; the field queue remains independent. New metadata edits are not an unlimited offline queue.

Use device lock protection and define a retention/recovery policy before production field use. Unsynced data cannot be recovered after uninstall, key loss or device loss. Uploaded local copies are retained until an explicit future retention workflow is implemented.

## Checks

`npm run typecheck` validates the Expo project (including an explicit React Native JSX setting). Use the project command rather than invoking TypeScript on an individual `.tsx` file. If the editor still reports missing JSX support, select the workspace TypeScript version and restart its TS server.

Backend tests: `node --experimental-strip-types --test --test-concurrency=2 tests/*.test.mjs` from `../opheg-backend`. Android/iOS/web bundles and transport/database/queue checks passed during integration. Signed-in live testing requires the migration and final backend deployment. Test native airplane mode, drafts after restart, interrupted uploads, session renewal and permission revocation before rollout.

## Splash and welcome tour

The native launch screen uses the OPHEG mark on navy, followed by an animated branded splash while local startup finishes. New volunteers see three illustrated pages introducing fieldwork, offline saves and sync. Continue, Back, Skip and swipe navigation are available; completing or skipping the tour remembers the choice on this device. Existing signed-in volunteers go straight to their workspace after the splash. Settings → Welcome tour replays the introduction without resetting the workspace or an in-memory encounter.

Animations respect the system’s Reduce Motion setting. Illustrations, logos and copy are bundled locally. Native completion is stored in SecureStore; the browser preview stores only a non-sensitive completion flag in localStorage. If preference storage is unavailable, access still works and the tour may reappear next launch.

The animated splash uses a 700 ms entrance followed by a 1,500 ms hold, about 2.2 seconds after reveal. Reduced-motion mode keeps its shorter hold without animation. Startup may take longer while secure storage or assets finish opening.

The splash plugin changes require a new Android/iOS build. Check the native launch experience in a release build; Expo development clients can show a different launch screen. See [Expo splash-screen documentation](https://docs.expo.dev/versions/v55.0.0/sdk/splash-screen/). Preview with `npm run web`; use Settings → Welcome tour to see the pages again.

## Xcode 27 and Device Hub

Xcode 27 moves simulator UI into Device Hub. SDK 55's bundled Expo CLI still assumes the old Simulator app. Use `npm run ios` and `npm start`, which run through `scripts/expo.cjs`; direct `npx expo run:ios` bypasses this compatibility adapter. The adapter detects the selected Xcode installation and applies only when Device Hub is present and the old Simulator app is absent. It adapts only the current Node process, preserves legacy behavior on older Xcode and edits no system or dependency files. Review/remove it when upgrading Expo CLI beyond SDK 55.

`plugins/with-ios-pod-minimum.cjs` keeps old CocoaPods deployment targets at the app's iOS minimum (15.1 by default), preserving any higher targets. This fixes Xcode 27 rejecting the SVG filters dependency's original iOS 12.4 target. The plugin is reapplied by Expo prebuild; no manual edits to generated Pods are required.

To select a specific simulator: `npm run ios -- --device "iPhone 17 Pro"`. Installed simulators are listed by `xcrun simctl list devices available`. The Xcode selection was already correct on the diagnosed machine; changing it with sudo was unnecessary.

Upstream tracking: [Expo CLI Device Hub compatibility issue](https://github.com/expo/expo/issues/46671).

Verified on this machine: native Debug build succeeded with zero errors, installed on the booted iPhone 17 Pro simulator, and opened the OPHEG Central development client in Device Hub. Accept the simulator’s “Open in OPHEG Central?” prompt to connect to the existing Metro server.

## Android NDK selection

`plugins/with-android-ndk.cjs` makes Android application and library modules share the NDK version selected by the Expo root project (currently `27.1.12297006`). Without this, modules such as `expo-sqlite` can fall back to Android Gradle Plugin’s default NDK, even while the app uses a different version.

The diagnosed machine had a complete `27.1.12297006` install and an incomplete `27.0.12077973` directory containing only `.installer`. Selecting the complete root-project version resolves the `CXX1101` missing `source.properties` error without modifying the shared SDK. The config plugin is applied again by Expo prebuild, including after native-project regeneration. SQLCipher remains enabled.

For an existing generated project, apply configuration with `npx expo prebuild --platform android --no-install`, then `npm run android`. Android reference: [Configure the NDK for AGP](https://developer.android.com/studio/projects/configure-agp-ndk).

Verification: an offline Gradle check passed for root NDK `27.1.12297006`, SQLite using the same version, the installed `source.properties` revision, and SQLCipher remaining enabled. The full APK verification build passed configuration but was stopped during very slow Maven downloads (the React Android debug AAR is approximately 229 MB); APK installation and Android runtime checks remain pending.
