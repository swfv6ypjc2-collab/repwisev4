# REPWISE staging — iPhone checklist

Use test workouts where practical. Destructive checks should use disposable records. New rows cover v85 features. Regression rows cover existing behavior.

| Type | Where | Do | Expected | Bug signal |
|---|---|---|---|---|
| [ ] Regression | Home | Open Home, scroll and tap Settings | Wordmark, date and settings remain sharp and spaced | Logo duplicate, blurred title or touching cards |
| [ ] Regression | Home · This Week | Complete a different scheduled workout today, then tap today and a future day | Today is purple; future day stays pending; sheet opens without navigation | Future day marked complete or sheet changes tab |
| [ ] Regression | Home · This Week | Complete the scheduled workout and tap a rest day with activity | Scheduled day is green; rest-day activity is purple | Rest activity shows a dash or counts toward adherence |
| [ ] Regression | Home · Last Session | Tap the most recent session | Workout Details opens and Back returns to Home | Wrong session or lost scroll position |
| [ ] Regression | Home · Notes | Add, edit and delete a test note | Only the selected note changes | Duplicate or missing notes |
| [ ] Regression | Training | Switch routines, assign a weekday and reorder a workout | Each routine retains its own plan and order | Another routine changes |
| [ ] Regression | Training | Open a workout, edit a planned set, then start it | Plan and active workout agree | Duplicated controls or lost plan |
| [ ] New | Active Workout | Add Bench Press, Treadmill Run and Plank to a test workout | Strength shows weight, reps and RIR; run and plank show time fields | Cardio or plank asks for weight or RIR |
| [ ] New | Cardio logging | Start, pause, resume and finish a run; enter distance | Elapsed time freezes on pause and pace/speed reflect the recorded distance | Clock resets or speed is invented |
| [ ] New | Cardio logging | Add Stair Climber and Rowing Machine | Stairs show floors and level; rowing offers strokes and distance | Unrelated fields appear |
| [ ] New | Timed and mobility | Enter a plank duration and a stretch note manually | Duration and notes persist without strength metrics | Activity counts as strength volume |
| [ ] New | Active Workout | Pause the workout while an activity is running, then resume | Activity pauses with workout and resumes from its saved time | Time advances while paused or resets |
| [ ] New | Workout Details | Finish a mixed test workout and open its details | Overview separates strength sets and activities; expandable rows show correct fields | Cardio appears as reps or volume |
| [ ] New | Workout Details | Expand Muscles trained, switch front/back and select a muscle | Primary and secondary colors differ; session-only exercises and sets appear | Camera zooms automatically or shows unrelated history |
| [ ] New | Workout Details | Open a previous comparable workout and compare session performance | Shared exercises drive differences; unrelated sessions show unavailable | Unrelated workouts are compared |
| [ ] New | Workout Details | Edit a cardio result, save, then confirm deletion of an activity entry | History and cardio totals reflect the change | Old values remain or deletion happens without confirmation |
| [ ] New | Workout Details | Expand an exercise and open its Insights action, then go back | Detailed analytics open and Back returns to the same session | Wrong exercise or lost session |
| [ ] New | Insights · Cardio | Open Cardio and select a recorded activity | Duration, distance when recorded, frequency and pace/speed history appear | Strength 1RM or fictional heart rate appears |
| [ ] Regression | Insights | Change the time range and select a muscle | Overview and muscle distribution reflect the period | Unrelated dates included or camera zooms |
| [ ] Regression | History | Select a calendar date with multiple sessions; tap grid squares | All sessions for that date appear; grid stays within screen | Clipped squares or wrong date |
| [ ] Regression | Exercise Library | Search, filter, favorite and open an exercise | Results match filters; muscle preview opens on request | Stale search or wrong exercise |
| [ ] Regression | Workout clock | Pause a workout, switch tabs, expand the clock and resume | Clock stays visible and frozen while paused; page stays put | Clock vanishes, resets or redirects |
| [ ] Regression | Rest timer | Start rest, switch tabs, expand, pause, add/subtract 30 seconds and skip | Controls stay visible and accurate without redirecting | Timer disappears, overlaps or jumps |
| [ ] Regression | Navigation | Scroll slowly, reverse, drag highlight and release between tabs | Highlight follows and settles centered on the released tab | Snapping, sticking or uneven spacing |
| [ ] Regression | Animations | Rapidly expand/collapse the dock and open/close a day sheet | Transitions reverse smoothly with subtle settling | Flashing, overlap or exaggerated bounce |
| [ ] Regression | Swipe back | Swipe from the left edge, reverse, then complete | Cancel preserves page; completion restores prior scroll | Double navigation or blank screen |
| [ ] Regression | Notifications | Trigger a harmless message and swipe it down | Message follows finger and dismisses; controls remain usable | Top blur blocks touch or message gets stuck |
| [ ] Regression | Settings | Open Appearance, Units, Training and Data sections | Controls fit on one row where appropriate; no duplicate units | Clipped labels or duplicated settings |
| [ ] Regression | Appearance | Switch System, Dark and Light; enable Reduce Motion in iOS | Colors remain legible and motion respects system preference | Unreadable text or forced animation |
| [ ] Regression | Icon rendering | Inspect back buttons, chevrons and timer −30 on several screens | Icons are sharp and correctly labeled | Question marks or broken glyphs |
| [ ] Regression | Mobile safe areas | Open standalone on iPhone, scroll under status bar and dock | Headers stay sharp initially; content continues behind floating controls | Black strip, clipped content or blur over controls |
| [ ] Regression | Persistence | Use test records, reload and reopen after locking the phone | Recorded values and active timer state survive as designed | Missing data or timer drift |
| [ ] Regression | Application updates | Check for updates with an active workout, then after finishing | Update waits safely while workout is active | Reload interrupts or loses workout |
| [ ] Regression | Offline | After an online load, go offline and open saved screens | Cached app and saved records remain accessible | Blank page or missing assets |

Physical iPhone testing is required for WebKit, standalone safe areas, keyboard and lock/unlock behavior.

## v86 recovery, timers and updates

- [ ] Home anatomy — Open Home on the installed iPhone app. Check that the full body fits the card and the card background shows through without a rectangle.
- [ ] Front and back — Switch both ways, drag horizontally, then scroll vertically from the model. The page should scroll normally and horizontal drags should rotate the body.
- [ ] Muscle selection — Tap a muscle and watch the camera focus smoothly. Check the estimate and colour against your logged sets, then choose Front to return to the full body. Try the muscle list and the expand button.
- [ ] Recovery detail — Expand from Home, select another muscle, go Back and check that Home and its scroll position return. Test light and dark modes. If 3D is unavailable, use the muscle list.
- [ ] Workout clock — Start a disposable workout. Expand and collapse the elapsed clock without changing pages. Pause and resume from another tab; the paused time should remain frozen.
- [ ] Rest timer — Start a rest. Only the rest control should appear. Expand it, try −30, +30, pause, resume and skip. Let a second rest finish naturally and check that the workout clock returns.
- [ ] Rapid interactions — Switch tabs and rapidly expand and collapse the timer. Check highlight alignment, glass appearance, bottom clearance and absence of overlapping controls.
- [ ] Update flow — Check for updates in Settings. If an update is available, review it, cancel and reopen. Confirm only after saving or finishing the workout. Check that the app opens with saved records intact.
- [ ] Loading and offline — Cold-open online, then reopen offline after installation finishes. Check for a quick transition, no flashing background and access to saved data.
- [ ] History — Open each month in the 365-day grid, select a date and select it again to clear. Check workout details and return navigation.
- [ ] Training and Insights — Check routine cards, planned sets, schedule and workout start. Check that Cardio and other insight cards align and open the correct views.
- [ ] Accessibility — Enable iOS Reduce Motion and Increase Contrast separately. Check labels, controls and model fallback. Confirm no essential action depends on animation.
