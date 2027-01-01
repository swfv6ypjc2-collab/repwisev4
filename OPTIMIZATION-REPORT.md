# Staging optimization report

## Verification

- 250,000 seeded randomized cases passed, zero failed. Two 100,000-case runs covered the existing staging function families using seeds 817231 and 912701. A further 50,000 cases exercised weekly date and routine matching.
- The isolated headed Edge session passed 169 browser checks across 320, 390, 430 and 800 px widths, dark and light appearance, four tabs and five navigation sizes. It also exercised the day sheet and paused/expanded timer states.
- The headless geometry run passed 169 checks before visual baseline capture. Dark and light navigation screenshots are stored in tests/baselines for automated comparison.
- Unit regression checks cover weekly dates, routine identity, legacy records, duplicates, rest days, date edits, timer visibility, motion accessibility and PWA caching.

## Changes and causes

The old weekly tracker fell back to matching a workout name anywhere in the week. The replacement uses the local completion date and stable routine/day IDs, counts scheduled adherence separately from active days, and opens a swipe-dismissable day sheet. Legacy records without a day ID are matched only by a unique name within the same routine. Existing workout records are not migrated or rewritten.

Navigation previously mixed absolute button offsets, independently sized highlights and timer-specific overrides. The new grid gives buttons and the highlight the same inset and quarter width. Timer controls now remain visible when paused and expand independently without changing pages. The glass edge is lighter, Home uses the wordmark, and dashboard spacing follows shared tokens.

The previous final navigation overrides removed the spring transition. A restrained shared easing now drives dock and highlight settling and the day sheet. Reduced-motion settings disable it.

## Limits and testing

No physical iPhone or WebKit performance measurement was available. The browser checks use Chromium emulation and do not establish iPhone frame rate. No comparable before/after frame-time benchmark was collected for this change. Visual baselines were captured on Windows Edge; cross-platform screenshot tolerance is 16 percent of pixels with a channel difference above 35.

The local development dashboard is available with `node dev/dashboard.cjs --run --headed` at http://127.0.0.1:4179. It launches isolated synthetic browser tests and reads actual progress. It is excluded from the deployed app.

Production and personal workout records were not modified.
