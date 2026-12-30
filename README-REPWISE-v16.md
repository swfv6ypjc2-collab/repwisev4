# REPWISE v16.2.2.2 — functional development update

This release extends the supplied vanilla HTML/CSS/JavaScript PWA. It does not replace the app with a new framework, reset the existing `wl` local-storage database, or seed completed workouts.

## Implemented in this package

### Home and navigation
- The Home recovery, sets, bodyweight and days-since-workout summary cards open dedicated views.
- Last three completed sessions are shown directly on Home; older sessions are available from the sessions list.
- The existing 3D recovery map remains on Home and is also available on a dedicated Recovery page.
- The Goal and Weight and Training Notes Home cards are removed. Session notes remain available in workouts.
- Body measurements have a Home shortcut.
- Exercise Library, Statistics, Bodyweight, Strength Index and other routes preserve their originating tab and scroll position through the new navigation stack.
- Tab state, page state, filters, selected date and scroll positions are retained per tab. A left-edge swipe gesture is added as a browser-level back affordance.
- Navigation and key interactions call `navigator.vibrate` when the browser supports it; unsupported devices simply use the visual interaction feedback.

### Sets, bodyweight and measurements
- Sets page: time filters (7 days, 30 days, 3 months, 6 months, 1 year and all), working-set trend, volume trend and daily log.
- Bodyweight page: current weight, weigh-in entry, history, change over the selected period and a trend graph.
- Measurement page: chest, left/right arms, forearms, waist, hips, left/right thighs, left/right calves and neck; dated records, historical values and per-measurement trend graphs.
- These records use the existing app data object and local persistence.

### Training and exercise library
- Routine creation now asks for a name instead of generating one. Routine rename/delete actions appear on a press-and-hold gesture rather than as permanent controls.
- Workout days are named by the user; no preset day-name suggestions are shown.
- Routine plans support per-set weight, reps, RIR, a Failure choice, warm-up designation, add/remove set and warm-up actions.
- Active workouts support per-set weight, reps, RIR/Failure, warm-up designation, set notes, add/remove sets, add/remove exercises and direct exercise search.
- Exercise search searches the entire built-in catalogue. If no result exists, an exercise can be created in the current routine or active workout without leaving that flow.
- Custom exercise creation uses selectable primary and secondary muscle groups rather than free-typed muscle names.
- Muscle categories in the library are collapsible.
- Weekly Plan opens a single editor containing all seven weekdays; each day can be assigned a workout day or rest.
- Most Recent Workout keeps the existing card treatment.

### Exercise catalogue
- The supplied source package contained 300 category entries but only 262 globally unique built-in exercise names because many names appeared in multiple categories.
- The new catalogue de-duplicates search and selection globally and adds 38 distinct entries, producing **exactly 300 unique built-in exercises**. User-created custom exercises are additional.
- Every built-in entry has a primary muscle assignment and a secondary-muscle array. Rule-based exercise-family mappings assign secondary groups where the movement pattern suggests meaningful involvement; genuinely isolating movements can have no secondary target. The mapping has not been expert-reviewed across all 300 entries.
- Assignments are rule-based exercise metadata, not a manual expert audit of all 300 movements. Custom exercises use the user's explicit muscle selections.
- Close-Grip Bench Press is explicitly mapped as triceps-primary, chest-secondary, with a smaller shoulder contribution.

### Recovery model
- A single recovery calculation now feeds the Home average, dedicated Recovery page and 3D anatomy shading.
- It accumulates stimulus across all logged exercises and sessions for each muscle.
- Inputs include working-set count, reps, weight relative to the user's prior logged performance on that exercise, RIR/failure, primary/secondary muscle contribution, reduced warm-up contribution, exercise type/lengthened-eccentric heuristic and time decay between sessions.
- Primary contribution is full; secondary contribution is fractional and exercise-specific. Warm-up sets contribute a smaller recovery stimulus but are excluded from working-set volume and normal working-set counts.
- Muscle groups have different baseline time constants. Those constants are transparent heuristics; research supports the *direction* of several effects but does not establish one exact recovery-hour formula for every muscle or person.
- No-data muscles are explicitly marked as having no training data rather than being presented as measured 100% recovery.
- The model is an evidence-informed training-load estimate, not a direct measurement of muscle repair or readiness. Sleep, nutrition, stress, illness, injury and other personal factors are not currently measured.

### Workout completion and History
- Finishing a workout opens a completion page with a 1–10 readiness/recovery rating, Low Energy, session feel and session notes.
- The completed workout is saved to History after the user confirms Save. A pending completion is stored locally so it can be resumed if the app reloads.
- History's monthly calendar and 365-day activity grid use the same `d.past` records and selected date. The 365-day grid is compacted to seven rows.
- Workout Details lists all workouts for the selected date, and each workout can be opened and edited. The permanent Edit Workouts bar and duplicate Workout/Edit sections are removed.
- Workout details include feedback, notes, exercises, warm-up/working sets, weight, reps, RIR/Failure and per-set notes.

### Statistics, Strength Index and rest
- The existing Statistics screen layout is retained; supplementary set, volume and (when enough weigh-ins exist) bodyweight trend graphs are appended.
- The existing Strength Index view is retained and gains individual exercise estimated-1RM progression charts when enough logged data exists.
- Recommended Rest Periods is an optional setting. Recommendations use exercise type, reps, RIR/failure, relative load, same-muscle work in the current session, rep drop between sets and the user's historical rest durations/rep-drop observations.
- Recommendations are not represented as AI. The timer remains adjustable, pausable and skippable. Automatic timer start still follows the existing Automatic Rest Time preference; when that is off, the user can start the suggested timer manually.
- The previous timer-at-zero behavior is corrected so it stops rather than remaining at 0:00.

### Fresh-start and data preservation
- No completed workouts, demo history, bodyweight entries, measurements or recovery records are inserted for a new user.
- Existing saved workout/routine data under the existing `wl` key is retained and migrated additively. The code does not clear the user's database.
- Existing starter routine templates remain available; they are plans, not completed sessions or fake statistics.

### PWA shell
- The service worker cache revision is advanced and pre-caches the app shell, grouped-muscle GLB, scripts, manifest and icons.
- The simulated handset frame and fake status-bar/notch have been removed. The app now uses the real viewport, native iOS safe-area insets, a fixed compact pill navigation and a responsive desktop content area.
- Navigation requests fall back to the cached app shell; same-origin static resources are cached for subsequent offline access.
- The manifest includes standalone display, scope, orientation and app icons. iOS Home Screen metadata is included.
- Workout and measurement data continue to save locally in the browser's existing storage model. The app also requests persistent browser storage where supported; the platform may decline that request.

## Evidence used for recovery-model direction

The sources below support directional inputs to the model, not exact per-muscle recovery hours:

1. **The Importance of Recovery in Resistance Training Microcycle Construction** (2024 review; 24 studies): higher volume, training to failure, lower-body emphasis, multi-joint recruitment, eccentric work and lengthened positions can increase recovery demands; individual responses vary. https://pubmed.ncbi.nlm.nih.gov/38689583/
2. **The Resistance Training Dose Response: Meta-Regressions Exploring the Effects of Weekly Volume and Frequency on Muscle Hypertrophy and Strength Gains** (2025; 67 studies, 2,058 participants): weekly volume has dose-response relationships; fractional accounting of indirect sets had the strongest relative evidence among the tested methods. https://pubmed.ncbi.nlm.nih.gov/41343037/
3. **Exploring the Dose-Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy** (2024 meta-regressions): closer proximity to failure was associated with greater hypertrophy responses, while strength gains were similar across a broader RIR range; the authors caution that RIR estimates are uncertain. https://pubmed.ncbi.nlm.nih.gov/38970765/
4. **Influence of Resistance Training Proximity-to-Failure on Neuromuscular Fatigue in Resistance-Trained Males and Females** (2023): failure produced greater acute fatigue and worse perceptual responses than 1–3 RIR conditions, with differences diminishing over 24–48 hours. https://pubmed.ncbi.nlm.nih.gov/36752989/
5. **Dissociated Time Course of Muscle Damage Recovery Between Single- and Multi-Joint Exercises** (2015): recovery response differed between exercise types in the tested elbow-flexor protocols, illustrating why exercise selection matters. https://pubmed.ncbi.nlm.nih.gov/25807025/

## Explicit limitations / work still requiring external input or device testing

1. **Official logo asset:** the supplied ZIP contains a generated dumbbell PWA icon and an in-app vector mark, but it does not contain the exact official purple R-in-rounded-square logo image requested. I have not substituted or redrawn a supposedly exact logo; the current icon/mark still needs the original logo file.
2. **Grouped anatomy GLB:** the supplied `REPWISE_grouped_muscles(1).glb` is now included as `repwise_grouped_muscles.glb` and is loaded by the 3D recovery renderer. The renderer reads the 13 separated mesh groups (12 named muscle groups plus the body remainder), computes smooth vertex normals from the original triangles, applies antialiased WebGL shading, adds a restrained selected-mesh contour, groups paired sides under one user-facing muscle name, and supports drag rotation plus the Front/Back controls. The original mesh geometry is preserved rather than artificially reshaped. A geometric mirror check of the supplied meshes found a mean nearest mirrored-vertex deviation of approximately 0.003–0.004 model units across the named groups; that is a geometry sanity check, not a clinical or visual certification. Actual visual review on the target iPhone remains outstanding.
3. **Cloud/device synchronization:** the app has no server, user account, database API, authentication or conflict-resolution layer. Local saves work offline through the existing browser storage model, but cross-device synchronization after reconnect is not implemented. A backend is required before this can be safely claimed.
4. **Offline verification:** the service worker and cache strategy are implemented, but a real offline browser test and an iPhone Home Screen install test were not completed in this environment. The local code/logic harness is not a substitute for that test. Deploy over HTTPS, open once while online, then test airplane mode.
5. **iPhone haptics:** `navigator.vibrate` is feature-detected, but iOS Safari/PWA does not expose the standard Vibration API like Android browsers. Native haptics would require a native wrapper/API.
6. **Live Activities:** Apple's Live Activities require a native iOS app using ActivityKit and a server/push-update path. A web PWA cannot create native Dynamic Island/Lock Screen Live Activities. Web push notifications are a separate capability and also need user permission plus push infrastructure; neither is configured here.
7. **iPhone interaction verification:** edge-swipe back, long-press routine management, scroll restoration, touch targets and charts need testing on a real iPhone. Safari may reserve some left-edge gestures for its own navigation.
8. **Exercise metadata review:** the 300 catalogue entries are assigned by a rule-based mapping and known exercise-specific overrides. The full 300-item mapping has not been independently reviewed by a qualified exercise professional.
9. **Visual verification:** the JavaScript syntax checks and a Node GLB-parser test passed; the parser found all 13 grouped meshes and 90,154 triangles. A real visual browser regression pass and target-iPhone interaction test remain outstanding.
10. **GitHub:** this package is a local project artifact. No GitHub repository, branch or commit was modified.

## Checks performed

- `node --check` passed for `index.html` inline JavaScript, `extra.js`, `upgrade.js`, `anatomy.js`, `enhancements.js` and `sw.js`.
- GLB parser test passed against the supplied binary: 13 mesh groups, 90,154 triangles, finite bounds and successful smooth-normal generation.
- The grouped GLB is included in the service-worker precache list so it can be available after the first successful online install/cache.
- Node VM harness loaded the actual app scripts in browser-script order and checked: 300 unique built-ins; every built-in has a primary attribution and secondary array; new-user workout history is empty; no recovery data is prepopulated; Home's removed sections are absent; the recovery/sets/bodyweight/measurement/history/settings views render; and the new routine/search/library controls are present.
- Recovery logic check: Close-Grip Bench Press attributes stimulus to both triceps and chest, with greater triceps stimulus; a warm-up contributes to recovery but is excluded from working-set count.
- Completion-flow check: pending workout retains warm-up sets, Low Energy and notes without inserting the workout into History before confirmation.
- Data-preservation check: a pre-existing workout and routine loaded from `wl` remained intact after migration.
- A full browser/visual run and real offline/iPhone tests remain outstanding, as noted above.

## iPhone installation check (manual)

1. Host the folder on an HTTPS origin (service workers do not run from an ordinary `file://` URL).
2. Open the deployed URL in Safari while online and leave it open until the service worker has installed and the app shell has loaded.
3. Use Share → Add to Home Screen, then launch REPWISE from its Home Screen icon.
4. After a successful online launch, enable Airplane Mode and reopen the installed app. Verify Home, routines, library, workout logging, completion, and prior History.
5. Reconnect and verify local records remain present. This checks local persistence only; it does not create cross-device cloud sync.

## v16.1 implementation pass (2026-12-30)

The follow-up code pass adds the following directly to the supplied project:
- Active workout elapsed-time display with Pause/Resume; elapsed time is stored as accumulated active milliseconds plus a running timestamp so a refresh does not reset the session clock.
- Rest countdown state is saved into the existing local workout data object, restored on page show/reload, and cleared when the timer expires or is skipped. Pause/resume and +/-30-second adjustments update the saved state.
- Active workout screen no longer shows Primary/Secondary muscle labels or a separate Session Feedback / How do you feel control. Low Energy and session notes remain, and the 1–10 readiness rating remains in the completion flow.
- RIR options display exactly Failure, 1, 2, 3, and 4+. The `4+` choice is stored as numeric 5; legacy numeric 4 records are migrated to that bucket while keeping workout and set IDs intact.
- Previous performance is shown and used to prefill a set only when the user explicitly marks that set complete; untouched placeholders are not saved as actual performance.
- Current date receives a distinct outline in the History calendar and year activity grid.
- Settings footer identifies REPWISE v16.2.2.2, Created by Aidan James, and local-device data storage.

### Verification status for v16.1 pass
- JavaScript syntax checks: passed for all standalone JS files and the inline script in index.html.
- Static regression assertions: passed for the session timer, pause/resume, rest-state persistence hooks, 4+ RIR choice, removal of active-screen muscle labels and Session Feedback, previous-performance handling, current-day styling, and retained completion readiness rating.
- Supplied grouped GLB: byte-for-byte matches the uploaded GLB; structural test reports 13 mesh groups and 90,154 triangles.
- Browser UI / real iPhone 13 testing: not completed in this environment. A headless Chromium launch did not return a DOM, and the earlier local-server browser attempt was blocked by the environment. These results are not represented as a successful UI test.

### Still not implemented / cannot be certified by this web-only project
- APNs push notifications and iOS Live Activities require an application/server integration (ActivityKit, push token handling, APNs and backend event delivery); a browser PWA alone cannot provide the requested native Live Activity experience.
- Cloud sync and conflict resolution require a backend, identity/account system and synchronization API; none is present in the supplied project.
- The exact official REPWISE logo asset was not present in the uploaded source files; the existing vector mark/icon is retained rather than claiming an exact logo match.
- Native-grade iOS haptics and actual iPhone 13 install/offline/notification verification require device/native-app testing.
- Exercise primary/secondary assignments remain rule-based and have not been individually expert-reviewed across the full catalogue. They should not be described as medically or biomechanically certified. The recovery calculation remains an estimate rather than a direct measurement of muscle recovery.


## v16.2 branding update
- Added an in-app REPWISE startup screen using the supplied logo reference and “Training, recovery & progress” tagline.
- Updated the Home/brand logo, PWA icons, manifest identity and service-worker cache version.
- This is an in-app startup overlay, not a native iOS launch storyboard.
