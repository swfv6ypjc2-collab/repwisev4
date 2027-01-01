## v82 staging checklist

- [ ] Drag across all four navigation tabs and release. The highlight should settle on the selected icon.
- [ ] Start a rest timer, expand navigation, switch tabs and return to the workout. Check the compact icon and timer.

## v81 staging checklist

- [ ] Open the exercise library, use Show more, search and return from a detail. Search should clear and the full catalog should remain searchable.
- [ ] Switch tabs during a workout. Check the selected highlight and timer on the installed iPhone app.
- [ ] Enter a specific equipment name and an exercise name in Other. Confirm suggestions remain appropriate.

## v80 staging checklist

- [ ] Search the exercise library, open a result and go back. The search should be empty. Press Done on the keyboard to dismiss it.
- [ ] Check the Home weekly card against the active routine and completed sessions.
- [ ] Check the centered Home header, Settings spacing, cardio-only start and unplanned workout.
- [ ] Check delete confirmation and Cancel using test data.

## v79 staging checklist

- [ ] Workout Details has no duplicate body viewer. Workout insights still opens the body viewer. Back does not return to Workout Complete.
- [ ] Tap the current tab while scrolled and verify it scrolls to the top. Long-press labels and verify they do not select. Text fields remain editable.
- [ ] Home shows centered REPWISE text only. With Viewport Colors open, the title and swipeable notices sit below the diagnostic panel.
- [ ] Start an unplanned workout, add an exercise, and test Discard workout, Cancel and Confirm discard.
- [ ] Create a routine, edit its day, add exercises and start it. For finish estimates, complete at least three sessions from that same workout day.
- [ ] Open Treadmill Run in the exercise library, start cardio only, log minutes or distance, finish and review history.
- [ ] Open strength and cardio exercise details and check performance history on the same page.
- [ ] In Settings, turn off Any equipment, select multiple items and add a misspelling under Other. Check that suggestions appear only after Add or Enter.
- [ ] Check duplicate suggestions, custom equipment removal and equipment prioritization.
- [ ] Clear workouts from Previous Sessions and Settings. Verify confirmation and that other settings remain.
- [ ] Reset data, check the confirmation notice and the reset button returning to its initial label. Use test data or export first.
- [ ] Delete a workout opened from Home, then one from Previous Sessions. Verify each returns to its source.
- [ ] Recheck v78 notification swipes, header clearance, navigation, rest timer and viewport diagnostics on the installed iPhone app.

---

## v78 notification and header review ? staging only

- Notices now follow upward swipes and dismiss upward. Downward drags do not move the notice.
- Increased the distance between notices and the status area. Mobile Home now centers the REPWISE name without the logo or subtitle; Settings remains accessible.
- [ ] Trigger an update warning during a workout, swipe it up, and check that downward dragging does not move it.
- [ ] Check the Home title and notice clearance on the installed iPhone app.
- [ ] If colored viewport diagnostics are visible, select Exit colors to return to the normal background.

---

## v77 equipment and mobile settings ? staging only

- Available equipment supports multiple selections and custom entries. Turn off Any equipment to reveal the choices. Matching exercises appear first while the full library remains available.
- Recognized equipment variations are mapped locally. Specific custom names are matched against catalog names and equipment labels.
- Removed the excess vertical gap in the mobile Theme selector.
- [ ] On iPhone, select multiple items, enter custom equipment, reopen Settings and check persistence.
- [ ] Check matching exercises appear first in the library and exercise picker, with other exercises still accessible.
- [ ] Check the Theme label and selector are close together on iPhone.

---

## v76 staging review

- Finish estimates require at least three matching saved sessions and use up to eight.
- Inset the selected navigation surface for balanced spacing at the dock edges.
- [ ] Check navigation edge spacing and dragging on iPhone.
- [ ] Verify no finish estimate with one or two matching sessions, and an estimate with three.

---

## v75 dock review

- [ ] From Home, expand navigation, then tap the compact rest clock. Confirm the workout opens with the rest controls expanded.
- [ ] Expand and collapse the dock repeatedly on each tab. Check equal spacing, a centered highlight and no icon bounce.
- [ ] Scroll over a bright purple button. Check the dock remains readable and its tint stays consistent.
- [ ] Compare the finish estimate with past sessions of the same workout and routine. Check No estimate when no matching history exists.
- [ ] Verify on the installed iPhone app. Browser emulation cannot establish physical touch feel.

---

## v74 dock review

- [x] Automated regression suites and local Edge touch/viewport checks passed.
- [ ] Drag each tab without holding. Reverse midway and release near a tab. Check the highlight settles under the icon.
- [ ] Switch between the timer and navigation repeatedly. Check both surfaces remain aligned during interruption.
- [ ] From Home, tap the timer, then tap its compact clock to return to the workout.
- [ ] Check workout name, routine, working sets left and the approximate finish time against your saved history. With no comparable history, check No estimate.
- [ ] Verify elapsed time and pause/resume on the installed iPhone app. Physical-device testing remains pending.

---

## v73 navigation and workout clock review

- [x] Node regressions and Edge 390 × 844 navigation, timer and shortcut checks passed.
- [ ] On iPhone, drag tabs immediately without holding. Check the end stretch, rebound and absence of text selection.
- [ ] Start a workout, skip a rest, tap the elapsed clock to expand navigation, then tap the compact clock to return to the workout.
- [ ] Navigate to each destination during a rest and check that the compact dock shows its icon.
- [ ] Check touch feel and PWA behavior on the installed iPhone app. Physical-device testing remains pending.

---

## v72 timer alignment review

- [ ] Check that the countdown, −30, +30, pause/resume and skip share a horizontal center line.
- [ ] Check the progress line has equal side insets and the paused label does not move the countdown.
- [ ] Try timer controls and navigation on the installed iPhone app, including narrow layouts.

---

## v71 review checklist (staging only)

- [x] 26 Node regression suites passed locally.
- [x] Edge emulation checked Settings at 320, 375, 390, 430 and 1100 pixels, both themes, and responsive preview.
- [x] Edge checked unique Units/Data Mode, full Automatic selector, downward dismissal, auto-dismissal and diagnostic controls.
- [x] Edge checked held tab dragging without early navigation, release navigation, edge-back cancellation and completion, and interrupted timer docking.
- [ ] On the installed iPhone app, verify initial headers are sharp below the status area and scrolling content fades beneath it.
- [ ] Swipe a notification down, cancel a short drag, and confirm ordinary notices disappear after roughly 2–3 seconds.
- [ ] Open Settings and PWA diagnostics. Check controls remain sharp and tappable, Units and Data Mode appear once, and Automatic is fully visible.
- [ ] During a workout, check the countdown has a little more left inset, then switch between timer and navigation repeatedly. Check touch feel, countdown accuracy and smoothness on the physical device.
- [ ] Hold and drag the navigation highlight, reverse direction during a scroll, and try a left-edge back swipe and cancellation.
- [ ] Verify the installed staging PWA updates and retains local workout data. Production remains unchanged.

---

## v70 mobile, motion and Settings refinement — staging only

- Reorganized Settings into grouped rows and dedicated Appearance and Training profiles screens. The glass control offers Off, Medium and Maximum, with a local live preview, pointer tracking, keyboard controls and locally persisted selection.
- Added locally stored training profiles with independent multiple equipment selections. The optional My equipment library filter matches recorded catalog equipment labels and aliases. Unspecified equipment is excluded when a selection is set. Catalog tags do not establish every accessory requirement.
- Added a staging-only Responsive preview under Settings. Automatic, iPhone 13 and Desktop use real iframe viewport widths. The preview shares staging browser storage and cannot emulate iOS WebKit, device pixel ratio, safe areas or installed PWA behavior.
- Refined the shared motion and material tokens, navigation indicator geometry and scroll reset. The previous indicator measured moving button rectangles while the dock resized. Percentage geometry now follows the dock without repeated position measurements. Hold-to-drag activates after 120 ms or deliberate horizontal motion.
- Rest controls remain independent overlays. Timer and workout storage logic are unchanged. Temporary banners use upward interactive dismissal and reading-time-aware expiry. Confirmation dialogs remain separate.
- Reduced mobile glass blur and reflection weight, removed text opacity changes during page transitions, and deferred glass background sampling until scrolling settles.
- All 25 CI regression suites passed locally. Edge emulation passed Settings, profile persistence, slider, preview, navigation, timer and notification checks at 320, 375, 390, 430 and 1100 CSS pixels. Light and dark themes were exercised. A headless dock sample recorded 40 intervals, p95 16.7ms, max 16.8ms, 24 layouts and 3.77ms layout time. Physical iPhone Safari/standalone rendering, touch feel and frame rate remain unverified.
- Native Apple Liquid Glass, system Clear/Tinted settings and Taptic Engine behavior are not exposed to this PWA. Reduced motion, contrast and transparency are honored when supported by the browser. Production main was not modified.

---
## v69 interaction refinement

- [x] Compact glass notifications dismiss automatically and follow a downward swipe.
- [x] Interactive edge-back preview tracks reversal and cancellation, with scroll restoration.
- [x] Long-press tab dragging settles on release and restores on cancellation.
- [x] Home left, timer right, icon controls, inset progress and coordinated CSS transitions.
- [x] 24 regression suites and isolated Edge gesture, glass and performance checks passed.
- [ ] Verify Safari edge gestures, animation feel and any available haptics on a physical iPhone.

---

## v68 navigation motion

- [x] Align timer and navigation surfaces at equal height, with Home on the right during rest.
- [x] Animate the Home circle into position and slide the tab selection highlight between destinations.
- [ ] Review motion and touch behavior on the physical iPhone.

---

## v67 floating rest and navigation

- [x] Rest timer and navigation exchange horizontal space in one floating row.
- [x] Home circle expands navigation without navigating. Countdown circle restores timer controls.
- [x] Coordinated interruptible transition and normal scroll-driven navigation retained.
- [x] Glass material, system appearance and supported accessibility preferences covered.
- [x] All 23 regression suites and isolated Edge phone-viewport checks passed.
- [ ] Verify installed iPhone appearance, touch targets and transition feel on physical hardware.

---

## v66 floating rest controls

- [x] Independent glass timer overlay with countdown, progress, −30, +30, pause and skip.
- [x] Rest navigation expands without changing tabs and can collapse again.
- [x] Timer continues across navigation and restores normal navigation on dismissal.
- [x] 22 CI suites and isolated Edge 390 × 844 rest-overlay browser checks passed.
- [ ] Physical iPhone standalone appearance, touch targets and animation to be reviewed on device.

---
## Current acceptance ? v65 edge-to-edge experiment

- [x] Add requested Apple status-bar metadata and retain viewport-fit=cover.
- [x] Size standalone root and shell with 100vh, with safe areas applied once to controls/content.
- [x] Record viewport units and launch samples in diagnostics.
- [x] Run 21 regression suites and isolated browser checks.
- [ ] Reinstall and confirm actual iPhone scroll content reaches the physical bottom.
- [ ] Compare fresh launch and settled viewport measurements.

---

## Current acceptance ? v64 viewport investigation

- [x] Capture requested viewport and safe-area measurements on demand.
- [x] Provide reversible per-layer background colors and a local copyable report.
- [x] Audit manifest, standalone metadata and worker/cache scope.
- [x] Preserve production caches during staging-worker cleanup.
- [x] Run 21 Node suites and isolated browser diagnostic checks.
- [ ] Obtain physical iPhone measurements and color screenshots.
- [ ] Determine the cause of the physical strip and verify any eventual fix on that device.

---

## Current acceptance ? v63 proportional navigation

- [x] Scroll-linked sizing holds intermediate values and reverses immediately.
- [x] Floating glass pill overlays the scrolling pane, with safe-area positioning and no separate footer.
- [x] Mobile shell uses dynamic viewport sizing and allows document overflow.
- [x] All 20 regression suites and isolated 390 ? 844 browser checks passed.
- [ ] Confirm the bottom edge and finger-following behavior on the physical iPhone Home Screen app. Record viewport diagnostics if a strip remains.
- [x] Production, workout data and anatomy untouched.

---

## Current acceptance ? v62 adaptive floating navigation

- [x] Floating pill stays over scrolling content and respects the safe area once.
- [x] Intentional downward and upward scrolls compact and expand the bar without moving its bottom anchor.
- [x] Reduced motion, browser mode, and simulated standalone viewport checks pass.
- [x] All 20 Node regression suites pass.
- [ ] Physical iPhone Home Screen and Safari bottom-edge behavior, touch responsiveness and safe-area appearance require device review.
- [x] No workout data, anatomy geometry, production, cloud sync or nutrition changes.

---

## Current acceptance — v51

- [x] Preserve v34 geometry and overall muscle recovery.
- [x] Show section targeting from logged working sets with qualitative catalog tags and selected date range.
- [x] Distinguish unavailable mappings from zero logged mapped sets; identify shared calf mappings.
- [x] Remove head-level recovery estimates from viewer and detail screens.
- [x] Run 13 Node suites and desktop browser checks for 60 section routes across both modes.
- [x] Check 390 × 844 emulated layout and shared viewer touch drag.
- [ ] Physical iPhone 13 Home Screen, Safari safe areas, touch smoothness and device performance remain unverified.
- [ ] Calibrated numeric section weights remain unavailable pending validated exercise-specific evidence.
- [x] Stage 8 DEFERRED — NOT STARTED. Production and cloud synchronization untouched.

---

## Current acceptance — v50 / v34

- [x] Verify supplied v34 archive SHA-256 and extract separately.
- [x] Install approved GLB verbatim and validate 33 selectable IDs against the registry.
- [x] Keep app features and PWA update lifecycle; increment cache to v50.
- [x] Compact routine cards, preview, active selection and historical snapshot isolation.
- [x] Section navigation, shared anatomy viewer, head-detail routes and compact muscle picker.
- [x] Responsive shell, settings/bodyweight spacing, two-band 365-day calendar.
- [x] Twelve Node regression suites pass.
- [ ] Browser sweep and deployment verification pending final results.
- [ ] Physical iPhone 13 standalone/Safari acceptance, touch feel and real safe areas.
- [ ] Numerical head-specific estimates require defensible quantitative exercise contributions; qualitative targets only today.
- [x] Stage 8 remains DEFERRED — NOT STARTED. Production and cloud sync untouched.

---

# REPWISE master spec checklist (NOT ready to release; do not publish)
Rule: one final release after all sections and a full test pass.

## Current Stage 1 closeout (2026-12-30)

This section is authoritative for the current status. Entries under earlier batches are historical checkpoints.

- [x] Existing v29 ZIP verified at `C:\Users\aidan\Documents\Codex\2026-12-30\new-chat\outputs\REPWISE-dev-v29.zip`: 2,569,950 bytes, SHA-256 `DC93CA31A44408B0F6AEB344EB952F88E3AFB3AA1EAD161728C5DCBB81D9C6A0`; opens/extracts and all 25 files match `49dd3f5`. v23–v28 and this archive were preserved.
- [x] Confirmed repository `swfv6ypjc2-collab/repwisev4`, current branch `staging`, app baseline `49dd3f55e556060c678076a9020e4f0a186143c8`; local and remote `staging` matched during inspection. `main` remains `0cd9fc36978c2b6cc2a259480a6cf535a8349678`.
- [x] Interactive Chrome responsive review at exactly 390 × 844 CSS pixels: startup to Home; Home, Training, History, Settings; Recovery and Most Trained front/back; model rotation/reset; Chest selection. The GLB rendered. This does not verify physical iPhone 13 or iOS Safari.
- [x] DevTools network review: 12 requests, 11 HTTP 200 and one expected service-worker HTTP 304; no failed requests. Direct byte comparison matched all 14 published app assets to the staging commit.
- [x] DevTools Console: 0 messages. DevTools Issues: 0 page errors, 0 breaking changes, 287 possible improvements; the listed finding is “A form field element should have an id or name attribute.”
- [x] Local regression checks: 10/10, 17/17, 11/11, 8/8, and 4/4 (50/50 total). Syntax checks passed for `anatomy.js`, `enhancements.js`, `extra.js`, `upgrade.js`, `v17.js`, and `sw.js`.
- [x] GitHub Actions run `52816674789` passed `test` and `deploy-staging` for app baseline `49dd3f5`. The documentation-only closeout commit’s Actions result is recorded in the final delivery report.
- [ ] iPhone 8 is available to the user, but Windows device enumeration found no connected iPhone. Physical Safari touch, 3D rotation/selection, scrolling, navigation, layout, Safari compatibility, Home Screen/PWA, and offline checks are pending. This session cannot control the phone.
- [ ] Optional remote inspection requires Safari on a connected Mac: enable iPhone Settings > Apps > Safari > Advanced > Web Inspector, connect and trust the Mac, then select the iPhone page in macOS Safari > Develop. Windows Apple Devices pairing alone does not expose Safari Web Inspector.
- [ ] Full master-spec audit and end-to-end acceptance. Stage 1.5 and Stage 2 have not started; wait for explicit user approval before either.

## Historical checkpoint: changed this session (sw cache v21)
- [~] 1.1 Supplied logo cropped into icon-180/192/512. repwise-logo.svg still old art.
- [~] 9.3 Weekly Plan: 7 columns fit at 390px (measured)
- [~] 18 Exercise search result rows no longer shrink/overlap (screenshot)
- [~] 18 Spacing under "Start an unplanned workout" (not visually checked)

## Not started / not audited
Sections 1.2, 2-8, 9.1-9.2, 10-17, rest of 18, 19-26.
Some may already exist in the code from earlier versions; audit before changing.

## Historical notes (superseded by Current Stage 1 closeout)
- Seen in testing: Workout notes section still in active workout (11.7 asks to remove).
- Existing tests/ not run (v16-2 expects an old cache name).
- Not tested on a physical iPhone; Chromium at 390x844 only.
- Needed: the Gemini anatomy reference image; Supabase project URL + anon key for sync.

## Batch 2 (cache v22)
- [x] 6.6 Past Sessions title (code change)
- [x] 11.5 One collapsed note per exercise; old set notes carried over; tested save/reload/completion
- [x] 11.6 Add Exercise, collapsed (tested collapsed by default)
- [x] 11.7 Active-workout notes/readiness removed (manual rest button kept)
- [~] 11.2 Warm-up shows "W"
- [x] 13.2 Finish already clears rest timer (tested state)
- Next: 6.3-6.5, 7-9, then anatomy (2), mappings and recovery (3)

## Batch 3 (development archive v25, cache v23)
- [x] Corrected GLB front/back depth order in rendering and surface picking (+Z anterior maps to near depth).
- [x] Added small release momentum and near-angle quarter-turn settling while preserving free rotation.
- [x] Recovery summary defaults to muscles with recorded training below 85% estimated recovery; a selected model muscle shows its own details; blank-area deselection returns to the default summary.
- [x] BODY_REMAINDER is not described as glutes; actual GLB has no separate glutes mesh.
- [x] Added GLB-backed depth, representative front chest / posterior trapezius picker, and rotation settling tests (11/11 passed).
- [x] Updated service worker cache to repwise-v23; all existing static checks pass (10/10 and 17/17).
- [ ] Browser visual and all-muscle hit testing, iPhone emulation, physical iPhone, PWA install, and offline checks remain outstanding.
- [ ] The full master spec remains incomplete; this archive is not a release build.

## Batch 4 (development archive v26, cache v24)
- [x] Standardized RIR choices to Failure, 1, 2, 3, and 4+ in routine, active-session, and history editing.
- [x] Migrated legacy numeric 4 values into the 4+ bucket without altering workout or set IDs.
- [x] Completed workout detail labels and recovery effort handling use the normalized 4+ value.
- [x] Added RIR regression coverage (8/8 checks passed).
- [ ] Interactive workflow testing and the full master specification remain outstanding.

## Stage 1 environment checkpoint (development archive v27)
Historical checkpoint; see the completed Stage 1 access and deployment section below for current status.
- [x] Confirmed `work/repwise` is the v26 continuation and the v26 archive is preserved.
- [!] Local preview attempted on 4173/8765 and 49152. 4173/8765 were unavailable; a high-port process was not reachable across execution sessions. Browser interaction remains unavailable.
- [!] A GitHub repository candidate was seen in Chrome but not verified because the tab showed an active upload state and recent user input.
- [ ] Git CLI / GitHub access, repository history inspection, push, staging deployment, public URL, console/network inspection, and desktop/mobile interactive tests remain outstanding.
- [ ] Stage 1 is incomplete; do not begin Stage 2.

## Historical Stage 1 access and deployment (v28 application baseline; superseded by Current Stage 1 closeout)
- [x] Confirmed repository `swfv6ypjc2-collab/repwisev4`; kept original history. `main` remains at `0cd9fc3`.
- [x] Reconciled the v28 application baseline; pushed `codex/reconcile-v28` at `9d57dfb`.
- [x] Pushed `staging` with `.github/workflows/repwise.yml`; the separate staging-path assembly is at `727c37a`.
- [x] Four regression scripts pass locally and in Actions: 10/10, 17/17, 11/11, and 8/8.
- [x] Switched Pages publishing to GitHub Actions and added `staging` to the existing `github-pages` branch allowlist.
- [x] Actions run `52810314634`: test and deploy-staging both succeeded.
- [x] Root app at `https://swfv6ypjc2-collab.github.io/repwisev4/` remains sourced from `main`; staging preview at `https://swfv6ypjc2-collab.github.io/repwisev4/staging/` is sourced from `staging`.
- [x] The root app, staging app, staging service worker, and bundled 3D model returned HTTP 200; browser review showed staging Home, Training, and History.
- [x] `main` remains unchanged at `0cd9fc3`; no force push occurred.
- [ ] Full master-spec audit, complete workflow validation, physical iPhone, PWA installation, and offline testing remain outstanding.
- [ ] Do not begin Stage 2 without the user's explicit approval.

## Stage 1.5 PWA updates

The staging baseline at afe78d62559e37a1f931458ce631b863984d736b contains the update popup, launch and resume checks, version comparison, per-build precaching and a safety check across open REPWISE pages. The worker waits for approval before activation. No anatomy model changes were made.

Local regression results were 10/10, 17/17, 11/11, 8/8, 4/4 and 10/10 for the six scripts in the workflow. Desktop Chrome previously exercised successive worker activations, the update prompt, and protection of an active workout and an unsaved measurement. A dismissal display issue was fixed and covered by a regression check. Desktop browser testing used a separate guest profile.

Physical iPhone installation, Home Screen launch and update behavior remain unverified. Offline recovery and storage preservation across all record types require further interactive verification. The automated worker tests cover failed precaching and retention of the old cache. Keep Stage 2, cloud sync and authentication deferred pending approval.
## Stage 1.5 fresh Test 1 checkpoint

The user reported physical iPhone diagnostics showing controlling v35, active v35, waiting None, update available No. The staging Tools heading now includes Test 1 and the worker build is v36. This is the first fresh automatic detection test. Physical popup timing, behavior and activation are pending the user's report. Do not advance to Test 2 or Stage 2 before approval. Production and anatomy are unchanged.
### Timing retry
The user reported the Test 1 popup appeared and v36 was active afterward. Timing and the activation mechanism were not recorded. A new v37 staging build is prepared solely to measure automatic popup timing. Physical result pending. Stage 2 remains paused.
### Test 1 timing and Test 2
The user reported the v36 to v37 popup appeared in less than one second on iPhone. The user tapped Update REPWISE, observed an automatic reload and reported v37 in diagnostics. Waiting status was not separately reported. Test 3 uses a new v38 build to observe full closure without either button. Physical result pending.
### Test 3 result and Test 4 preparation
The user reported no popup after fully closing and reopening the iPhone app. Diagnostics showed v38 and waiting None. The precise activation moment was not observed. Test 4 deploys v39 to test Maybe later and manual recovery. Physical result pending.
### Test 4 dismissal and deferred update retry
The user reported that the popup did not return after closing and reopening and that v39 loaded. Natural activation after closure is consistent with this result. The manual installation path was not tested because v39 was already active. v40 is prepared for a retry of Maybe later followed by Check for updates before closing. Physical result pending.
### Test 4 physical result
The user reported that the update popup returned after Check for updates, they pressed Update REPWISE, and PWA diagnostics then showed v40. This confirms the deferred update could be installed on the iPhone. The exact controlling, active and waiting fields were not separately reported. Test 3 observed no repeat popup after closure and v38 with waiting None. Stage 2 remains paused pending explicit approval.
## Stage 2 exercise catalog checkpoint

[~] Added 195 named exercises with stable IDs, equipment and movement metadata, variation families, estimated group contributions and qualitative head targets where identifiable. Existing names and saved workout records remain intact. New completed sets record an exercise ID alongside the existing name.

[~] The provisional r4 package contains 34 meshes and 33 selectable IDs. Its meshes cover both sides in a flat scene. The registry records actual metadata; group links list candidate meshes and do not assert head activation. The supplied geometry was not changed or integrated at this checkpoint.

[x] Catalog tests cover unique IDs, distinct variations, equipment, valid references and offline asset inclusion. Existing regression scripts pass. Browser search and full workflow verification remain pending because browser access is unavailable in this session.

[!] Most contribution weights derive from the existing group heuristics. Head targets are qualitative estimates and lack measured weights. Unspecified equipment, difficulty and instructions remain explicitly unavailable. Review mapping coverage before treating the catalog as complete.

[ ] Stage 3 shared anatomy integration and calculation validation remain pending.
[ ] Stage 4 dashboard work remains pending.
[ ] Stage 5 planning work remains pending.
[ ] Stage 6 active workout work remains pending.
[ ] Stage 7 history and insights work remains pending.
[ ] Stage 8 nutrition — DEFERRED — NOT STARTED. No nutrition work is authorized.
[ ] Stage 9 mobile acceptance and performance verification remain pending. Physical iPhone and camera checks require the device.
## Anatomy source audit — staging v42

The deployed v41 staging site loaded repwise_grouped_muscles.glb through anatomy.js. Its SHA-256 was 88AAAC79A8E65E5047FDA04F77A11ED6DE8A5561F89C2EB27718753E139AEE5B, matching the repository file at 08d6f671f25f39d1669d852fd4a0115602890946. The model was already present at commit 0cd9fc36978c2b6cc2a259480a6cf535a8349678. Its original source ZIP is not established by Git history.

The bundled model has 13 meshes, 14 nodes, one material and no glTF animation clips. Rotation is driven by the WebGL renderer. It supports grouped selection, not individual head or separate left/right selection. If loading or WebGL fails, the renderer displays an error.

The supplied C:\Users\aidan\Downloads\REPWISE-anatomy-v32-WIP-r4.zip (SHA-256 7EF4F12F3EFF9BB8BE5B87E54EA01F18FE3F5BCEE7C576D4B729DE4340F75EE4) was extracted separately under work/anatomy-r4-inspection. Its GLB has SHA-256 B5DCE18CD6F0B1731A6D931F201690949C246F8C153243D24856840A3936293B, 34 meshes and 33 selectable IDs. It has one material and no animation clips. This provisional WIP is not Claude's final handoff. Its geometry and IDs are not loaded by deployed staging. Paused experimental integration is preserved in the original local repository only.

The staging-only label appears after the bundled model loads successfully. No geometry, materials, update behavior or production files were changed. Final integration requires the reviewed Claude handoff, ID compatibility review and visual and interaction checks.

## Stage 2 revised catalog checkpoint — v43

This checkpoint supersedes the earlier 195-record coverage assessment. Browser review exposed 365 built-in names, including spelling and equipment variants, in the runtime library. The generator now covers all 365 and preserves the original 195 IDs and names through scripts/catalog-id-baseline.json. Existing aliases remain separate to preserve history and identity.

scripts/review-exercise-mapping.cjs records mechanics-based group assignments, qualitative stabilizers, supported subdivision participation or possible emphasis, and source references. Subdivision weights and stabilizer weights remain null. Group weights are heuristic estimates. The registry remains provisional and geometry is unchanged. Head targets exist for 189 records. Unsupported targets remain unavailable. Generic exercise names may leave equipment, laterality or difficulty unspecified. Difficulty estimates coordination and setup demands.

The review uses anatomical action references and selected squat, press, triceps and calf studies. It is a structured engineering review of typical execution, not an independent specialist certification or a measurement of muscle activation. Technique can change contributions. Source links are recorded per record.

An isolated desktop Edge session passed library equipment filtering, search, detail, routine selection, active workout entry, saving the exact set and persistence after reload. No runtime exceptions were observed. This does not establish physical iPhone behavior. tests/browser-smoke.cjs reproduces the smoke test with a disposable profile. Set REPWISE_BROWSER to use another Chromium executable.

## Stage 3 — provisional Claude r4 foundation, v44

The active staging viewer is anatomy/viewer.js and the unchanged r4 GLB is
anatomy/model.glb. Source and handoff instructions are in anatomy/README.md.
The previous application and legacy anatomy files remain in the repository.
No Claude source archive or working files were modified.

The viewer supports whole-group Home selection, detail selection, camera
framing and rotation. Recovery and Most Trained use logged sets and catalog
contributions. Most Trained supports week, previous week, 30/90 days and all
time. Head targets are qualitative. Numerical head estimates are unavailable.

Desktop Edge smoke testing passed model load, source label, Home detail mode,
Recovery, back view, real pointer hit testing, subdivision selection, library
search/filter, workout save/reload, recovery and Most Trained attribution,
and previous-week filtering. No runtime exceptions were observed. Regression
checks include the r4 model hash and all 33 registry IDs. Physical iPhone,
visual anatomy acceptance and final Claude geometry remain unverified.

## Stage 4 — dashboard checkpoint, v45

Home now prioritizes the planned workout or an in-progress session, displays
actual weekly activity, and links to Recovery, Most Trained, recent sessions
and progress screens. The existing anatomy carousel and settings remain
available. Weekly activity counts logged workouts and distinct training days.
Desktop browser smoke tests cover the dashboard and resuming a workout.
Physical iPhone layout acceptance remains pending.

## Stage 5 — routine planning checkpoint, v46

Training opens a vertical routine list. Opening a routine enters review,
without starting a workout. Routines can be created, renamed, duplicated and
deleted. Optional editable examples cover Push, Pull, Legs, Upper, Lower and
Full Body. Workout days and exercises can be reordered, days duplicated, and
weekly assignments follow reordered days. Existing local plans remain intact.
The day-name field is saved as it is edited.

Desktop Edge verified routine review, duplication and exercise reordering
alongside the existing workout save/reload flow. Exercise guidance uses
catalog text where available. No unverified demonstration videos were added.
Physical-device and broader planning acceptance remain pending.

## Stage 6 checkpoint — v47
Implemented working-set progress, historical record comparisons and conservative optional load guidance. Logged-set removal and finishing with entered but incomplete sets require confirmation. Estimated records use Epley only through 12 reps and exclude warmups; no automatic load changes. Historical units are converted using the existing unit helper.
Validation: full existing regression suite passed, 9 new performance checks passed, and isolated Edge smoke passed workout entry, completion, history, reload persistence and recovery. Dedicated physical-device acceptance and exhaustive interactive record/confirmation edge cases remain open. Stage 8 remains DEFERRED — NOT STARTED.
## Stage 7 checkpoint — v48
Added Home top-three Exercise Insights, full list, exercise detail and performance history with weight, repetitions, estimated strength and volume trends. Records remain variation-specific. History includes the current recurring schedule alongside recorded calendar history. Settings now store local training profile preferences, and beginner experience adds technique guidance. Fixed Home navigation from secondary screens.
Validation: all regression suites passed and isolated Edge verified insights navigation, chart screens, preference persistence, history and the previous smoke journey. Physical Safari acceptance and independent verification of every preference combination remain open. Stage 8 remains DEFERRED — NOT STARTED.
## Stage 9 and controlled visual restoration — v49
Claude r4 remains the visual reference. Home uses the compact four-metric grid and prominent Start Workout button, retains the weekly calendar strip, Past Sessions, recovery and insights. Training immediately shows the selected routine’s day cards and offers explicit routine selection. History starts with the calendar. Settings remain the newer experience. The r4 GLB is unchanged.
Routine switching saves the current plan and changes the active plan only. New workouts snapshot the routine ID and name. Existing history is never rewritten by switching. The full anatomy view supports first-tap selection and second-tap detail navigation in both Recovery and Most Trained. Head chips remain available. Drag, multi-touch, wheel and keyboard rotation invalidate repeat eligibility. Detail screens offer a return to full anatomy. Unmapped statistics remain unavailable.
Stage 9 includes viewport and safe-area adjustments, reduced-motion-aware navigation and keyboard handling. Desktop Edge and 390 × 844 emulation cover the app and offline reload. Physical iPhone Safari, standalone installation, keyboard/chrome behavior and final Claude anatomy approval remain unverified. Stage 8 is DEFERRED — NOT STARTED.
### Anatomy interaction acceptance
- [x] First clean tap selects a muscle and highlights the group.
- [x] Second clean tap on that group opens Recovery details in Recovery and training details in Most Trained.
- [x] Different groups select normally; movement, multi-touch, wheel and keyboard rotation cancel repeat eligibility.
- [x] Head chips and full-anatomy return remain available.
- [x] Automated gesture decision coverage includes all 16 selectable groups in both modes.
- [x] Isolated Edge mesh-picking sweep passed for all 16 groups in Recovery and Most Trained, including first selection, repeated selection, detail navigation and return.
- [ ] Physical iPhone touch, rotation, selection and Safari standalone acceptance.
### v49 verification results
The isolated Edge mesh sweep passed all 32 group/mode combinations, using visible projected triangle points and actual browser pointer events. The sweep also checked the accessible muscle picker and mode-specific detail button for every group. Automated tests cover switching between every pair of groups and rejecting drag, long press and multiple pointers. Geometry, muscle IDs and model SHA-256 are unchanged from r4. The picker also provides access when a surface is difficult to tap.
The 390 × 844 Chromium emulation checks viewport fit, navigation, touch rotation, service-worker control, offline reload and local storage. It cannot verify iOS Safari, actual Home Screen installation, Safari chrome or physical touch ergonomics. Final Claude anatomy and physical iPhone acceptance remain open.

## v52 Unified Insights

- [x] One Insights destination and persistent model across modes.
- [x] Recovery has no section controls. Most Trained exposes section targeting and counts.
- [x] Restore four Home Progress cards from the v34 reference.
- [x] Desktop browser emulation checks all 16 group pickers, section controls, expansion and navigation.
- [ ] Physical iPhone 13 standalone touch and safe-area verification.
- [x] Stage 8 deferred. Production untouched.

## v53 Home comparison

- [x] Remove only the Home viewer and retain the weekly calendar and dashboard actions.
- [x] Adjust Home card spacing and retain access to Insights.
- [ ] User preference between the v52 and v53 Home layouts remains open.

---

## v54 Light Mode refinement

Light-only styles clarify the Home week, Insights controls and surfaces, month calendar and 365-day activity grid. The WebGL background follows the theme without changing model geometry, colors or mappings. Removed the date-filter Clear button. Tapping the selected date again returns to recent sessions.

Desktop Edge at 1280 × 900 and emulated iPhone 13 at 390 × 844 were reviewed in both themes using an isolated sample workout. Physical iPhone standalone appearance remains unverified. Production and stored user data remain untouched.

## v55 Settings fixes

Version is the static app label v16.2. Staging Tools provides update checks and read-only worker diagnostics. The controlling build identifies the worker serving the page. Training Profile stores one set of local preferences. Only Beginner currently adds technique guidance to exercise insights. The other profile fields do not alter targets, exercise selection, recovery or history.

Native settings selects no longer trigger an unrelated full redraw on click. The default rest duration is fixed when recommendations are off and scales suggested periods relative to the 180-second baseline when on. Offline availability uses aligned, responsive spacing. Production and stored workout records are unchanged.

Verification included all six duration values in Edge at desktop and 390 × 844 in both themes, checking that the select remained connected and values persisted. The regression test executes the working-set completion handler and checks the timer duration. Physical iPhone testing remains unverified.

## v56 Custom rest duration

Recommended Rest Periods now precedes Default Rest Duration. The duration controls are dimmed and disabled while recommendations are enabled. When off, choose a preset or Custom and enter whole seconds (minimum 30). The fixed duration is preserved when recommendations are toggled. Recommended times use the independent exercise and history calculation. Manual rest restart also recalculates when recommendations are on.

## v57 Settings order

Units now appears above Data Mode. Version and PWA diagnostic behavior are unchanged.

## v58 Workout and Settings refinements

Recommended rest displays Automatic and disables the fixed duration while enabled. Fixed durations accept 15 seconds or more. Training Profile selects have more room for their labels. Workout pause freezes the rest countdown, completing a set resumes the workout, and finishing clears the timer and saves the session to History. The completion screen offers workout-specific anatomy insights, Home and confirmed discard. Home shows the three most recent sessions. Filled purple actions use white text on deeper purple.

Muscle Balance now uses slim, theme-aware tracks with purple fills. Percentages and muscle detail links are unchanged.

## Staging v59

- [x] Rest settings, workout pause/resume and completion, recent sessions, contrast and balance bars refined.
- [x] All 18 Node regression suites pass locally, including duplicate workout ID coverage.
- [x] Desktop and 390 × 844 emulated settings/workout flows checked in both themes.
- [ ] Physical iPhone and live WebGL interaction verification remain open.

## Staging v60

- [x] Compact statistics, grouped history, workout-scoped anatomy and three chest regions implemented.
- [x] Rest timer visibility and two-step discard updated.
- [ ] Physical iPhone verification of workout and 3D interactions.
- [x] Edge emulation at 390 × 844 in both themes checked timer lifecycle, discard confirmation, workout insights, history grouping and viewport fit using isolated synthetic data.
- [ ] On the installed iPhone app, check the Home indicator, bottom navigation and last scrollable card with no extra gap. Compare Safari tab behavior separately.
- [ ] On a physical iPhone, verify workout-specific 3D selection, rotation and supported head targeting.
- [x] Isolated deployed-staging browser smoke test loaded WebGL, dragged the model, selected Chest and its upper section, and checked Recovery has no head controls. No failed requests or uncaught exceptions were observed.
- [ ] Review the live staging interface in the user's Chrome tab. Desktop control returned “failed to activate captured window.”

## Staging v61

- [x] Restore compact floating navigation with safe-area-aware spacing.
- [x] Verify scroll bounds and navigation placement across Home, Training, Insights and History at 390 × 844 in Edge emulation.
- [x] Check timer pause, immediate resume, final-set removal and completion in an isolated browser.
- [x] Render the full anatomy surface while restricting workout-specific selection.
- [ ] Verify the installed iPhone Home Screen safe area, timer contrast and anatomy appearance in both themes.
