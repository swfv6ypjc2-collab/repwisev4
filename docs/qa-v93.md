# REPWISE v93 quality assurance

## Scope and timing

The dedicated isolated Chromium QA soak ran from 2027-01-01 22:33:14 UTC to 23:18:14 UTC, lasting 45 minutes and 0.190 seconds. Implementation and preflight runs are excluded. The full QA orchestration, including the final regression and screenshot suites, took 46 minutes and 24.824 seconds.

Implementation time was not instrumented as active work. Source file timestamps show an approximately 46-minute edit window from 21:33 to 22:19 UTC, including local checks. This is an elapsed window, not a measure of hands-on time.

## Results

- 3,606 browser interaction rounds, 6,971 successful checks, zero failed rounds and zero recorded runtime exceptions.
- 15 scenario families covered navigation, weekly tracking, timers, anatomy, library search, updates, history, calendar selection, workout logging, routine building, charts, active workouts, responsive layout, journal and appearance.
- Five regression checkpoints passed. Each ran 38 static scripts, navigation, updates, anatomy, product and workflow browser suites. The start and final checkpoints also captured visuals.
- The five static passes represent 190 script executions, including five seeded runs of 25,000 simulation cases each, or 125,000 generated cases. Each simulation covers timer, weekly tracking, volume, muscle targeting and backup invariants.
- Browser suite checks passed in total 1,105 navigation, 145 update, 85 anatomy and 199 product. Five workflow suites passed. A separate headed navigation run passed 221 checks. The browser soak and regression counts are separate and should not be interpreted as unique test cases.
- 48 visual captures were generated across the start and final checkpoints. The primary mobile reference was 390 × 844, with additional mobile and desktop widths and both appearances.

## Product changes

The routine workspace supports drafts, workout creation and duplication, exercise selection, set configuration, weekly assignments and separate save and activate actions. Drafts are included in local backups. Editing a routine uses a copy and preserves historical identifiers.

Active Workout adds exercise ordering, replacement safeguards and undo for removals and replacements. Previous performance is indexed once per render and grouped chronologically. Custom exercise classification is retained. Training Activity now summarizes workouts, working sets and duration, with an interactive chart for sets, volume and duration. Selecting or dragging a bar reveals the date range, units and associated sessions.

Grouped rows and consistent spacing reduce nested panels. Existing anatomy, timer and navigation controls remain in place. See product-refinement-v93.md for design decisions and references.

## Findings and limitations

Preflight exposed two test-harness assumptions about reload timing and contextual anatomy reset visibility. The tests now wait for the new document and explicitly change the view before testing reset. A headed run also hit a background-frame timing limit with zero measured alignment error. Its observation window was made background-safe and the headed rerun passed. No application failures or runtime exceptions were recorded in the final soak.

The browser soak used synthetic local records and isolated browser profiles. Desktop Chromium emulation cannot establish physical iPhone frame pacing, touch latency, WebKit behavior or thermal performance. A 60 FPS guarantee is unavailable.

## Performance

The same 600-workout, 14,400-set fixture was measured at 390 × 844. Each draw measurement has nine samples and each frame measurement has 60 samples. These short samples are noisy.

| Screen | v92 draw p50 / p95 | v93 draw p50 / p95 | v92 frame p95 / max | v93 frame p95 / max |
| --- | --- | --- | --- | --- |
| Insights | 2.4 / 3.5 ms | 2.7 / 12.4 ms | 33.4 / 183.3 ms | 16.8 / 50.1 ms |
| Active Workout | 2.2 / 3.7 ms | 2.4 / 5.0 ms | 16.8 / 16.8 ms | 16.8 / 33.3 ms |

Both v93 frame medians were 16.7 ms. Measured v93 heap was approximately 21.0 MB on Insights and 21.9 MB on Active Workout, compared with 19.9 MB and 21.2 MB in v92. These measurements do not establish an overall speedup. The new chart adds rendering work.

The soak sampled 12,480 frame intervals across 361 sampled rounds, with 355 over 25 ms. Sampling included concurrent regression and headed browser activity, and some rounds had few frames. Heap samples ranged from 5.7 to 24.5 MB, with first and last samples of 9.0 and 10.6 MB. Garbage collection and mixed scenarios limit conclusions about leaks.

## Device verification

Use docs/manual-iphone-checklist.md on a physical iPhone in Safari and the installed PWA. Check touch gestures, chart scrubbing, keyboard behavior, timer backgrounding, WebGL, offline persistence, reduced motion and update installation with a test profile.
