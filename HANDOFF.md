## v82 staging only

Navigation selection now synchronizes the compact dock and indicator. Drag geometry is cached while stable. See OPTIMIZATION-REPORT.md.

## v81 staging only

Library batching, navigation DOM reuse and equipment suggestion corrections. See OPTIMIZATION-REPORT.md.

## v80 staging only

Refined Home weekly progress, search return behavior, header spacing, cardio entry, confirmation controls and rest setup. See OPTIMIZATION-REPORT.md for the ongoing verification log.

## v79 staging only

Workout Details no longer repeats the anatomy viewer. Interface text is nonselectable, and tapping the current tab scrolls to the top.

Added cardio-only and unplanned workout starts, routine creation repair, combined exercise details and performance history, equipment review suggestions, confirmed workout clearing and live workout discard. Deleting a workout returns to its source screen. Home uses a centered text-only title and diagnostic-aware notification placement.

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

## v75 timer return and stable navigation — staging only

- The compact rest clock expands and returns to the active workout in one tap, matching the workout clock shortcut. The full rest readout still expands navigation when tapped.
- Removed tab icon bounce and overshooting selection transitions. The selection stays in its equal-width slot as the dock expands. A stronger navigation tint reduces purple content bleeding through the glass.
- Finish estimates now require the same named workout and matching routine identity. Up to eight recent matching sessions supply the median elapsed time per working set. Remaining sets and elapsed time determine the approximate local finish time. Unmatched history produces No estimate.

---

## v74 dock interaction and workout timing — staging only

- Fixed pointer capture cancellation during touch dragging. The highlight and tab buttons now share equal relative slots and the same transform for drag and release. Removed pointer-triggered dock expansion and competing button-position transitions.
- Rest and workout clocks expand navigation on the first tap. Tapping the compact clock from another page returns to the active workout. Rest controls remain available when already in the workout.
- The expanded workout clock shows the workout, routine, remaining working sets and an approximate local finish time when comparable history exists. Estimates use median elapsed time per working set from up to eight matching sessions. Older records use rounded minutes, and new completions also store precise elapsed milliseconds. Missing history shows No estimate.
- All Node checks and the local 390 × 844 Edge touch tests passed, including drag, highlight alignment, timer return and narrow layout. A short headless sample recorded p95 16.7 ms and 24 layouts. Physical iPhone behavior remains unverified. Production was untouched.

---

## v73 navigation drag and workout clock — staging only

- Navigation now uses the current tab icon when condensed. Drag starts with horizontal movement, without a hold. Text selection and long-press callouts are suppressed on the dock. The highlight magnetically approaches slots, stretches at the ends and springs to the selected slot on release.
- While a workout runs without an active rest countdown, the floating dock shows elapsed workout time. Tap it to expand navigation, then tap the compact clock to return to the active workout. Rest controls take priority while a rest countdown is active.
- All Node regression suites and the local 390 × 844 Edge test passed, including immediate drag, edge stretch, final highlight alignment, the workout shortcut and current-tab icon. A short headless dock sample recorded p95 16.8 ms and 20 layouts. Physical iPhone touch feel and frame rate remain unverified. Production was untouched.

---

## v72 timer alignment (staging only)

- Aligned the expanded countdown and progress track to equal side insets. The four controls now share equal grid cells and a common center line. Narrow screens use a compact grid. The paused label sits below the countdown without shifting it.
- Timer behavior, navigation and stored data remain unchanged. Check alignment and touch targets on the installed iPhone app.

---

## v71 safe-area, gesture and Settings refinement (staging only)

- Added a decorative, non-interactive status-area backdrop on mobile. Initial scroll content starts below the safe inset with a small gap. Notifications and diagnostic panels remain separate foreground overlays. The diagnostic color banner previously began at the safe-area boundary and ordinary banners dismissed upward.
- Temporary notices now follow a downward drag, settle back on cancellation and normally dismiss after 2.6 seconds. Longer messages have up to five seconds. Escape, Enter or Space dismiss a focused notice. Diagnostic dialogs respect the top and bottom safe areas.
- Removed duplicate Units and Data Mode rows. Units remains in General and Data Mode appears in Data & storage. Widened the rest-duration selector and allowed the row to stack on narrow screens.
- Added a small leading inset to the expanded timer countdown, with a smaller inset on narrow screens. The compact countdown stays centered.
- Coalesced tab dragging into animation frames and cached tab bounds until resize. The dock now translates its navigation surface instead of animating left. Deferred and reused the swipe-preview stylesheet, and reused the existing snapshot during gestures. Background glass sampling is cancelled when superseded. The existing scroll-driven navigation, timer geometry and local data remain intact.
- Reviewed sampled frames from the three supplied recordings, including the Photos library and Instagram navigation. The samples support independent highlights and clear foreground controls. Exact native animation timing and physical iPhone performance cannot be established from these samples or desktop emulation.
- All 26 Node regression suites passed locally. Edge at 390 × 844 passed downward dismissal, diagnostic controls, tab hold/drag, edge-back cancellation and completion, timer interruption, and runtime checks. The broader Edge suite passed at 320, 375, 390, 430 and 1100 pixels in light and dark themes.
- A local headless dock sample before changes recorded 39 intervals, p95 16.7 ms, 23 layouts and 3.16 ms layout time. A later sample recorded 38 intervals, p95 16.7 ms, 23 layouts and 2.89 ms. These short samples vary and do not establish a physical-device frame rate. Installed iPhone safe-area behavior and touch feel still need review.
- Production and workout data were untouched.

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
## v69 interaction refinement (staging only)

- Added compact, swipe-dismissable glass status notices. Update checks during a workout leave the session and timer alone. The interactive update approval dialog remains available when it is safe to update.
- Edge swipes preview the previous view with proportional movement, parallax and cancellation. Existing back actions perform the actual navigation and restore the saved scroll position. Each tab retains its own preview trail. Browser-initiated back events clear the custom preview.
- Press and hold a navigation tab to drag the glass highlight. Release to navigate, or cancel to restore the selection. Vibration is requested only when the browser exposes it.
- Rest controls now place Home on the left and the timer on the right. The countdown is prominent, pause/resume and skip use icons, and the inset progress line uses a transform. Dock geometry transitions in CSS without per-frame JavaScript layout writes or glass sampling during the transition.
- All 24 CI suites passed. Isolated Edge tests covered touch input, cancellation, navigation, scroll restoration, toast dismissal and 320/390px layouts. One headless dock sample recorded 40 frame intervals, p95 16.7ms, max 16.8ms, 28 layouts and 4.2ms total layout time over the sample. These measurements do not establish physical iPhone performance.
- Native iOS haptics and system edge-gesture arbitration are not available to a PWA. Physical Safari/Home Screen behavior and touch feel remain unverified. Production and user data were unchanged.

---

## v68 navigation motion (staging only)

- Rest controls now grow on the left while the Home circle moves to the right. Both glass surfaces share the same height and bottom alignment. Expanded navigation remains on the right with the compact countdown on the left.
- A persistent selection highlight slides between all four tabs with a small spring overshoot. The selected icon settles with a subtle bounce. Reduced-motion preferences disable the decorative animation.
- Physical iPhone rendering and touch feel still require review. Production is unchanged.

---

## v67 coordinated rest timer and navigation (staging only)

- The rest timer and navigation share a single floating row. During rest, Home becomes an expansion control and the timer takes the remaining width. Expanding navigation condenses the timer to a tappable countdown. Neither action changes the current page.
- A 380 ms critically damped transition coordinates the overlay geometry and can reverse mid-transition. The normal proportional scroll animation remains in place. Timer state still uses the existing countdown and workout state.
- Shared glass styling adds translucent tint, subtle edge lighting, blur and sharp controls. Tint adapts to sampled CSS surface colors. The existing Appearance setting now includes System and follows color-scheme changes when selected. Contrast, reduced motion, forced colors and reduced transparency preferences are respected where exposed by the browser.
- All 23 CI regression suites passed. Isolated Edge tests at 390 × 844 and 320 × 568 verified overlay alignment, unchanged scrollport bounds, expansion and reversal, countdown visibility, pause/resume, skip, cross-page timer continuity, system appearance and accessibility emulation. No runtime exceptions were observed.
- Physical iPhone touch feel, WebKit rendering and installed-PWA accessibility behavior remain unverified. Safari may not expose reduced transparency or the system Clear/Tinted glass preference to web content. The PWA uses CSS glass and cannot reproduce native Liquid Glass exactly.
- Production and local workout data were not changed.

---

## v66 floating rest controls (staging only)

- The rest card previously occupied a flex row below the scrolling page. It now floats over the page with a translucent surface and blur, without changing the scrollport height. The −30 label is corrected.
- Starting a rest period condenses navigation to a Home-icon expansion control beside the timer. The control expands the four-tab navigation without navigating and can collapse it again. Skipping or expiry restores the normal navigation and its existing scroll interpolation.
- Rest time is based on the existing absolute end timestamp and remains visible across tabs while the workout runs. Pausing the workout or finishing its final set retains the existing timer safeguards.
- All 22 CI regression suites passed. An isolated Edge 390 × 844 simulation verified overlay positioning, unchanged scrollport bounds, navigation expansion and collapse, Home navigation with a live timer, pause/resume and skip. No runtime exceptions were observed. Physical iPhone rendering and touch feel remain unverified.
- Production and existing local data were not modified.

---
## Current checkpoint ? v65 standalone viewport experiment

- Restored Apple capable=yes and status-bar-style=black-translucent with viewport-fit=cover. Mobile installed mode uses 100vh for HTML, body and app shell together. Browser tabs retain 100dvh; safe-area padding stays on the scroll content and pill positioning only. Keyboard behavior retains visual-viewport sizing. Navigation animation and dimensions are unchanged.
- User reported 844 px screen, 797 px viewport, 47 px top inset and orange body-colored strip with green scroll content. Canvas background painting can extend beyond the scrollport. This does not establish that content can paint or receive input there.
- A reported 100vh workaround on one device motivates this experiment: https://livingsparks10.github.io/ios-pwa-status-bar-gap/. WebKit also tracks related standalone problems at https://bugs.webkit.org/show_bug.cgi?id=316008 and https://bugs.webkit.org/show_bug.cgi?id=313800. Behavior may depend on iOS and install-time configuration.
- Diagnostics now include 100vh, 100lvh, 100dvh, 100svh and launch samples through three seconds. Copy report after a fresh Home Screen installation and compare the visible strip.
- All 21 Node suites and isolated Edge standalone simulation passed. Physical iPhone rendering remains unverified. User said existing local data is not needed for reinstall. Production unchanged.

---

## Current checkpoint ? v64 physical viewport diagnostics (staging only)

- The reported bottom strip remains unresolved on the user's iPhone. No physical device measurements have been received. Desktop emulation cannot determine iOS compositor bounds.
- Settings ? Staging Tools ? PWA diagnostics ? Viewport measurements now exposes screen, window, visual viewport, document, shell, scroll bounds, safe areas, display mode, and metadata. Refresh and Copy report collect values locally. Show layer colors enables temporary HTML red, body orange, app blue and scroll green backgrounds. Next layer isolates each; Exit colors restores the normal appearance. Nothing is persisted or uploaded.
- The manifest specifies standalone display and a staging-relative scope/start URL. The HTML contains viewport-fit=cover and Apple web-app-capable metadata. No explicit Apple status-bar style is set. The worker precaches the complete staging asset set and reports its scope and caches in diagnostics.
- The old staging worker removed all repwise-prefixed caches on activation, including production's legacy namespace. v64 uses and cleans only repwise-staging-* caches. Legacy caches are preserved because their ownership can be ambiguous. Production source remains unchanged.
- The navigation retains its sizing and proportional scroll behavior, with a short time-based smoothing filter.
- 21 Node suites and isolated 390 ? 844 Edge checks passed, including real local service-worker registration, diagnostic controls and smooth proportional navigation. Physical iOS viewport, colors and touch feel remain unverified.
- A similar WebKit report is https://bugs.webkit.org/show_bug.cgi?id=313800. It does not establish the cause on this device. A native WKWebView host can control its frame, with signing and device testing required. No native wrapper was built.

---

## Current checkpoint ? v63 proportional floating navigation (staging only)

- The pill now interpolates its width, height, padding, icon size and selected indicator directly from scroll distance. It holds its intermediate position when scrolling stops and reverses immediately. Keyboard focus expands it; reduced-motion mode keeps it expanded.
- On mobile the app shell follows 100dvh with a 100vh fallback, and the document no longer has overflow hidden. The scroll pane fills the shell, while the navigation is independently fixed over the content. The bottom safe area positions the pill only; end-of-content clearance remains inside the scroll pane. The page background reaches the available viewport edge.
- The screenshot shows a hard cutoff, but its physical cause cannot be established from an image alone. WebKit reports standalone viewport shortfalls on some iOS installations. CSS cannot draw outside the viewport provided by iOS. Read-only measurements remain available under Settings ? Staging Tools ? PWA diagnostics ? Viewport measurements.
- All 20 Node suites passed. Isolated Edge at 390 ? 844 with simulated safe areas verified partial resizing, pause, reversal, minimum/maximum size, navigation overlays on all four tabs, scroll clearance, browser mode and reduced motion. Physical iPhone standalone positioning, touch feel and the reported strip remain unverified.
- Production, workout data and anatomy are unchanged. Stage 8 remains deferred.

---

## Current checkpoint ? v62 adaptive floating navigation (staging only)

- Restored edge-to-edge scrolling beneath the floating navigation. The mobile app shell fills the fixed viewport and uses the bottom safe-area inset once for navigation placement. Scroll clearance is reserved inside the scroll pane, not as an external footer.
- Navigation subtly narrows and shortens on intentional downward scrolling and expands on upward scrolling or at the top. Transitions respect reduced-motion preferences. Destinations and branding are unchanged.
- Removed the Apple black-translucent status-bar preference and duplicate root safe-area padding. A WebKit report describes a similar unreachable bottom strip in standalone mode with black-translucent, but the precise cause on the user's device is unconfirmed. Status-bar appearance may be managed by iOS.
- Read-only staging PWA diagnostics now includes expandable viewport measurements. Open Settings ? Staging Tools ? PWA diagnostics ? Viewport measurements. Close and reopen to refresh measurements. No user data is read by this panel.
- All 20 Node regression suites passed. Isolated Edge at 390 ? 844 with simulated safe areas passed navigation on Home, Training, Insights and History, scroll clearance, compact/expand, browser-mode positioning and reduced motion. This is browser emulation, not physical iOS testing.
- Physical iPhone Home Screen and Safari verification remain open. If a gap persists, record the viewport measurements and iOS version. Do not clear site data or uninstall to force an update.
- Reference https://bugs.webkit.org/show_bug.cgi?id=313800 and https://bugs.webkit.org/show_bug.cgi?id=317153. Production and local workout data are untouched. Stage 8 remains deferred.

---

## Current checkpoint — v51 / anatomy v34

- Staging only. The approved v34 GLB remains verbatim. Its source ZIP and hash are recorded in the previous checkpoint below.
- Most Trained section details show logged working-set exposure for catalog-tagged sections in the selected period. Each exercise shows its qualitative role, note and logged set count. Multiple sections can share a set. These counts do not measure muscle activation or represent a percentage split.
- Unsupported section mappings are marked unavailable. Group-only sets are counted separately as unclassified. The two gastrocnemius heads share a whole-muscle tag and cannot be distinguished by this catalog.
- Recovery remains at the overall muscle level. Section pages show anatomy and direct users to Most Trained for targeting. No head recovery estimates are displayed.
- The catalog has 365 exercises, 189 with qualitative section tags and zero numeric head weights. Reliable comparative weights would require exercise-specific, normalized and comparable measurements, technique and range-of-motion definitions, and a validated method for combining them with logged sets. Acute EMG is not a validated measure of long-term growth or a precise activation share.
- Evidence for cautious regional interpretation includes the bench-press review at https://www.mdpi.com/2076-3417/13/8/5203/ and methodological limitations at https://pmc.ncbi.nlm.nih.gov/articles/PMC7594523/ and https://pubmed.ncbi.nlm.nih.gov/35006527/.
- All 13 Node regression suites passed. Edge desktop automation exercised 60 section routes across Recovery and Most Trained with a seeded incline/flat press history. At 390 × 844 CSS pixels, shared-viewer touch drag, section navigation, routine selection and layout checks passed in emulation.
- Physical iPhone standalone, Safari viewport changes, touch feel and WebGL performance remain unverified on hardware. Browser tests cannot establish those results.
- Stage 8 remains DEFERRED — NOT STARTED. Production, Supabase and cloud sync remain untouched.

---

## Current checkpoint — v50 / approved anatomy v34

- Staging only. The approved `REPWISE-anatomy-v34.zip` SHA-256 is `15e7d3a5ee8362124b7d8a5a82eb03deccc13c27a69d3b046b137b195d62a2cf`. The archive was extracted separately and preserved.
- The GLB is copied verbatim to `anatomy/model.glb` and the legacy asset path. Its SHA-256 is `14a9edd6cb9c91866b7bbdf7622b2735de2e1b1fe860afa74aeab548c51437dd`. The registry retains the 33 selectable IDs and the viewer uses the v34 connected-component calf partition. No source geometry was edited.
- Home uses one shared WebGL viewer. All views share camera and gesture behavior, frame-scheduled drag rendering, cached color uploads and disposal of detached contexts. Two-finger zoom/tilt and Ctrl-wheel zoom are supported. Horizontal drag does not select a muscle.
- Routine cards lead to previews with expandable exercise lists, edit/reorder/start controls and a collapsed weekly plan. Selecting a routine does not change the active routine until explicitly requested. Completed workouts retain their original routine snapshots.
- Bottom tabs retain section state and return one level when pressed inside their section. Root presses do nothing. The activity calendar uses two consecutive bands of 365 total days without horizontal scrolling.
- The mobile app shell uses a dynamic viewport and a separate navigation row with safe-area padding. Settings and bodyweight spacing were refined. Physical iPhone Safari and Home Screen behavior remain unverified.
- Exercise catalog head targets are qualitative. No numerical head weights are present, so head-level activation and recovery estimates are unavailable. The interface shows logged qualitative targets without inventing estimates. Unmodeled deep anatomy is identified in the viewer.
- Stage 8 remains deferred. Production, cloud sync and Supabase remain untouched.

Automated regression: all 12 Node suites passed. Browser interaction and deployment verification are recorded in the final verification section when complete.

---

# REPWISE development handoff

## Project and version

REPWISE is a local-first workout tracking progressive web app intended primarily for Safari and Home Screen installation on iPhone 13, with a responsive desktop view. The current Stage 1 app source is at `49dd3f55e556060c678076a9020e4f0a186143c8` on `staging`; the GitHub Pages staging preview is at `/staging/`, and the root Pages site remains sourced from `main`. Stage 1 added GitHub Actions checks and a separate staging deployment, fixed the daily Statistics date-key regression, and refreshed the service-worker cache. The v23–v28 archives remain preserved in `C:\Users\aidan\Documents\Codex\REPWISE-DEV\archives`. Stage 1.5 and Stage 2 have not started.

Cloud sync, accounts, Supabase, and native iOS features remain deferred.

## Current Stage 1 closeout (2026-12-30)

This section is the current Stage 1 record; older checkpoints below are retained as history and may describe earlier test status.

- Repository: `https://github.com/swfv6ypjc2-collab/repwisev4`; branch `staging`; the verified app baseline is `49dd3f55e556060c678076a9020e4f0a186143c8`. The local and remote `staging` heads matched during inspection. `main` remains `0cd9fc36978c2b6cc2a259480a6cf535a8349678`.
- Staging: `https://swfv6ypjc2-collab.github.io/repwisev4/staging/`. The root Pages URL remains `https://swfv6ypjc2-collab.github.io/repwisev4/` and is sourced from `main`.
- Existing v29 archive: `C:\Users\aidan\Documents\Codex\2026-12-30\new-chat\outputs\REPWISE-dev-v29.zip`, 2,569,950 bytes, SHA-256 `DC93CA31A44408B0F6AEB344EB952F88E3AFB3AA1EAD161728C5DCBB81D9C6A0`. It opens and extracts; all 25 extracted files match commit `49dd3f5`. This archive and v23–v28 were preserved unchanged. The separate final Stage 1 archive is recorded in the delivery report.
- Interactive review used Chrome responsive emulation at exactly 390 × 844 CSS pixels. The startup screen appeared and transitioned to Home. Home, Training, History, and Settings opened; Recovery and Most Trained rendered with the GLB, switched front/back, rotated/reset, and accepted muscle selection. Chest selection displayed its no-sets detail; the existing Triceps training data remained visible. This is viewport emulation, not physical iPhone 13 or iOS Safari testing.
- Browser network review recorded 12 requests: 11 returned HTTP 200 and the service-worker revalidation returned HTTP 304. No failed requests were observed. The app page, scripts, manifest, icons, and 4.3 MB GLB loaded. A direct byte comparison confirmed all 14 published app assets match the blobs at the verified staging commit.
- DevTools Console showed 0 messages during the review. DevTools Issues showed 0 page errors, 0 breaking changes, and 287 possible improvements, including the finding “A form field element should have an id or name attribute.” This is an outstanding markup/accessibility improvement; it is not a console error.
- All five local regression scripts passed: `verify-v16-1.cjs` 10/10, `verify-v16-2.cjs` 17/17, `anatomy-hit-test.cjs` 11/11, `rir-options.cjs` 8/8, and `stats-date-key.cjs` 4/4 (50/50 total). `node --check` passed for `anatomy.js`, `enhancements.js`, `extra.js`, `upgrade.js`, `v17.js`, and `sw.js`. GitHub Actions run `52816674789` passed both `test` and `deploy-staging` for app baseline `49dd3f5`; the documentation-only closeout commit has its own workflow result in the delivery report.
- The iPhone 8 is available to the user but was not connected to this Windows computer during inspection; Windows reported no present Apple/iPhone device. No physical iPhone 8 Safari, touch, layout, Home Screen, offline, console, or network result is claimed. The user can open staging manually in Safari to test touch, drag rotation, muscle selection, scrolling, navigation, and PWA behavior. USB connection does not give this session control of the iPhone.
- Apple’s supported Safari Web Inspector workflow requires Safari on a connected Mac: enable iPhone Settings > Apps > Safari > Advanced > Web Inspector, connect and trust the Mac, then choose the iPhone page in Safari on macOS under Develop. The inspected page and Home Screen web app can then expose DOM, console, and network details. A Windows Apple Devices pairing is not a substitute for this Mac Safari inspector. Until a Mac is available or the user supplies screenshots/recordings and inspector results, the physical-device checks stay pending.
- Stage 1 does not complete the master specification. Full exercise mapping/calculation and workout-flow acceptance, physical iPhone/Safari, Home Screen installation, offline behavior, and broad persistence/migration checks remain outstanding. The iPhone 13 390 × 844 CSS viewport remains the primary design target; iPhone 8 is supplemental. Do not start Stage 1.5 or Stage 2 without explicit approval.

## Project structure

- `index.html` — application shell, styles, initial app logic, and base views.
- `body.js` — packed application data / exercise catalogue payload.
- `anatomy.js` — WebGL loader, renderer, selection, and camera controls for the bundled model.
- `enhancements.js`, `upgrade.js`, `extra.js`, `v17.js` — layered features and navigation/data enhancements.
- `repwise_grouped_muscles.glb` — the anatomy model used by the renderer.
- `manifest.json`, `sw.js`, `icon-*.png`, `repwise-logo.svg` — PWA configuration and branding assets.
- `tests/` — inherited regression checks, anatomy depth / hit-test checks, and RIR choice / migration checks.
- `README-REPWISE-v16.md`, `IMPLEMENTATION-STATUS-v16.md`, `REPWISE-CHECKLIST.md` — inherited notes; treat old completion claims as historical unless reverified.

## Changes in v25

- Fixed the GLB front/back depth convention. The supplied mesh data places anterior chest vertices at positive Z and posterior trapezius/back vertices at negative Z. The WebGL shader previously mapped positive Z farther away, causing the back surface to render and win hit tests over front-facing muscles. Rendering now maps model +Z to the near plane, and hit testing chooses the same nearest surface.
- Recovery and Most Trained continue to use the same GLB and picker. The picker is now a shared pure function used by pointer hit testing and exposed to the test harness.
- Drag rotation now carries a small release momentum and only eases to a quarter-turn when it is already close, preserving free rotation between angles.
- Recovery now shows only logged muscles below the recovered threshold by default. Selecting a segmented muscle in the 3D viewer replaces that panel with the selected muscle's estimate; tapping blank model area or non-control space around the viewer clears it. Muscles without data remain selectable and show a no-data message. `BODY_REMAINDER` is explicitly described as unsegmented instead of being mislabeled as glutes.
- Bumped the service-worker cache name to `repwise-v23` for this update and aligned the regression expectation.

## Changes in v26

- Standardized RIR choices across active workouts, routine editing, and completed-workout editing to Failure, 1, 2, 3, and 4+. Removed the separate 4 choice.
- Added normalization for saved numeric 4 RIR values into the 4+ bucket. Workout IDs and set IDs are retained. Recovery stimulus now uses one effort band for 4+.
- Completed workout details display the normalized RIR label, and editing uses the same constrained select control.
- Added `tests/rir-options.cjs`; updated earlier checks to expect the required choice set. Bumped the service-worker cache name to `repwise-v24`.

## Stage 1 environment checkpoint (v27)

> Historical checkpoint: the access and preview blockers below were resolved in the later Stage 1 access and deployment checkpoint.

- Confirmed the working project directory is `C:\Users\aidan\Documents\Codex\2026-12-30\new-chat\work\repwise`; compared it with v25 and confirmed v26's RIR changes are present. v23, v24, v25 and v26 ZIPs are preserved.
- [x] Compared the current source tree against v26: application, assets, and tests match v26; only `HANDOFF.md` and `REPWISE-CHECKLIST.md` differ for this v27 environment checkpoint.
- [x] Confirmed source/assets/tests and v26 baseline files are present.
- [!] Interactive local preview is still blocked. The in-app browser request to `127.0.0.1:4173` timed out. Port 8765 could not be bound (Windows reported address in use). High loopback ports bind in one PowerShell process, but a Python server kept in a long-running execution session could not be reached from a separate PowerShell request; a short-lived server responded only inside the same command and was gone on the next call. This points to execution-session/process network isolation plus the original port conflict; the app itself has not been shown to fail to serve.
- [!] Chrome CUA was blocked by detected live user input while Chrome showed a GitHub `/upload` page. The visible URL included `github.com/swfv6ypjc2-collab/repwisev4/upload`; this is only an unverified repository candidate. The page was not interacted with. Repository ownership, visibility, current branch, and history have not been verified.
- [ ] No Git executable or GitHub CLI is available on PATH or at the checked common installation paths; this extracted folder has no `.git` metadata. No GitHub connector or deployment-provider tool is available in this session.
- [ ] No Git remote, commit, GitHub push, staging deployment, or public website URL has been established.
- The project is a static app, but the ZIP contains no GitHub Actions, Pages, Netlify, Vercel, or other deployment configuration. Do not infer a deployment from the app's PWA service worker.

## Historical Stage 1 access and deployment checkpoint (v28 code baseline; superseded above)

- [x] Confirmed the intended repository: `https://github.com/swfv6ypjc2-collab/repwisev4`.
- [x] Preserved existing Git history: `fb2d5ab` (`Initial commit`) and `0cd9fc3` (`Add files via upload`). `main` remains unchanged at `0cd9fc3`.
- [x] Reconciled v28 app source/assets with the repository, retained the remote `README.md`, and moved the four existing test scripts into `tests/`. Reconciliation commit `9d57dfb` is on `codex/reconcile-v28`.
- [x] Created and pushed `staging` from `codex/reconcile-v28`. Commit `b51c957` added the initial workflow; `727c37a` updates it to preserve the root site and add a separate staging path.
- [x] GitHub Actions runs all four regression scripts on `staging` pushes and pull requests. A staging push deploys only after the test job succeeds.
- [x] GitHub Pages now uses the Actions workflow. The `github-pages` environment permits `main` and the exact `staging` branch.
- [x] Actions run `52810314634` completed successfully. Both `test` and `deploy-staging` concluded `success`.
- [x] The root Pages URL `https://swfv6ypjc2-collab.github.io/repwisev4/` and separate staging preview `https://swfv6ypjc2-collab.github.io/repwisev4/staging/` returned HTTP 200 with the expected REPWISE title. The staging service worker and bundled GLB also returned HTTP 200.
- [x] Browser review of the staging path showed Home, Training, and History. Home includes the recovery and Most trained anatomy views. An earlier 390px review found no horizontal overflow and observed the 3D model render.
- [x] The workflow assembles the root site from `main` and places the v28 app files from `staging` under `/staging/`. The prior root Pages content is preserved; the preview has a distinct path.
- [x] No force push was used. `main` remains unchanged at `0cd9fc3`.

## Verification completed

- [x] The four regression scripts passed on the reconciled v28 code and in GitHub Actions run 52810314634: `verify-v16-1.cjs` **10/10**, `verify-v16-2.cjs` **17/17**, `anatomy-hit-test.cjs` **11/11**, and `rir-options.cjs` **8/8**.
- [x] The main page, staging page, staging service worker, and bundled model returned HTTP 200. Browser review confirmed Home, Training, and History load at `/staging/`.
- [x] The Actions workflow and deployment are configured on the pushed staging branch; the source branch main was not modified.

- Bundled static regressions: `verify-v16-1.cjs` **10/10 passed**; `verify-v16-2.cjs` **17/17 passed**.
- New `anatomy-hit-test.cjs`: **11/11 passed**. It reads the actual GLB, confirms the chest/trapezius depth direction, compiles the anatomy module, runs its picker against sampled chest and back geometry at front/back angles, and checks the rotation settling threshold.
- New `rir-options.cjs`: **8/8 passed**. It checks the allowed choices, history and active editing, the legacy normalization, and recovery effort handling.
- JavaScript syntax compilation passed for the inline application script and standalone scripts after these changes.
- v23, v24, and v25 backups remain preserved. The v26 archive is `REPWISE-dev-backup-v26.zip`. Its file listing and embedded HANDOFF / service-worker cache version were checked. The archive checksum is provided with the download link.
- v26 results above were historical until this reconciliation. The four scripts were successfully rerun on the v28 reconciliation branch, with the results recorded in the Stage 1 checkpoint.

## Remaining work and limits

Stage 1 GitHub setup and deployment are complete. REPWISE is **not a completed acceptance build**: the master specification still needs its full audit and end-to-end testing. Remaining checks include exercise catalogue primary/secondary/stabilizer mappings; workload and recovery calculations; routine and weekly-plan edits; workout completion and discard; history, statistics, measurements, unit conversion, persistence and migration; timers; swipe actions; responsive layouts; PWA installation; and offline behavior.

The GLB has 13 named meshes: `SHOULDERS`, `BICEPS`, `TRICEPS`, `FOREARMS`, `CHEST`, `ABS`, `TRAPS`, `LATS`, `LOWER_BACK`, `QUADS`, `HAMSTRINGS`, `CALVES`, and `BODY_REMAINDER`. It has no separate glutes mesh. This setup did not edit the GLB. Accurate glute segmentation cannot be claimed from the existing named meshes; do not map the whole remainder mesh to glutes. A reviewed geometry segmentation or an appropriate separate source mesh is still needed for individual glute selection.

Chrome responsive review at 390 × 844 CSS pixels is now recorded above. It does not establish physical iPhone 13 or iOS Safari compatibility. Physical iPhone 8 testing, Home Screen/PWA installation, offline behavior, and full workflow acceptance have not been completed. Stage 1.5 and Stage 2 have not started. Cloud sync, accounts, Supabase, and native iOS features remain deferred.

## Assets and configuration

The model, app icons, and logo files are present. Reference screenshots were supplied with the request but are not embedded in the project ZIP. No cloud credentials are needed or should be added in this phase.

## Next steps

1. User manually reviews the staging URL in iPhone 8 Safari and records iOS version, touch/model behavior, layout, navigation, Home Screen launch, and any failures. For console/network capture, use the Apple-supported connected Mac Safari Web Inspector workflow described above.
2. Continue only the remaining Stage 1 audit and end-to-end checks on `staging`, committing and pushing major updates so the regression gate runs.
3. Keep iPhone 13 at 390 × 844 CSS pixels as the primary layout target and iPhone 8 as additional real-device coverage.
4. Do not start Stage 1.5 or Stage 2 until the user explicitly approves it.

## Historical publication checkpoint (superseded by Current Stage 1 closeout)

The production/root Pages path `https://swfv6ypjc2-collab.github.io/repwisev4/` is assembled from `main`; the review preview `https://swfv6ypjc2-collab.github.io/repwisev4/staging/` is assembled from `staging`. Actions run `52810314634` passed tests and deployment. `main` remains unchanged at `0cd9fc3`; the staging workflow update is pushed at `727c37a`. Preserve local data and identifiers, and keep cloud synchronization deferred.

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
### v49 verification results
The isolated Edge mesh sweep passed all 32 group/mode combinations, using visible projected triangle points and actual browser pointer events. The sweep also checked the accessible muscle picker and mode-specific detail button for every group. Automated tests cover switching between every pair of groups and rejecting drag, long press and multiple pointers. Geometry, muscle IDs and model SHA-256 are unchanged from r4. The picker also provides access when a surface is difficult to tap.
The 390 × 844 Chromium emulation checks viewport fit, navigation, touch rotation, service-worker control, offline reload and local storage. It cannot verify iOS Safari, actual Home Screen installation, Safari chrome or physical touch ergonomics. Final Claude anatomy and physical iPhone acceptance remain open.

## v52 staging — Unified Insights

- Home Progress cards restore the four-card structure from the supplied Claude v34 implementation, including icons and labels.
- Bottom navigation now has Home, Training, Insights and History. Recovery and Most Trained share one persistent canvas. Mode changes retain the canvas and camera.
- Recovery shows overall muscle estimates only. Most Trained shows section tags and logged working-set exposure. Chest presents clavicular and sternocostal groups using the existing meshes without changing geometry. Missing mappings remain unavailable.
- Desktop Edge at 390 × 844 passed navigation, all 16 group picker routes, section selection, recovery expansion/collapse, canvas persistence and emulated touch rotation. Physical iPhone standalone and touch feel remain unverified.
- Production and local data were not modified. Stage 8 remains deferred.

## v53 Home comparison

Home omits the anatomy viewer and retains the weekly calendar, workout action, metrics, sessions, Progress cards and exercise insights. Open Insights remains available. The shared viewer and Insights implementation are unchanged. This is a staging comparison. The v52 commit preserves the previous Home layout for restoration.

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

## Staging v59 — workout completion and visual refinements

- Default rest duration supports custom values from 15 seconds. Recommended rest periods disable the duration selector and show Automatic. Training profile selectors accommodate their full labels.
- Pausing a workout pauses its rest timer; completing a set resumes the workout. The last set and workout completion clear the timer. Completion saves to history once and offers Return home, Workout insights and confirmed Discard workout.
- Home Past Sessions shows the three most recent sessions. Filled lavender controls use white text. Muscle Balance uses a slim purple fill and theme-aware track.
- A regression caught duplicate workout IDs when two completions occur in the same millisecond. New workout IDs are now checked against history before saving.
- All 18 Node regression suites pass locally. Desktop and 390 × 844 browser emulation checked settings and workout flows in both themes. WebGL was disabled for these automated UI checks; physical iPhone behavior and live 3D interaction remain unverified.
- Staging only. Production and anatomy assets remain unchanged.

## Staging v60 — workout review and statistics

- Rest countdown is shown only in the running workout screen and cleared after the final set or finish. Paused countdown state is retained.
- Workout details and insights use the selected session’s mapped muscles. Unmapped muscles cannot be selected. Section tags indicate qualitative emphasis and do not measure activation. Chest has upper, middle and lower regions.
- Statistics shows three rows per section with expandable lists; priority muscles appear first in group statistics. Manually favorited exercises are omitted from training highlights. Trend curves interpolate recorded points.
- History groups existing workouts by year and month. Production and the source anatomy geometry remain unchanged.
- Physical iPhone verification remains open.
- Mobile layout now puts the navigation in the viewport flex layout and applies the bottom safe area once. The installed display mode is detected separately from Safari browser mode. Keyboard resizing uses the visual viewport when an input is focused.
- Workout model regions without a direct catalog-to-model match are identified in the workout insights panel. No geometry or stored workout data was changed.
- Local Edge browser emulation at 390 × 844 passed light and dark workout, history, statistics and viewport checks with synthetic data. The light run simulated standalone detection. WebGL was disabled for these automated interaction tests, so physical Home Screen layout and live 3D interaction still need review.
- A separate isolated Edge smoke test against deployed staging loaded the WebGL model, responded to drag, selected Chest, switched modes and selected the upper chest section. No browser exceptions or failed requests were observed. The user's Chrome window could be inspected but could not be activated by the desktop control tool.

## Staging v61 — navigation, timer and anatomy visibility

- Restored the floating navigation styling from v59, with a compact mobile height and a single safe-area calculation. Content scrolls behind the translucent bar and has enough end padding to clear it. The timer has its own row.
- The v60 navigation had become a full-width flex row with safe-area padding. The restored pill extends its background slightly into the safe area while keeping controls above the home indicator.
- Rest timer colors now follow Light Mode. Resuming updates it immediately. Checking the final planned set clears it even when earlier sets were skipped, and stale timers cannot return on completion.
- The workout-scoped viewer previously omitted unworked meshes from rendering, leaving holes in the surface. It now renders the full opaque model and limits picking separately. Neutral lighting and contrast were improved without changing the GLB.
- Edge emulation at 390 × 844 with a simulated 47px top and 34px bottom inset checked navigation and scroll bounds on Home, Training, Insights and History, plus timer pause, resume, final set and completion. Physical iPhone verification remains open.
