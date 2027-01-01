# v93 product refinement

## Design decisions

- Routine editing uses one draft workspace with expandable workouts and a seven-day assignment list. The same workout can be assigned more than once. Saving and activating are separate actions. Drafts survive navigation and reopening, and are included in local JSON backups.
- Editing a routine works on a copy. Saved workout history keeps its original routine and workout identifiers. Duplicated routines receive new workout-day identifiers.
- Exercise selection supports multiple choices in one dialog. Search includes common aliases. Equipment is shown only when the catalog supplies it. Custom exercises retain their activity classification.
- Training Activity summarizes workouts, working sets and duration. The chart defaults to working sets and offers volume and duration. Selecting or dragging across a bar shows its date range, value and underlying sessions. Periods use local calendar days, including today.
- The active workout keeps set entry close to each exercise. Previous working sets are read in date order. Exercise changes and set removal offer undo; completed or timed exercises cannot be replaced accidentally.
- Grouped rows and modest spacing keep library and analytics views compact. Existing anatomy, timer and navigation systems remain in place.

## Design references

- [Apple Human Interface Guidelines — Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
- [Apple Human Interface Guidelines — Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
- [Apple Human Interface Guidelines — Designing for iOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ios)
- [Hevy — Workouts vs. routines](https://help.hevyapp.com/hc/en-us/articles/33703513582871-Workouts-vs-Routines-in-Hevy-What-They-Mean-and-How-to-Use-Them)

These references informed the separation of reusable plans from recorded sessions, compact lists and clear chart selection. REPWISE retains its own colors and controls.
