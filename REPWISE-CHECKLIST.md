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
Historical checkpoint; see the completed Stage 1 access and deployment section below for current status.
- [x] Confirmed `work/repwise` is the v26 continuation and the v26 archive is preserved.
- [!] Local preview attempted on 4173/8765 and 49152. 4173/8765 were unavailable; a high-port process was not reachable across execution sessions. Browser interaction remains unavailable.
- [!] A GitHub repository candidate was seen in Chrome but not verified because the tab showed an active upload state and recent user input.
- [ ] Git CLI / GitHub access, repository history inspection, push, staging deployment, public URL, console/network inspection, and desktop/mobile interactive tests remain outstanding.
- [ ] Stage 1 is incomplete; do not begin Stage 2.

## Stage 1 access and deployment (v28 application baseline; completed)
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
