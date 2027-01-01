# Release notes

`release-notes.js` is the source of release information for the app and service worker. Keep the staging and production lists independent. Entries are newest first, with an ISO local release date, a short summary, and only the change groups that apply.

For each release, increment `BUILD` in `sw.js`, add the matching entry to the intended channel, and retain earlier entries. The staging regression test checks that the current build has a matching entry and that the worker and Pages bundle include the registry. Production release metadata must be prepared and verified independently when a production release is authorized.

The update sheet reads the available release from the waiting worker. Settings shows the installed build and its channel history. A deferred reminder is stored separately from workout data and expires after 24 hours. Installation requires every open, scoped REPWISE page to confirm that no workout or unsaved changes are active.
