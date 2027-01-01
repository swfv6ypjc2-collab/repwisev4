# REPWISE v86 staging review

## Scope
The existing application and stored records are preserved. Changes target the staging branch and the existing staging URL. Physical iPhone verification remains pending.

## Changes and design decisions
| Area | Result |
|---|---|
| Home and recovery | Restored the shared interactive GLB renderer on Home, with a transparent canvas, 300–360 px mobile viewport, front/back controls, muscle selection and bounded smooth focus. The expand action opens a dedicated recovery screen. A muscle-list fallback remains available without WebGL. |
| Rendering lifecycle | Reuse the Home canvas when recovery records and the current minute are unchanged. A save revision alone caused unnecessary remounts and lost the current selection. Release the renderer when leaving the view. |
| Training | Routine cards show exercise and planned-set counts alongside consistent Edit and Start actions. |
| Insights | Place Cardio alongside the other equally sized detail cards. Keep detailed analytics on their existing routes. |
| History | Group the rolling 365-day activity grid by month, retaining date selection and session navigation. |
| Floating controls | Show one timing control at a time. Rest takes priority; the workout clock continues tracking and returns after rest finishes. Workout expansion shows elapsed time and pause/resume. Keep the collapsed navigation glass and existing navigation motion. |
| Updates and startup | Compact update notice and confirmation, real cached-file progress when available, safe activation checks, and a minimal startup wordmark without an artificial wait. |

## Verification
- Unit/regression commands — 32 of 32 passed.
- Seeded activity stress — 1,000,000 generated cases passed, zero failed. Seed 872341. Timer, cardio, mixed activity, comparison and weekly tracking each contributed 200,000 cases. This run took 6.266 s and reported 61 MiB RSS.
- Browser checks — 224 navigation and weekly checks, 15 anatomy checks and 8 update checks passed. The navigation suite includes a 64-case timer state matrix and multiple viewport widths and themes. These counts are separate from the million generated cases.
- A separate visible headed Chromium recovery-map run also passed 15 checks after replacing fixed animation waits with state-based waits.
- WebGL — Chromium with software rendering displayed the actual GLB. Tests covered model size, front/back, focus, drag, redraw retention, dedicated view, theme changes and a forced no-WebGL fallback.
- Update tests — isolated service-worker installation, real cached-file progress, confirmation cancellation, active-workout protection and saved test data after reload.
- Earlier failing checks caught a cancel action blocked by a notification guard, duplicate timing cards when rest replaced the workout clock, and the recovery canvas remounting on redraw. All three were corrected and retested.

## Desktop benchmark
One local headless Chromium run per version, 60 synchronous redraw samples per screen and 99 scroll frame intervals. These are desktop observations and can vary between runs.

| Measurement | v85 | v86 |
|---|---:|---:|
| Home redraw median / p95 | 1.1 / 2.2 ms | 2.1 / 3.2 ms |
| Library redraw median / p95 | 4.9 / 7.1 ms | 5.0 / 6.4 ms |
| Settings redraw median / p95 | 2.5 / 3.2 ms | 1.4 / 2.8 ms |
| Scroll RAF intervals over 25 ms | 0 / 99 | 0 / 99 |
| Maximum scroll RAF interval | 16.8 ms | 16.8 ms |

The larger interactive Home surface has a higher measured redraw cost. The benchmark does not establish iPhone frame rates, GPU memory use or native WebKit performance.

## Visual review
Before-and-after screenshots were captured from the archived v85 and local v86 builds at a 390 × 844 CSS-pixel viewport. The recovery comparison includes software-rendered 3D. Screenshots use an isolated browser profile with no personal workout data.

## Remaining verification
Use REPWISE-CHECKLIST.md on the physical iPhone 13 for standalone safe areas, touch selection and scrolling, GPU performance, lock/unlock timer accuracy, accessibility and offline update behavior. The browser tests cannot verify those device-specific conditions. The desktop screenshots do not reproduce iOS WebKit.

## Deployment
Staging only. The GitHub Actions deployment and public build must be checked after pushing the staging commit. Production source and personal records are left untouched.
