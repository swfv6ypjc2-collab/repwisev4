# REPWISE development handoff

## Project and version

REPWISE is a local-first workout tracking progressive web app intended primarily for Safari and Home Screen installation on iPhone 13, with a responsive desktop view. This is development archive **v26**, continued from v25. Keep the supplied v23 baseline and v24 continuation archives intact. Do not publish this build.

Cloud sync, accounts, Supabase, and native iOS features remain deferred.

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

## Verification completed

- Bundled static regressions: `verify-v16-1.cjs` **10/10 passed**; `verify-v16-2.cjs` **17/17 passed**.
- New `anatomy-hit-test.cjs`: **11/11 passed**. It reads the actual GLB, confirms the chest/trapezius depth direction, compiles the anatomy module, runs its picker against sampled chest and back geometry at front/back angles, and checks the rotation settling threshold.
- New `rir-options.cjs`: **8/8 passed**. It checks the allowed choices, history and active editing, the legacy normalization, and recovery effort handling.
- JavaScript syntax compilation passed for the inline application script and standalone scripts after these changes.
- v23, v24, and v25 backups remain preserved. The v26 archive is `REPWISE-dev-backup-v26.zip`. Its file listing and embedded HANDOFF / service-worker cache version were checked. The archive checksum is provided with the download link.

## Remaining work and limits

This is **not a completed acceptance build**. Full workflow verification and the rest of the master specification remain outstanding: review the full exercise catalogue's primary, secondary, and stabilizer mappings; validate workload/recovery math; test routine and weekly-plan edits, workout completion and discard, history, statistics, measurements, unit conversion, persistence/migration, timers, swipe actions, responsive layouts, PWA installation, and offline behavior. Existing screens and inherited checklists are not proof that all of these work end-to-end.

The GLB has 13 named meshes: `SHOULDERS`, `BICEPS`, `TRICEPS`, `FOREARMS`, `CHEST`, `ABS`, `TRAPS`, `LATS`, `LOWER_BACK`, `QUADS`, `HAMSTRINGS`, `CALVES`, and `BODY_REMAINDER`. It has no separate glutes mesh. This batch did not edit the GLB. Accurate glute segmentation cannot be claimed from the existing named meshes; do not map the whole remainder mesh to glutes. A reviewed geometry segmentation or an appropriate separate source mesh is still needed for individual glute selection.

Interactive browser testing was not completed. A loopback preview server could not be reached by the available in-app browser; the host Chrome CUA address-bar setter rejected an attempted navigation before the tab changed. Do not claim a browser-emulated iPhone test, physical iPhone test, PWA install test, offline test, or visual sign-off. No Git executable/history is available in this workspace, so branch and commit are not applicable. No production deployment occurred.

## Assets and configuration

The model, app icons, and logo files are present. Reference screenshots were supplied with the request but are not embedded in the project ZIP. No cloud credentials are needed or should be added in this phase.

## Next steps

1. Start a host-local preview in an isolated browser session that can access the workspace and verify 390 × 844 and desktop flows.
2. Verify the corrected 3D rendering visually from front, side, and back, and test every visible muscle by pointer. The automated test covers depth ordering, representative front/back points, and the yaw settling helper, not all mesh boundaries or touch behavior.
3. Complete end-to-end tests at 390 × 844 CSS pixels and desktop size, including data persistence and the full requested workflows.
4. Audit and correct every exercise mapping, then validate recovery/calculation behavior using actual records without resetting user data.
5. Investigate glute segmentation with an anatomically reviewed method; retain the current honest limitation unless accurate boundaries can be produced from the authorized model.
6. Update this handoff with observed evidence and create a final archive only after the remaining specification is addressed. Keep production unpublished until then.

## Publication status

Not published. Continue from v26, preserve local data and identifiers, and keep cloud synchronization deferred.
