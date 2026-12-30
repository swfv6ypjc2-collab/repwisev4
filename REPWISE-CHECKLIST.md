# REPWISE master spec checklist (NOT ready to release; do not publish)
Rule: one final release after all sections and a full test pass.

## Changed this session (sw cache v21)
- [~] 1.1 Supplied logo cropped into icon-180/192/512. repwise-logo.svg still old art.
- [~] 9.3 Weekly Plan: 7 columns fit at 390px (measured)
- [~] 18 Exercise search result rows no longer shrink/overlap (screenshot)
- [~] 18 Spacing under "Start an unplanned workout" (not visually checked)

## Not started / not audited
Sections 1.2, 2-8, 9.1-9.2, 10-17, rest of 18, 19-26.
Some may already exist in the code from earlier versions; audit before changing.

## Notes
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
- [x] Confirmed `work/repwise` is the v26 continuation and the v26 archive is preserved.
- [!] Local preview attempted on 4173/8765 and 49152. 4173/8765 were unavailable; a high-port process was not reachable across execution sessions. Browser interaction remains unavailable.
- [!] A GitHub repository candidate was seen in Chrome but not verified because the tab showed an active upload state and recent user input.
- [ ] Git CLI / GitHub access, repository history inspection, push, staging deployment, public URL, console/network inspection, and desktop/mobile interactive tests remain outstanding.
- [ ] Stage 1 is incomplete; do not begin Stage 2.

## Stage 1 access checkpoint (development archive v28)
- [x] User confirmed the intended repository URL: `https://github.com/swfv6ypjc2-collab/repwisev4`.
- [x] Cloned the existing repository; preserved its history (`fb2d5ab` and `0cd9fc3`). `main` remains unchanged at `0cd9fc3`.
- [x] Created local branch `codex/reconcile-v28` from `origin/main`.
- [x] App/source/assets match the v28 snapshot after line-ending normalization. The four identical test files were moved under `tests/`; remote-only `README.md` was retained.
- [x] Git 2.56.1.2 and Node.js 26.15.1 LTS are available via absolute paths.
- [x] Automated regressions passed: `verify-v16-1.cjs` 10/10, `verify-v16-2.cjs` 17/17, `anatomy-hit-test.cjs` 11/11, `rir-options.cjs` 8/8.
- [x] Reconciliation branch `codex/reconcile-v28` is pushed at `9d57dfb`; `main` remains at `0cd9fc3`.
- [x] GitHub Pages is already built from legacy source `main` at `/`; the public URL returns HTTP 200.
- [x] Local `staging` branch created from the reconciliation branch. Added `.github/workflows/repwise.yml` for regression checks and staging deployment.
- [x] Limited 390px browser review passed: Home, Training, and History render; no horizontal overflow, console warnings/errors, and anatomy model rendered.
- [ ] Switch Pages to GitHub Actions, push `staging`, and verify the staging workflow run and deployed URL.
- [ ] Physical iPhone/PWA install/offline/full workout workflow checks remain outstanding.
- [ ] Stage 1 is incomplete. Do not start Stage 2.
