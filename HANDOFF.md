# REPWISE development handoff

## Project and version

REPWISE is a local-first workout tracking progressive web app intended primarily for Safari and Home Screen installation on iPhone 13, with a responsive desktop view. This is the **v28 code baseline** with Stage 1 GitHub Pages setup in progress. Keep the supplied v23 baseline and v24 continuation archives intact. v25 through v28 remain preserved as ZIPs outside this repository. Do not start Stage 2.

Cloud sync, accounts, Supabase, and native iOS features remain deferred.

## Project structure

- `index.html` â€” application shell, styles, initial app logic, and base views.
- `body.js` â€” packed application data / exercise catalogue payload.
- `anatomy.js` â€” WebGL loader, renderer, selection, and camera controls for the bundled model.
- `enhancements.js`, `upgrade.js`, `extra.js`, `v17.js` â€” layered features and navigation/data enhancements.
- `repwise_grouped_muscles.glb` â€” the anatomy model used by the renderer.
- `manifest.json`, `sw.js`, `icon-*.png`, `repwise-logo.svg` â€” PWA configuration and branding assets.
- `tests/` â€” inherited regression checks, anatomy depth / hit-test checks, and RIR choice / migration checks.
- `README-REPWISE-v16.md`, `IMPLEMENTATION-STATUS-v16.md`, `REPWISE-CHECKLIST.md` â€” inherited notes; treat old completion claims as historical unless reverified.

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

- Confirmed the working project directory is `C:\Users\aidan\Documents\Codex\2026-12-30\new-chat\work\repwise`; compared it with v25 and confirmed v26's RIR changes are present. v23, v24, v25 and v26 ZIPs are preserved.
- [x] Compared the current source tree against v26: application, assets, and tests match v26; only `HANDOFF.md` and `REPWISE-CHECKLIST.md` differ for this v27 environment checkpoint.
- [x] Confirmed source/assets/tests and v26 baseline files are present.
- [!] Interactive local preview is still blocked. The in-app browser request to `127.0.0.1:4173` timed out. Port 8765 could not be bound (Windows reported address in use). High loopback ports bind in one PowerShell process, but a Python server kept in a long-running execution session could not be reached from a separate PowerShell request; a short-lived server responded only inside the same command and was gone on the next call. This points to execution-session/process network isolation plus the original port conflict; the app itself has not been shown to fail to serve.
- [!] Chrome CUA was blocked by detected live user input while Chrome showed a GitHub `/upload` page. The visible URL included `github.com/swfv6ypjc2-collab/repwisev4/upload`; this is only an unverified repository candidate. The page was not interacted with. Repository ownership, visibility, current branch, and history have not been verified.
- [ ] No Git executable or GitHub CLI is available on PATH or at the checked common installation paths; this extracted folder has no `.git` metadata. No GitHub connector or deployment-provider tool is available in this session.
- [ ] No Git remote, commit, GitHub push, staging deployment, or public website URL has been established.
- The project is a static app, but the ZIP contains no GitHub Actions, Pages, Netlify, Vercel, or other deployment configuration. Do not infer a deployment from the app's PWA service worker.

## Stage 1 access checkpoint (v28)

- [x] The user confirmed that `https://github.com/swfv6ypjc2-collab/repwisev4` is the intended repository.
- [x] Cloned the existing repository and retained both existing commits. `main` remains at `0cd9fc3` (`Add files via upload`), with `fb2d5ab` (`Initial commit`) in its history.
- [x] Created and pushed `codex/reconcile-v28` at commit `9d57dfb` from `origin/main`. `main` remains unchanged at `0cd9fc3`; no force-push occurred.
- [x] Compared the current app and test contents with the v28 snapshot. App/source/assets match after normalizing line endings. The four identical regression scripts were moved from the repository root into `tests/` to match the preserved v28 project layout. The repository's `README.md` was retained.
- [x] Git for Windows 2.56.1.2 and Node.js 26.15.1 LTS are installed on the host. This shell does not have them on PATH, so the installed executables were invoked by absolute path.
- [x] Re-ran `verify-v16-1.cjs` (**10/10**), `verify-v16-2.cjs` (**17/17**), `anatomy-hit-test.cjs` (**11/11**), and `rir-options.cjs` (**8/8**); all passed.
- [x] GitHub Pages currently reports a built site using the legacy source `main` at `/`. The public URL `https://swfv6ypjc2-collab.github.io/repwisev4/` returns HTTP 200.
- [x] Created local `staging` from `codex/reconcile-v28` and added `.github/workflows/repwise.yml`. It runs all four regression checks on pushes and PRs to `main`/`staging`, and deploys Pages only from `staging` after checks pass.
- [ ] Switch the Pages build type from legacy to GitHub Actions, then push `staging` and verify the staging deployment. The same Pages URL will serve the staging branch; this repository has one Pages URL.
- [x] Opened the live site at 390px width. Home, Training, and History rendered; no horizontal overflow, no browser console warnings/errors, and the 3D model rendered.
- [ ] Physical iPhone, PWA installation, offline behavior, and broader workout workflow testing remain outstanding.
- Stage 1 remains incomplete until the staging workflow succeeds. Do not start Stage 2.

## Verification completed

- Bundled static regressions: `verify-v16-1.cjs` **10/10 passed**; `verify-v16-2.cjs` **17/17 passed**.
- New `anatomy-hit-test.cjs`: **11/11 passed**. It reads the actual GLB, confirms the chest/trapezius depth direction, compiles the anatomy module, runs its picker against sampled chest and back geometry at front/back angles, and checks the rotation settling threshold.
- New `rir-options.cjs`: **8/8 passed**. It checks the allowed choices, history and active editing, the legacy normalization, and recovery effort handling.
- JavaScript syntax compilation passed for the inline application script and standalone scripts after these changes.
- v23, v24, and v25 backups remain preserved. The v26 archive is `REPWISE-dev-backup-v26.zip`. Its file listing and embedded HANDOFF / service-worker cache version were checked. The archive checksum is provided with the download link.
- v26 results above were historical until this reconciliation. The four scripts were successfully rerun on the v28 reconciliation branch, with the results recorded in the Stage 1 checkpoint.

## Remaining work and limits

This is **not a completed acceptance build**. Full workflow verification and the rest of the master specification remain outstanding: review the full exercise catalogue's primary, secondary, and stabilizer mappings; validate workload/recovery math; test routine and weekly-plan edits, workout completion and discard, history, statistics, measurements, unit conversion, persistence/migration, timers, swipe actions, responsive layouts, PWA installation, and offline behavior. Existing screens and inherited checklists are not proof that all of these work end-to-end.

The GLB has 13 named meshes: `SHOULDERS`, `BICEPS`, `TRICEPS`, `FOREARMS`, `CHEST`, `ABS`, `TRAPS`, `LATS`, `LOWER_BACK`, `QUADS`, `HAMSTRINGS`, `CALVES`, and `BODY_REMAINDER`. It has no separate glutes mesh. This batch did not edit the GLB. Accurate glute segmentation cannot be claimed from the existing named meshes; do not map the whole remainder mesh to glutes. A reviewed geometry segmentation or an appropriate separate source mesh is still needed for individual glute selection.

The live web app received a limited browser review at 390px: Home, Training, and History rendered, the body model loaded, horizontal width matched the viewport, and no console warnings/errors were observed. Do not claim a physical iPhone test, PWA install test, offline test, or full workflow acceptance. The v28 reconciliation branch is pushed; `main` remains unchanged. The current public site is built from legacy Pages source `main`; the new staging workflow is not pushed or deployed yet.

## Assets and configuration

The model, app icons, and logo files are present. Reference screenshots were supplied with the request but are not embedded in the project ZIP. No cloud credentials are needed or should be added in this phase.

## Next steps

1. Switch GitHub Pages to GitHub Actions, push the `staging` branch, and confirm the workflow test and deployment jobs succeed.
2. Verify the staging URL and app assets, then continue full workflow, PWA, and offline checks.
3. Stop for the user's explicit approval before Stage 2.

## Publication status

The public Pages site is currently live from `main`. Stage 1 is **incomplete** because the new `staging` workflow has not yet been pushed or run. Continue from the staging branch, preserve local data and identifiers, and keep cloud synchronization deferred.
