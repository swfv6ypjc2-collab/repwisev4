/* Release metadata is shared by the app and its service worker. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RepwiseReleases = api;
})(globalThis, function() {
  'use strict';
  const channels = {
    staging: [
      {
        version: 'v95', date: '2027-01-01',
        summary: 'Refined the Home Settings icon.',
        changes: { features: [], visual: ['Replaced the Home Settings gear with a clear outlined icon.'], performance: [], fixes: [] }
      },
      {
        version: 'v94', date: '2027-01-01',
        summary: 'More reliable scrolling in sheets and dialogs.',
        changes: { features: [], visual: [], performance: [], fixes: ['Keep the background fixed while a sheet is open and restore its position on dismissal.'] }
      },
      {
        version: 'v93', date: '2027-01-01',
        summary: 'Build routines more easily and explore training activity in Insights.',
        changes: {
          features: ['Added a connected routine builder with saved drafts and multi-exercise selection.', 'Added interactive training charts for working sets, volume and duration.'],
          visual: ['Simplified exercise library rows and workout controls.'],
          performance: [],
          fixes: ['Preserved exercise library creation without adding to an active workout.', 'Added undo for removed workout exercises and sets.']
        }
      },
      {
        version: 'v92', date: '2027-01-01',
        summary: 'A simpler History page and more reliable update checks.',
        changes: {
          features: [],
          visual: ['Replaced the permanent monthly calendar with a compact date picker and calendar-year activity view.'],
          performance: [],
          fixes: ['Made downloaded updates available for review immediately.', 'Added a timeout to stalled update checks and deferred automatic checks while the app is hidden.']
        }
      },
      {
        version: 'v91', date: '2027-01-01',
        summary: 'Refine theme contrast, navigation and anatomical selection.',
        changes: {
          features: [],
          visual: ['Unified light and dark control surfaces and safe-area spacing.'],
          performance: [],
          fixes: ['Kept the current navigation icon visible with expanded timers.', 'Restored focused muscle framing on Home.']
        }
      },
      {
        version: 'v90', date: '2027-01-01',
        summary: 'Check and review updates without interrupting your workout.',
        changes: {
          features: [],
          visual: ['Aligned release notes and added an inline update-check indicator.'],
          performance: [],
          fixes: ['Separated update checks from installation safeguards.', 'Kept repeated update notices from replaying their entrance animation.']
        }
      },
      {
        version: 'v89', date: '2027-01-01',
        summary: 'Review updates before installing and revisit release notes in Settings.',
        changes: {
          features: ['Added What’s New and Update History to About & Updates.'],
          visual: ['Refined the update review sheet and availability indicator.'],
          performance: [],
          fixes: ['Remembered update reminders for 24 hours without interrupting workouts.', 'Return to Home after installing an update.']
        }
      },
      {
        version: 'v88', date: '2027-01-01',
        summary: 'Recovery calculations and anatomy selection stay consistent across refreshes.',
        changes: {features: [], visual: [], performance: ['Cached recovery calculations by saved-data revision.'], fixes: ['Retained anatomy selection across refreshes.']}
      },
      {
        version: 'v87', date: '2027-01-01',
        summary: 'Refined product navigation, anatomy controls and analytics.',
        changes: {features: ['Added local backup restore controls.'], visual: ['Refined page hierarchy and expandable controls.'], performance: ['Reduced unnecessary anatomy and analytics work.'], fixes: []}
      }
    ],
    // Production releases are maintained independently when explicitly published.
    production: [{version:'v97',date:'2027-01-02',summary:'Introducing SETVU.',changes:{features:[],visual:['New SETVU name and app icon.'],performance:[],fixes:['Corrected app reloads on hosted installations.']}}]
  };
  const REMINDER_KEY = 'repwise.update.reminders.v1';
  const DAY = 24 * 60 * 60 * 1000;
  function channelForPath(path) { return /(?:^|\/)staging(?:\/|$)/i.test(path || '') ? 'staging' : 'production'; }
  function entries(channel) { return (channels[channel] || []).slice(); }
  function find(channel, version) { return entries(channel).find(item => item.version === version) || null; }
  function readReminders(storage) {
    try {
      const value = JSON.parse(storage.getItem(REMINDER_KEY) || '{}');
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch (_) { return {}; }
  }
  function reminderKey(channel, version) { return channel + ':' + version; }
  function defer(storage, channel, version, now) {
    const records = readReminders(storage);
    records[reminderKey(channel, version)] = now;
    try { storage.setItem(REMINDER_KEY, JSON.stringify(records)); } catch (_) {}
  }
  function due(storage, channel, version, now) {
    const time = readReminders(storage)[reminderKey(channel, version)];
    return !Number.isFinite(time) || time > now || now - time >= DAY;
  }
  function clear(storage, channel, version) {
    const records = readReminders(storage);
    delete records[reminderKey(channel, version)];
    try { storage.setItem(REMINDER_KEY, JSON.stringify(records)); } catch (_) {}
  }
  return {channelForPath, entries, find, defer, due, clear, REMINDER_KEY, DAY};
});
