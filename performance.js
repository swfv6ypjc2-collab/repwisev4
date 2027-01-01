(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RepwisePerformance = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function valid(s) { const a=typeof module==='object'&&module.exports?require('./activity-types.js'):globalThis.RepwiseActivity; return !!s && (!a||a.isStrength(s)) && !s.w && !s.warmup && +s.wt > 0 && +s.reps > 0; }
  function records(sets, weight = s => +s.wt) {
    const result = { weight: 0, repsByWeight: {}, estimated: 0 };
    for (const s of sets || []) {
      if (!valid(s)) continue;
      const w = weight(s), reps = +s.reps;
      if (!Number.isFinite(w) || w <= 0) continue;
      const key = w.toFixed(3);
      result.weight = Math.max(result.weight, w);
      result.repsByWeight[key] = Math.max(result.repsByWeight[key] || 0, reps);
      if (reps <= 12) result.estimated = Math.max(result.estimated, w * (1 + reps / 30));
    }
    return result;
  }
  function compare(set, previous, weight = s => +s.wt) {
    if (!valid(set)) return [];
    const old = records(previous, weight), w = weight(set), reps = +set.reps, result = [];
    if (!old.weight || !Number.isFinite(w)) return result;
    if (w > old.weight + 0.001) result.push('Weight record');
    const priorReps = old.repsByWeight[w.toFixed(3)];
    if (priorReps && reps > priorReps) result.push('Rep record at this weight');
    if (old.estimated && reps <= 12 && w * (1 + reps / 30) > old.estimated + 0.001) result.push('Estimated strength record');
    return result;
  }
  function guidance(sessions, weight = s => +s.wt) {
    const recent = (sessions || []).map(s => (s || []).filter(valid)).filter(s => s.length).slice(0, 2);
    if (!recent.length) return 'Log a working set to establish a baseline.';
    const firstWeight = weight(recent[0][0]);
    const ready = recent.length === 2 && recent.every(sets => sets.every(s => Math.abs(weight(s) - firstWeight) < 0.001 && +s.reps >= 10 && s.rir != null && +s.rir >= 2));
    return ready ? 'Consider a small increase if technique remains controlled.' : 'Use your previous sets as a reference. Adjust to comfortable form.';
  }
  return { valid, records, compare, guidance };
});
