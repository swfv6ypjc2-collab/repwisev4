# SETVU Beta persistence verification

## Cause and correction

The Beta host redirects `/index.html` to `/`. The v96 service worker cached the followed redirect and returned that response to a navigation request. Browsers reject redirected responses for manual-redirect navigations. The synthetic workout remained in localStorage, but the app could not reload. v97 serves the cached canonical scope URL for app navigations.

## Tests completed

- Fresh, unauthenticated Edge profile against the deployed Beta: manifest, service worker, v97 cache and app loaded.
- Synthetic workout saved, then survived a page reload and offline reload.
- Actual JSON export downloaded and restored through the app, then survived a full browser process close and reopen using the same profile.
- Update check succeeded on the deployed host. A separate isolated browser test exercised a complete simulated v97-to-v98 service-worker update, including a host-style index redirect and preserved workout data. 26 checks passed.
- The permanent canonical-navigation regression and existing PWA checks passed.
- The Beta origin and production origin differ. Browser storage is origin-scoped. No personal records were accessed or copied.

## Physical verification still needed

On the iPhone, create a disposable Beta workout, export its backup to Files, close and reopen the installed Beta, restart the phone, and check the record again. Test an update when available and confirm the record remains. Restore only a disposable backup in Beta. Check that production does not show the Beta workout. Physical iOS storage eviction and device restart behavior were not tested by the desktop browser tests.

Production was not published or modified.
