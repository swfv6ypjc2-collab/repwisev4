# REPWISE v16.2.2.2 — master-spec implementation status

This checklist distinguishes code implemented from items that still require external infrastructure, professional review or real-device testing.

| Master-spec item | Status | Notes |
|---|---|---|
| 1.1 Recovery box opens dedicated recovery page | Implemented | Same 3D map is mounted on the new page. |
| 1.2 Sets box opens sets/volume trends | Implemented | Range filters, working-set and volume charts. |
| 1.3 Bodyweight box opens tracking page | Implemented | Current value, logs, delta, graph and ranges. |
| 1.4 Days-since box opens calendar | Implemented | Opens the same History data and selected-date view. |
| 1.5 Last Session shows three sessions | Implemented | Older sessions remain available. |
| 1.6 Muscle map paired selection and smoother selection | Implemented in code; visual sign-off pending | Supplied grouped GLB is loaded; 13 mesh groups are preserved, paired sides select together, smooth normals are computed, selection contour and color transitions are rendered. Real iPhone visual review remains outstanding. |
| 1.7 Remove Goal/Weight and Training Notes from Home | Implemented | Session Notes remain in workouts. |
| 1.8 Strength Index exercise progression | Implemented | Existing view retained; individual exercise trend charts added when data exists. |
| 1.9 Exercise Library returns to originating page | Implemented | Navigation stack preserves source tab and scroll position. |
| 1.10 Statistics visual design and useful graphs | Implemented | Existing layout retained; trend section appended. |
| 1.11 Body measurements and trends | Implemented | Chest, arms, forearms, waist, hips, thighs, calves and neck. |
| 1.12 Preserve scroll, tabs, filters and page state | Implemented in code | Requires real iPhone/browser interaction testing. |
| 2.1 Preserve Training Exercise/Statistics sections | Implemented | Existing Statistics view retained. |
| 2.2 Routine create/rename/delete by long press | Implemented in code | Long-press touch behavior still needs iPhone verification. |
| 2.3 User-entered workout day names | Implemented | No preset day suggestions. |
| 2.4 Manual reps/sets/RIR/failure/weight/warm-ups | Implemented | Per-set plan and active logging; warm-ups excluded from working volume. |
| 2.5 Compact categories, search and create-in-workflow | Implemented | Searches full 300-item built-in catalogue; custom exercise can be added in the current flow. |
| 2.6 Weekly Plan multi-day editor | Implemented | One editor exposes all seven weekdays. |
| 2.7 Most Recent Workout appearance | Preserved | Existing card class/treatment retained. |
| 2.8 Cleaner arrows | Implemented | Small alignment/appearance polish. |
| 3.1 Muscle selection for custom exercises | Implemented | Selectable standardized primary/secondary groups. |
| 3.2 Weighted primary/secondary attribution | Implemented | Per-exercise fractional contributions; Close-Grip Bench Press is triceps-primary. |
| 3.3 Complete secondary-muscle data | Partial | All entries have primary and secondary arrays; default mapping is heuristic and needs expert review across all 300 exercises. |
| 3.4 Exactly 300 unique exercises | Implemented | Supplied source had 262 unique names; 38 unique names were added to reach 300. |
| 4.1–4.7 Intelligent cumulative recovery | Implemented as an estimate | Muscle-specific time constants, sets/reps/load/RIR, warm-ups, primary/secondary weights and session decay. Not a direct physiological measurement. |
| 5.1 Recovery rating 1–10 | Implemented | Saved with the workout. |
| 5.2 Low Energy | Implemented | Retained and saved. |
| 5.3 Session Notes | Implemented | Retained and saved. |
| 5.4 Save feedback and set details to History | Implemented | Pending completion is saved locally until confirmed. |
| 6.1 Main History calendar | Preserved | Existing calendar style/visual language retained. |
| 6.2 Compact 365-day grid | Implemented | Seven-row compact grid. |
| 6.3 Remove permanent Edit Workouts bar | Implemented | Editing is accessed through selected workout details. |
| 6.4 Synchronize both calendars | Implemented | Both views use the same `d.past` records and selected date. |
| 6.5 Workout Details and editing | Implemented | Opens all sessions on the selected date; edit name/date/feedback/set values and notes. |
| 6.6 Remove duplicate Workout/Edit sections | Implemented | History renders one Workout Details area. |
| 7.1 Recommended Rest Periods setting | Implemented | Separate optional setting; existing automatic timer preference remains. |
| 7.2 Dynamic rest recommendation | Implemented as a heuristic | Exercise, RIR, reps, relative load, current-session muscle overlap and set performance. |
| 7.3 Learn from historical performance | Partial | Uses logged actual rest and rep-drop observations; simple adaptive heuristic, not AI or a trained model. |
| 7.4 Rest timer controls | Implemented | Start, pause/resume, adjust and skip; zero-state bug fixed. |
| 8.1 iPhone edge-swipe back | Implemented in code | Needs real iPhone verification; Safari may reserve its own edge gesture. |
| 8.2 Haptic feedback | Partial | Feature-detected Vibration API; iOS Safari/PWA does not provide the standard vibration API. |
| 8.3 PWA offline app shell and local persistence | Configured; not device-verified | Service worker precache includes the grouped GLB and local storage remains in place. Real offline/iPhone install test remains outstanding. Cross-device sync is not implemented. |
| 8.4 Live Activities / live notifications | Not implemented | Native Live Activities require ActivityKit, a native app and push-update infrastructure. |
| 9 Fresh first-run data | Implemented | No completed workouts, fake history, weight records, measurements or recovery data are seeded. Existing data is preserved. Starter routine templates remain. |
| 10.1 Shared data across pages | Implemented | Workouts feed Home, History, Statistics, recovery and rest-history calculations; weight and measurements use shared stored logs. |
| 10.2 Preserve loved features | Mostly implemented | Existing Statistics, Strength Index, Library, Most Recent Workout, calendar and anatomy experience retained. Supplied grouped GLB is now integrated. |
| 10.3 Mobile-first interaction | Implemented in code | Removed the simulated phone frame/status bar, added real safe-area layout, compact pill navigation and responsive desktop content; real iPhone test remains outstanding. |
| 10.4 Full regression test | Partial | Static syntax and Node VM logic tests passed; browser visual/iPhone/offline testing could not be completed in this environment. |

## External dependencies still required

- The exact official purple R logo image is not included in the current ZIP. Supply that image to replace the in-app vector mark and dumbbell PWA icon without guessing at the design.
- Review the integrated grouped-muscle GLB visually on an actual iPhone 13; the GLB parser and mesh structure are verified, but renderer appearance/touch feel need device sign-off.
- Provide a backend/API and account/authentication model for secure cross-device sync and web push.
- Use a native iOS wrapper/app with ActivityKit for Live Activities and native haptic APIs.
- Test on a real iPhone (install to Home Screen, airplane mode, long press, swipe back, scroll restore, workout completion and recovery map).
- Review the 300 exercise primary/secondary mappings with an exercise professional before treating them as authoritative.


## v16.2 branding update
- Added an in-app REPWISE startup screen using the supplied logo reference and “Training, recovery & progress” tagline.
- Updated the Home/brand logo, PWA icons, manifest identity and service-worker cache version.
- This is an in-app startup overlay, not a native iOS launch storyboard.
