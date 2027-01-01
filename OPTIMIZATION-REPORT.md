# REPWISE v85 staging development report

## Release scope

Staging only. Production source and personal workout records were left untouched. The staging deployment uses the existing GitHub Pages workflow, which assembles the production site from main and the preview from the staging commit.

[Open staging](https://swfv6ypjc2-collab.github.io/repwisev4/staging/)

## Changes

- Home has a compact activity overview, a smaller recovery view entry point and editable personal notes. Historical analysis remains available through Insights.
- Training and Insights retain the four primary destinations and use clearer groupings. Session details now include a session overview, recorded exercises, notes, comparable earlier sessions and a session-specific muscle view.
- Strength, cardio, timed and mobility records use activity-appropriate fields. Cardio and timed activities can be recorded manually or with a timestamp-based timer alongside strength exercises. Cardio Insights aggregates duration, distance, frequency, pace and speed from recorded activities.
- Session comparisons use compatible workout identity and shared strength exercises. Muscle involvement is separated from strength volume. The anatomy viewer uses the same rendering and muscle identifiers across views, with no automatic camera zoom.
- Shared spacing and glass styles refine the mobile layout, navigation edges and typography. The Home header uses the wordmark without the separate app logo. The installed PWA icon remains unchanged.
- Existing floating timer and navigation behavior is retained. Navigation geometry uses the same inset and quarter-width grid for the tabs and highlight. The browser regression now waits for the highlight to settle before measuring its final position.
- The PWA cache advances to v85 and includes the new modules. The staging deployment copies both modules.

## Verification

The final seeded stress run generated 1,000,000 cases and passed all 1,000,000 with zero failures. Seed 872341, 4,573 ms, peak reported RSS 60 MiB. The five scenario families each contributed 200,000 generated cases: timer transitions, cardio calculations, mixed activity records, session comparisons and weekly tracking. These are generated cases, not one million distinct features or browser sessions.

All 32 regression commands passed. The final isolated headless Edge run passed 221 browser checks with zero failures. It covered four widths (320, 390, 430 and 800), light and dark appearance, four tabs and five navigation sizes, visual baselines, day sheets, timer controls, mixed activity logging, session reports, editing, deletion and notes. An earlier headed run passed 186 checks before the final notes checks were added. The local dashboard is development-only and reports actual runs.

## Findings and decisions

- A Home weekly summary used the wrong date window for its activity overview. The overview now uses the intended local week.
- An earlier navigation test sampled a moving highlight after a fixed delay and reported a one-slot offset. The final test waits for three consecutive aligned frames with a bounded 1.8 second timeout, then checks intermediate sizes. This verifies settled alignment and does not establish physical iOS gesture quality.
- Independent absolute positioning and timer-specific offsets previously made alignment fragile. Shared grid sizing and a single highlight position keep the selected slot tied to the rendered navigation dimensions.
- Strength-only logging fields and volume calculations were inappropriate for cardio and holds. Activity-specific fields and separate analytics preserve existing strength records.
- Automatic muscle camera movement was removed because it made selection harder to track. A stable camera and explicit expansion retain detail access.
- An all-session comparison could mix unrelated exercises. The report restricts comparisons to compatible sessions and shared strength exercises, and shows an empty comparison state when there is no match.
- The visual changes retain a compact overview and expandable detail rather than adding another primary tab or placing full analytics on Home.

## Performance

The same desktop Edge synthetic redraw benchmark used 60 samples per screen. Values are median / 95th percentile in milliseconds.

| Version | Home | Library | Settings |
| --- | --- | --- | --- |
| v83 | 1.6 / 2.4 | 4.5 / 6.6 | 1.2 / 1.9 |
| v84 | 1.7 / 2.4 | 2.9 / 4.2 | 1.2 / 1.8 |
| v85 | 1.2 / 1.6 | 3.5 / 5.7 | 1.5 / 2.1 |

Each run recorded 99 scroll animation-frame intervals, zero above 25 ms and a maximum of 16.8 ms. Results vary between runs. The v85 library and settings measurements were slower than v84, so no universal performance improvement is claimed. These measurements do not measure iPhone GPU compositing, battery use or sustained device frame rate.

## Files and recovery

Main additions are activity-types.js, session-report.js, tests/activity-report.test.cjs and tests/activity-stress.cjs. Updated application files include enhancements.js, anatomy/viewer.js, refinements.css, index.html, performance.js, upgrade.js and sw.js. The workflow, development dashboard, checklist and related regression tests were updated. Review the staging Git history for the release commit and previous v83 checkpoint 25bafd1.

## Limits and next checks

No physical iPhone was available. Standalone WebKit safe areas, touch gestures, glass compositing, backgrounding, keyboard behavior and long-duration device performance still require the linked manual checklist. The browser suite uses synthetic data in an isolated profile. Automated visual baselines use Chromium and cannot establish pixel parity with iOS. Production data was not accessed or migrated.

The development dashboard can be started locally with node dev/dashboard.cjs --run --headed. It is excluded from the deployed application. The automated million cases cover defined generated families and do not replace the manual checklist.
