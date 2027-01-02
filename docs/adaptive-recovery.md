# SETVU recovery estimates

Home, Recovery and Insights use the same group-level estimator in `adaptive-recovery.js`. These are training-load heuristics, not measurements of physiological recovery or guarantees of safe training. The baseline hours, thresholds and feedback targets are product assumptions without clinical validation.

## Inputs and estimates

Only completed working strength sets contribute. Warm-ups, incomplete sets and cardio are excluded. Catalog contribution weights represent primary and secondary involvement. Saved muscle mappings are used for older or custom exercises when available. Each set's stimulus uses the existing effort, repetition, load and movement factors in `rxStimulus` in `enhancements.js`.

RIR factors are 1.28, 1.15, 1.00, 0.88 and 0.66 for RIR 0, 1, 2, 3 and 4+ respectively. Missing RIR defaults to 2. The repetition factor is 0.82 + 0.18 × min(reps, 15) / 15. When a weighted exercise has a recorded best, the load factor is 0.86 + 0.28 × min(1.15, estimated 1RM / best estimated 1RM). Estimated 1RM is weight × (1 + reps / 30). Certain long-length movements use a 1.12 movement factor. The result is multiplied by the exercise's group weight.

For each session and muscle group, sum the attributed set stimulus as S. The baseline decay time in hours is max(10, group baseline hours × (0.55 + 0.15 × sqrt(S) + 0.10 × ln(1 + S)) × 0.5). Group baseline hours are listed in `rxMuscleBase`, with 42 hours as the fallback. Adjusted decay time is baseline × the bounded personalization multiplier.

Each session contributes S / 3 × exp(−elapsed hours / adjusted decay time). Sum these values across sessions as F. Estimated recovery is round(100 / (1 + F)). Green starts at 85%, amber at 50%, and red is below 50%. Groups without attributed working sets show no data. Overall recovery is the unweighted mean of groups with data. The remaining-time range estimates when F falls to the 85% threshold, assuming no further training. Its bounds are rounded outward to six-hour blocks and widened for limited evidence. It is not a promise of readiness.

## Feedback and personalization

Optional group feedback is timestamped and stored locally. One entry per group per local day is retained. A feedback entry can inform the model only if a related session occurred in the previous 14 days. At the feedback time, compare the most recent session's baseline estimate with illustrative subjective targets of 85 (Fresh), 65 (Slightly sore) or 35 (Very sore). Each residual is divided by 100 and bounded to ±0.5. Subsequent session readiness ratings have a quarter-weight influence when a prior exposure exists. When no rating is recorded, the session feeling or low-energy flag supplies a weaker proxy. The summed signals are shrunk by four baseline observations, exponentiated and bounded to 0.8–1.3. One entry therefore cannot cause a large change.

The display says Learning until two relevant feedback days exist, Limited data until five feedback days and three training dates exist, and More personalized estimate thereafter. These labels describe available inputs, not validated accuracy. Pain or possible injury is kept separate from soreness feedback. A favorable estimate cannot establish that training is safe.

Exercise contribution is the sum of each exercise's current decayed impact divided by total group impact. Largest-remainder rounding makes displayed percentages sum to 100. A zero-impact group has no contribution breakdown. Contribution percentages describe shares of estimated impact and are distinct from recovery percentages.

Workouts are read from current history on each revision, so edits and deletions recalculate estimates. Feedback is included in the existing JSON backup and restore format. Older backups without feedback remain supported.

## Camera and selection

The recovery group focus uses the framing, turn and pitch rules and 950 ms cubic transition from Git revision `3281947` of `anatomy/viewer.js`. The later recovery-specific 1.55 zoom cap was removed. The renderer emits a completion event after all camera properties settle. The compact summary appears on that event, and the detailed sheet opens only on request. Collapsing details retains the selection and camera. Reset returns to the full-body view. Reduced-motion preferences make the transition immediate.

The supplied recording shows close muscle focus and rotation. Its exact build revision cannot be established from the recording alone. The restored source is the earlier implementation in Git.

## Why ranges can match

The group baseline, attributed stimulus, elapsed time and bounded feedback adjustment influence the range. Its bounds are rounded outward to six-hour blocks, with a wider margin while the system is learning. Different inputs can therefore produce the same displayed range. For example, with synthetic inputs, a chest baseline of 48 hours, stimulus 3 and 12 elapsed hours produces 12–42 hours. A hamstring baseline of 60 hours, stimulus 5 and the same elapsed time produces 30–84 hours. These are test examples only. No variation is added for display.
