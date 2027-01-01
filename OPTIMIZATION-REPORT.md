# Staging optimization report

## Checkpoint v80

The existing 23 Node test files pass. The isolated Edge mobile workflow and equipment suites pass at a 390 x 844 viewport with simulated standalone mode. These are Chromium checks and cannot establish iOS WebKit performance.

Resolved the private-module scope error in the new UI refinements, confirmation dispatch for programmatic and touch clicks, duplicate desktop header, search redraw on typing, and stale library search when returning from details. Home now shows the active routine's weekly progress. Cardio-only sessions hide the exercise picker; unplanned sessions do not show a finish estimate.

The visual review includes header clearance, settings spacing, notification dismissal and navigation inset. Physical iPhone verification remains open.

## Test and profiling log

Further seeded randomized tests and browser measurements are being developed. Counts below represent executed scenarios only. Browser workflow runs and unit files are reported separately from randomized cases.

## Checkpoint v81

### Changes

- The exercise library renders 60 results at a time, with Show more for the rest. Search still covers the full catalog.
- The four-tab navigation is retained across redraws where possible, reducing redundant DOM replacement.
- Equipment suggestions no longer interpret exercise names such as bench press as a request for a generic bench. The existing custom-entry path remains available.

### Measurements

Headless Edge, 390 x 844 emulated viewport, isolated local data, GPU disabled. Each redraw sample calls draw and reads the scroll container's bounding rectangle. These are single-run desktop measurements, not iPhone frame rates.

| Scenario | Before median / p95 | After median / p95 |
| --- | --- | --- |
| Home redraw | 1.0 / 1.4 ms | 0.8 / 1.0 ms |
| Library redraw | 15.9 / 24.8 ms | 3.2 / 5.2 ms |
| Settings redraw | 1.1 / 1.9 ms | 1.3 / 1.9 ms |

60 samples per row per run. A light scroll test recorded 99 frame intervals with none above 25 ms in both runs. An intentionally rapid browser stress run recorded 9 of 40 intervals above 25 ms, maximum 66.7 ms. Rapid navigation and search can still miss frame budgets under load.

### Verification

- 23 Node test files passed.
- Isolated mobile browser workflow and equipment suites passed.
- Browser stress run passed 392 checks covering tab selection, scrolling, library pagination, search input retention and clearing on return.
- Seed 817231 completed 100,000 randomized cases, all passing. Ten families cover records, comparisons, equipment normalization, prioritization, matching and suggestions, workout estimate eligibility and timing, gesture decisions and muscle-head counts.
- Three preliminary 10,000-case runs exposed the equipment suggestion issue and an incorrect test expectation about the estimate sample cap. Both were corrected before the 100,000-case run.
- These are synthetic function-level cases, not 100,000 device gestures. The repeated suggestion vocabulary has limited diversity.

### Remaining work

Physical iPhone 13 standalone WebKit frame timing, touch latency, accessibility behavior and long-duration thermal and memory behavior remain unverified. The browser stress run does not establish a 60 FPS guarantee. No production deployment or user data was touched.

Run the randomized suite with node tests/randomized-staging.cjs. Browser tests require Edge or REPWISE_BROWSER pointing to a compatible Chromium executable. Set REPWISE_SEED to reproduce a different seeded run.
