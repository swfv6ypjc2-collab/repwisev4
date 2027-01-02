# SETVU recovery estimates

Home, Recovery and Insights share the group-level estimator in `adaptive-recovery.js`. Estimates are informational training-load heuristics. They do not measure physiological recovery, diagnose injury, or establish that training is safe.

## Audit and assumptions

The previous implementation combined decaying session load with fixed group baselines. It narrowed the displayed range solely after enough check-ins, and its estimated strength reference could include later performances. The current version uses earlier completed working sets for the strength reference, retains a conservative range, and compares sequential predictions with subjective check-ins before using personalized language. None of these changes validates the percentages or hours physiologically.

Only completed working strength sets are included. Warm-ups, incomplete sets and cardio are excluded. Catalog group roles and weights are qualitative estimates. Unknown custom movements use the saved mapping. The catalog and the audit CSV preserve stable exercise IDs. The CSV is a structural and rule-based review of every entry, with references and flags. It is not a claim that each variation has been experimentally verified. Unspecified equipment and uncertain mappings require review.

## Calculation

For each set, the effort factor is 1.28, 1.15, 1.00, 0.88 or 0.66 for RIR 0, 1, 2, 3 or 4+ respectively. Missing RIR uses 2. The repetition factor is 0.82 + 0.18 × min(reps, 15) / 15. If a prior weighted performance exists, the load factor is 0.86 + 0.28 × min(1.15, current estimated 1RM / previous best estimated 1RM). Estimated 1RM is weight × (1 + reps / 30). Otherwise the load factor is 1. Certain named lengthened movements receive a 1.12 factor. Multiply these factors by the group involvement weight. These coefficients are heuristic product assumptions, not measured muscle activation.

For each session and group, sum the attributed stimulus as S. The baseline decay time in hours is max(10, group baseline × (0.55 + 0.15 × sqrt(S) + 0.10 × ln(1 + S)) × 0.5). The group baselines are listed in `rxMuscleBase`. For comparable weighted exercises with three prior sessions within 56 days, similar repetitions and RIR, a lower estimated performance can increase the session decay time by up to 5%. Changes in performance have many possible causes and do not establish fatigue. This is a bounded heuristic signal, not a validated prediction.

For each session, residual estimated load is S / 3 × exp(−elapsed hours / adjusted decay time). Sum across sessions as F. The displayed percentage is round(100 / (1 + F)). Green starts at 85%, amber at 50%, and red is below 50%. No mapped working sets means no data. The Home overall value is the unweighted mean of groups with data.

The remaining time estimates when F drops to the 85% threshold with no further training. The range uses a ±40% margin and rounds outward to six-hour blocks. This margin is not a statistical confidence interval. Different groups can show the same range after rounding. A zero range means the heuristic is already above the threshold, not that training is safe. Narrow five-hour windows are not justified by the available data.

## Feedback and adaptation

Muscle check-ins are timestamped locally and can be corrected on the same day. Fresh, slightly sore and very sore are mapped to illustrative subjective targets of 85, 65 and 35. A check-in must follow a related session within 14 days. Similarity of recent sessions gives more weight to comparable exercise selection and load. Residuals are bounded, shrunk by four baseline observations and the multiplier is bounded to 0.8–1.3. Session feedback has a smaller influence when an earlier exposure exists.

Sequential checks compare the prediction made using earlier check-ins against the baseline prediction. Personalized language requires at least four held-out comparisons, three training dates, and at least 5% lower mean absolute error against these subjective targets. This is an internal agreement check, not independent validation or evidence of accurate physiological recovery times. The range does not automatically narrow as check-ins accumulate. Pain and possible injury reports are stored separately and never increase the recovery score. Seek qualified healthcare guidance for pain or possible injury.

Exercise contribution is each exercise's decayed estimated load divided by the total for the group. Largest-remainder rounding makes displayed shares sum to 100%. They are shares of estimated training impact, not measured activation, fatigue or growth. Edits and deletions recalculate from current records. Feedback and pain reports are included in local JSON backup and restoration. Legacy backups remain accepted.

## Evidence and limits

- [The Importance of Recovery in Resistance Training Microcycle Construction](https://pubmed.ncbi.nlm.nih.gov/38689583/) reviews how volume, failure and exercise choice can affect recovery, with substantial individual variation.
- [Time course of recovery following resistance training leading or not to failure](https://pubmed.ncbi.nlm.nih.gov/28965198/) provides experimental context for proximity to failure. It does not calibrate SETVU's factors.
- [Feasibility and Usefulness of Repetitions-In-Reserve Scales](https://pubmed.ncbi.nlm.nih.gov/38563729/) discusses practical use and limitations of self-reported RIR.
- [The Repeated Bout Effect of Multiarticular Exercises](https://pubmed.ncbi.nlm.nih.gov/38015738/) supports considering prior exposures. The size and duration of protection vary.
- [Muscle damage and inflammation during recovery from exercise](https://journals.physiology.org/doi/10.1152/japplphysiol.00971.2016) describes recovery mechanisms and repeated-bout effects.
- [Monitoring the athlete training response](https://pubmed.ncbi.nlm.nih.gov/26423706/) supports the usefulness of subjective monitoring, with limits.
- [Interpreting Signal Amplitudes in Surface Electromyography](https://pmc.ncbi.nlm.nih.gov/articles/PMC5758546/) cautions against treating EMG amplitude as a direct measure of force or adaptation.
- [OpenStax upper-limb anatomy](https://openstax.org/books/anatomy-and-physiology/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs) and [lower-limb anatomy](https://openstax.org/books/anatomy-and-physiology/pages/11-6-muscles-of-the-pelvic-girdle-and-lower-limbs) inform qualitative muscle mapping. Exercise-specific references are listed in the audit CSV.

No external recognition service is used. Local suggestions are opt-in and preserve existing form fields unless the user explicitly selects a replacement. Ambiguous variations require confirmation. The audit and heuristics need further expert review before any claim of scientific validation.

## Home visual verification

The Home card uses the original GLB meshes with a preview-only arm pose and lighting. The same continuous transform is applied to all mesh boundaries and to the geometry used for hit testing. The full Recovery model and its original camera behavior are unchanged. The Home canvas is explicitly scoped to its viewport so the full Recovery screen's CSS cannot enlarge it. The target aspect ratio is 1.56 at phone widths. The model remains interactive and colors are assigned to the existing anatomical meshes.

The group focus camera retains the framing and 950 ms cubic transition from Git revision 3281947. The earlier screen recording was unavailable in this environment, so direct comparison to the recording remains outstanding.
