// Kaizen Fit Gym — pure logic (no DOM). Loaded by the app and by dev/test.cjs.
(function (root) {
  'use strict';

  const MUSCLES = ['chest', 'shoulders', 'triceps', 'biceps', 'forearms', 'abs', 'obliques', 'traps', 'lats', 'upper back', 'lower back', 'glutes', 'quads', 'hamstrings', 'calves', 'adductors', 'cardio'];

  // name, type (weight | bodyweight | time | cardio), equipment, primary muscles, secondary muscles
  const L = [
    // Your current home plan
    ['Squats', 'weight', 'bodyweight/dumbbell', 'quads glutes', 'hamstrings abs'],
    ['Push-ups', 'bodyweight', 'none', 'chest triceps', 'shoulders abs'],
    ['Jumping jacks', 'time', 'none', 'cardio', 'calves shoulders'],
    ['Burpees', 'bodyweight', 'none', 'cardio quads', 'chest shoulders abs'],
    ['Handwalks', 'bodyweight', 'none', 'abs shoulders', 'hamstrings'],
    ['Mountain climbers', 'time', 'none', 'abs cardio', 'shoulders quads'],
    ['Crunches', 'bodyweight', 'none', 'abs', ''],
    ['Leg raises', 'bodyweight', 'none', 'abs', 'obliques'],
    ['Plank', 'time', 'none', 'abs', 'shoulders obliques'],
    ['Skipping', 'cardio', 'rope', 'cardio calves', 'shoulders'],
    // Chest
    ['Bench press', 'weight', 'barbell', 'chest', 'triceps shoulders'],
    ['Incline bench press', 'weight', 'barbell', 'chest shoulders', 'triceps'],
    ['Dumbbell bench press', 'weight', 'dumbbell', 'chest', 'triceps shoulders'],
    ['Incline dumbbell press', 'weight', 'dumbbell', 'chest shoulders', 'triceps'],
    ['Chest fly (machine)', 'weight', 'machine', 'chest', 'shoulders'],
    ['Cable crossover', 'weight', 'cable', 'chest', 'shoulders'],
    ['Chest dips', 'bodyweight', 'dip bars', 'chest triceps', 'shoulders'],
    ['Chest press (machine)', 'weight', 'machine', 'chest', 'triceps'],
    // Back
    ['Deadlift', 'weight', 'barbell', 'lower back glutes hamstrings', 'traps quads forearms'],
    ['Pull-ups', 'bodyweight', 'bar', 'lats', 'biceps upper back'],
    ['Chin-ups', 'bodyweight', 'bar', 'lats biceps', 'upper back'],
    ['Lat pulldown', 'weight', 'cable', 'lats', 'biceps upper back'],
    ['Barbell row', 'weight', 'barbell', 'upper back lats', 'biceps lower back'],
    ['One-arm dumbbell row', 'weight', 'dumbbell', 'lats upper back', 'biceps'],
    ['Seated cable row', 'weight', 'cable', 'upper back lats', 'biceps'],
    ['T-bar row', 'weight', 'barbell', 'upper back lats', 'biceps'],
    ['Back extension', 'bodyweight', 'bench', 'lower back', 'glutes hamstrings'],
    ['Shrugs', 'weight', 'dumbbell', 'traps', 'forearms'],
    ['Face pull', 'weight', 'cable', 'shoulders upper back', 'traps'],
    // Shoulders
    ['Overhead press', 'weight', 'barbell', 'shoulders', 'triceps traps'],
    ['Dumbbell shoulder press', 'weight', 'dumbbell', 'shoulders', 'triceps'],
    ['Lateral raise', 'weight', 'dumbbell', 'shoulders', ''],
    ['Front raise', 'weight', 'dumbbell', 'shoulders', ''],
    ['Rear delt fly', 'weight', 'dumbbell', 'shoulders', 'upper back'],
    ['Upright row', 'weight', 'barbell', 'shoulders traps', 'biceps'],
    // Arms
    ['Barbell curl', 'weight', 'barbell', 'biceps', 'forearms'],
    ['Dumbbell curl', 'weight', 'dumbbell', 'biceps', 'forearms'],
    ['Hammer curl', 'weight', 'dumbbell', 'biceps forearms', ''],
    ['Preacher curl', 'weight', 'ez bar', 'biceps', ''],
    ['Cable curl', 'weight', 'cable', 'biceps', 'forearms'],
    ['Triceps pushdown', 'weight', 'cable', 'triceps', ''],
    ['Overhead triceps extension', 'weight', 'dumbbell', 'triceps', ''],
    ['Skull crushers', 'weight', 'ez bar', 'triceps', ''],
    ['Close-grip bench press', 'weight', 'barbell', 'triceps chest', 'shoulders'],
    ['Bench dips', 'bodyweight', 'bench', 'triceps', 'chest shoulders'],
    ['Wrist curl', 'weight', 'dumbbell', 'forearms', ''],
    // Legs
    ['Back squat', 'weight', 'barbell', 'quads glutes', 'hamstrings lower back'],
    ['Front squat', 'weight', 'barbell', 'quads', 'glutes abs'],
    ['Goblet squat', 'weight', 'dumbbell', 'quads glutes', 'abs'],
    ['Leg press', 'weight', 'machine', 'quads glutes', 'hamstrings'],
    ['Romanian deadlift', 'weight', 'barbell', 'hamstrings glutes', 'lower back'],
    ['Walking lunges', 'weight', 'dumbbell', 'quads glutes', 'hamstrings'],
    ['Bulgarian split squat', 'weight', 'dumbbell', 'quads glutes', 'hamstrings'],
    ['Leg extension', 'weight', 'machine', 'quads', ''],
    ['Leg curl', 'weight', 'machine', 'hamstrings', 'calves'],
    ['Hip thrust', 'weight', 'barbell', 'glutes', 'hamstrings'],
    ['Glute bridge', 'bodyweight', 'none', 'glutes', 'hamstrings'],
    ['Hip adduction (machine)', 'weight', 'machine', 'adductors', ''],
    ['Standing calf raise', 'weight', 'machine', 'calves', ''],
    ['Seated calf raise', 'weight', 'machine', 'calves', ''],
    ['Step-ups', 'weight', 'dumbbell', 'quads glutes', 'calves'],
    // Core
    ['Hanging leg raise', 'bodyweight', 'bar', 'abs', 'obliques forearms'],
    ['Cable crunch', 'weight', 'cable', 'abs', ''],
    ['Russian twist', 'bodyweight', 'none', 'obliques', 'abs'],
    ['Side plank', 'time', 'none', 'obliques', 'abs shoulders'],
    ['Ab wheel rollout', 'bodyweight', 'ab wheel', 'abs', 'lats shoulders'],
    ['Bicycle crunch', 'bodyweight', 'none', 'abs obliques', ''],
    // Cardio / carries
    ['Treadmill', 'cardio', 'machine', 'cardio', 'quads calves'],
    ['Cycling', 'cardio', 'machine', 'cardio', 'quads'],
    ['Rowing machine', 'cardio', 'machine', 'cardio', 'upper back lats quads'],
    ['Stair climber', 'cardio', 'machine', 'cardio', 'glutes quads calves'],
    ['Farmer carry', 'time', 'dumbbell', 'forearms traps', 'abs'],
    ['Dead hang', 'time', 'bar', 'forearms', 'lats'],
  ];
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const LIBRARY = L.map(([name, type, equipment, p, s]) => ({ id: 'x-' + slug(name), name, type, equipment, primary: parseMuscles(p), secondary: parseMuscles(s) }));
  function parseMuscles(str) {
    const out = []; const words = String(str).split(' ').filter(Boolean);
    for (let i = 0; i < words.length; i++) {
      if ((words[i] === 'upper' || words[i] === 'lower') && words[i + 1] === 'back') { out.push(words[i] + ' back'); i++; } else out.push(words[i]);
    }
    return out;
  }

  // ---------------------------------------------------------------- ids, dates
  function uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseYmd(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d, 12); }
  function addDays(s, n) { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
  function weekday(s) { return parseYmd(s).getDay(); }
  function daysBetween(a, b) { return Math.round((parseYmd(b) - parseYmd(a)) / 86400000); }

  // ---------------------------------------------------------------- default state
  const SET = (reps, kg, extra) => Object.assign({ type: 'normal', reps: reps == null ? null : reps, kg: kg == null ? null : kg, sec: null }, extra || {});
  function item(exId, sets, o) {
    o = o || {};
    return { id: uid('it'), exId, sets, rest: o.rest == null ? 90 : o.rest, repMin: o.repMin || null, repMax: o.repMax || null, inc: o.inc == null ? 2.5 : o.inc, backup: o.backup || null, note: o.note || '' };
  }
  const rep = (n, k, r, opt) => Array.from({ length: n }, () => SET(r, k)).map((s) => Object.assign(s, opt || {}));
  const sec = (n, s) => Array.from({ length: n }, () => SET(null, null, { sec: s }));

  function kaizenHomePlan() {
    const all = () => [
      item('x-squats', rep(3, null, 15), { rest: 60, repMin: 12, repMax: 15 }),
      item('x-push-ups', rep(3, null, 12), { rest: 60, repMin: 10, repMax: 15 }),
      item('x-jumping-jacks', sec(3, 45), { rest: 30 }),
      item('x-burpees', rep(3, null, 10), { rest: 60 }),
      item('x-handwalks', rep(3, null, 8), { rest: 60 }),
      item('x-mountain-climbers', sec(3, 30), { rest: 30 }),
      item('x-crunches', rep(3, null, 20), { rest: 30 }),
      item('x-leg-raises', rep(3, null, 15), { rest: 30 }),
      item('x-plank', sec(3, 45), { rest: 30 }),
      item('x-skipping', [SET(null, null, { sec: 600 })], { rest: 0, note: 'Log your skip count in the notes' }),
    ];
    const r = (name, day, items, note) => ({ id: uid('rt'), name, day, items, note: note || '' });
    return [
      r('Full cardio & functional', 1, all()),
      r('Back & biceps', 2, [item('x-pull-ups', rep(3, null, 8)), item('x-one-arm-dumbbell-row', rep(3, null, 10), { repMin: 8, repMax: 12 }), item('x-dumbbell-curl', rep(3, null, 12), { repMin: 10, repMax: 15, inc: 1 }), item('x-hammer-curl', rep(3, null, 12), { repMin: 10, repMax: 15, inc: 1 })], 'Starter exercises — change them to what your trainer gives you'),
      r('Cardio & functional', 3, all()),
      r('Cardio & functional (no squats)', 4, all().filter((i) => i.exId !== 'x-squats'), 'No squats on Thursday'),
      r('Chest, shoulders & triceps', 5, [item('x-push-ups', rep(3, null, 12), { rest: 60, repMin: 10, repMax: 15 })]),
      r('Legs', 6, [item('x-squats', rep(3, null, 15), { rest: 60, repMin: 12, repMax: 15 })]),
      r('Morning cardio', 0, [item('x-skipping', [SET(null, null, { sec: 600 })], { rest: 0 }), item('x-jumping-jacks', sec(3, 45), { rest: 30 })]),
    ];
  }

  const STARTERS = {
    'Kaizen home plan (your current split)': kaizenHomePlan,
    'Push / Pull / Legs': () => {
      const r = (name, day, items) => ({ id: uid('rt'), name, day, items, note: '' });
      const push = () => [item('x-bench-press', rep(3, 40, 8), { repMin: 6, repMax: 10, rest: 150 }), item('x-overhead-press', rep(3, 25, 8), { repMin: 6, repMax: 10, rest: 120 }), item('x-incline-dumbbell-press', rep(3, 14, 10), { repMin: 8, repMax: 12, inc: 2 }), item('x-lateral-raise', rep(3, 6, 12), { repMin: 12, repMax: 15, inc: 1, rest: 60 }), item('x-triceps-pushdown', rep(3, 20, 12), { repMin: 10, repMax: 15, rest: 60 })];
      const pull = () => [item('x-deadlift', rep(3, 60, 5), { repMin: 5, repMax: 8, rest: 180, inc: 5 }), item('x-lat-pulldown', rep(3, 40, 10), { repMin: 8, repMax: 12 }), item('x-seated-cable-row', rep(3, 35, 10), { repMin: 8, repMax: 12 }), item('x-face-pull', rep(3, 15, 15), { repMin: 12, repMax: 20, rest: 60 }), item('x-dumbbell-curl', rep(3, 8, 12), { repMin: 10, repMax: 15, inc: 1, rest: 60 })];
      const legs = () => [item('x-back-squat', rep(3, 50, 8), { repMin: 6, repMax: 10, rest: 180, inc: 5 }), item('x-romanian-deadlift', rep(3, 40, 10), { repMin: 8, repMax: 12, rest: 120 }), item('x-leg-press', rep(3, 80, 12), { repMin: 10, repMax: 15, inc: 5 }), item('x-leg-curl', rep(3, 25, 12), { repMin: 10, repMax: 15 }), item('x-standing-calf-raise', rep(3, 40, 15), { repMin: 12, repMax: 20, rest: 60 })];
      return [r('Push', 1, push()), r('Pull', 2, pull()), r('Legs', 3, legs()), r('Push', 4, push()), r('Pull', 5, pull()), r('Legs', 6, legs())];
    },
    'Upper / Lower': () => {
      const r = (name, day, items) => ({ id: uid('rt'), name, day, items, note: '' });
      const up = () => [item('x-bench-press', rep(3, 40, 8), { repMin: 6, repMax: 10, rest: 150 }), item('x-barbell-row', rep(3, 40, 8), { repMin: 6, repMax: 10, rest: 120 }), item('x-dumbbell-shoulder-press', rep(3, 12, 10), { repMin: 8, repMax: 12, inc: 2 }), item('x-lat-pulldown', rep(3, 40, 10), { repMin: 8, repMax: 12 }), item('x-dumbbell-curl', rep(2, 8, 12), { repMin: 10, repMax: 15, inc: 1 }), item('x-triceps-pushdown', rep(2, 20, 12), { repMin: 10, repMax: 15 })];
      const low = () => [item('x-back-squat', rep(3, 50, 8), { repMin: 6, repMax: 10, rest: 180, inc: 5 }), item('x-romanian-deadlift', rep(3, 40, 10), { repMin: 8, repMax: 12 }), item('x-walking-lunges', rep(3, 10, 10), { repMin: 8, repMax: 12, inc: 2 }), item('x-leg-curl', rep(3, 25, 12), { repMin: 10, repMax: 15 }), item('x-hanging-leg-raise', rep(3, null, 12))];
      return [r('Upper A', 1, up()), r('Lower A', 2, low()), r('Upper B', 4, up()), r('Lower B', 5, low())];
    },
    'Full body (3 days)': () => {
      const r = (name, day, items) => ({ id: uid('rt'), name, day, items, note: '' });
      const fb = () => [item('x-goblet-squat', rep(3, 16, 10), { repMin: 8, repMax: 12, inc: 2 }), item('x-dumbbell-bench-press', rep(3, 14, 10), { repMin: 8, repMax: 12, inc: 2 }), item('x-one-arm-dumbbell-row', rep(3, 16, 10), { repMin: 8, repMax: 12, inc: 2 }), item('x-romanian-deadlift', rep(3, 40, 10), { repMin: 8, repMax: 12 }), item('x-plank', sec(3, 45), { rest: 45 })];
      return [r('Full body', 1, fb()), r('Full body', 3, fb()), r('Full body', 5, fb())];
    },
    '5×5 strength': () => {
      const r = (name, day, items) => ({ id: uid('rt'), name, day, items, note: '' });
      const a = () => [item('x-back-squat', rep(5, 40, 5), { rest: 180, inc: 2.5 }), item('x-bench-press', rep(5, 30, 5), { rest: 180 }), item('x-barbell-row', rep(5, 30, 5), { rest: 180 })];
      const b = () => [item('x-back-squat', rep(5, 40, 5), { rest: 180, inc: 2.5 }), item('x-overhead-press', rep(5, 20, 5), { rest: 180 }), item('x-deadlift', rep(1, 50, 5), { rest: 180, inc: 5 })];
      return [r('5×5 A', 1, a()), r('5×5 B', 3, b()), r('5×5 A', 5, a())];
    },
  };

  function defaultState() {
    return {
      v: 1,
      settings: { barKg: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25], rest: 90, effort: 'off', weekStart: 1, goalKg: null, goalMode: 'lose', heightCm: null, sound: true, vibrate: true, flash: false },
      customExercises: [],
      routines: kaizenHomePlan(),
      overrides: {}, // 'YYYY-MM-DD': routineId | '' (rest)
      workouts: [],
      body: [],
      photos: [],
      active: null,
    };
  }

  // ---------------------------------------------------------------- lookup helpers
  function allExercises(state) { return LIBRARY.concat(state.customExercises || []); }
  function exById(state, id) { return allExercises(state).find((e) => e.id === id) || { id, name: id.replace(/^x-|^c-/, '').replace(/-/g, ' '), type: 'weight', primary: [], secondary: [] }; }

  // Which routine is planned for a date? Override wins; '' means rest.
  function routineFor(state, date) {
    if (state.overrides && Object.prototype.hasOwnProperty.call(state.overrides, date)) {
      const id = state.overrides[date];
      return id ? state.routines.find((r) => r.id === id) || null : null;
    }
    // A routine moved *away* from its weekday to another date is skipped on its usual day
    const wd = weekday(date);
    const r = state.routines.find((x) => x.day === wd) || null;
    return r;
  }
  function nextSession(state, from) {
    for (let i = 1; i <= 14; i++) { const d = addDays(from, i); const r = routineFor(state, d); if (r) return { date: d, routine: r }; }
    return null;
  }

  // ---------------------------------------------------------------- strength maths
  function e1rm(kg, reps) {
    if (!kg || !reps || reps < 1) return 0;
    if (reps === 1) return kg;
    return Math.round(kg * (1 + reps / 30) * 10) / 10; // Epley
  }
  function setVolume(s) { return (s.done && s.type !== 'warmup' && s.kg && s.reps) ? s.kg * s.reps : 0; }
  function workoutVolume(w) { return Math.round(w.entries.reduce((a, e) => a + e.sets.reduce((b, s) => b + setVolume(s), 0), 0)); }
  function doneSets(w) { return w.entries.reduce((a, e) => a + e.sets.filter((s) => s.done && s.type !== 'warmup').length, 0); }

  // History of one exercise: [{date, workoutId, sets:[done working sets]}], newest first
  function exHistory(state, exId, beforeWorkoutId) {
    const out = [];
    const ws = state.workouts.slice().sort((a, b) => (b.date + (b.start || '')).localeCompare(a.date + (a.start || '')));
    for (const w of ws) {
      if (w.id === beforeWorkoutId) continue;
      for (const e of w.entries) {
        if (e.exId !== exId) continue;
        const sets = e.sets.filter((s) => s.done && s.type !== 'warmup');
        if (sets.length) out.push({ date: w.date, workoutId: w.id, sets });
      }
    }
    return out;
  }
  function bests(state, exId, excludeWorkoutId) {
    let kg = 0, e = 0, reps = 0, sec = 0, vol = 0;
    for (const h of exHistory(state, exId, excludeWorkoutId)) {
      let v = 0;
      for (const s of h.sets) {
        kg = Math.max(kg, s.kg || 0); e = Math.max(e, e1rm(s.kg, s.reps)); reps = Math.max(reps, s.reps || 0); sec = Math.max(sec, s.sec || 0); v += (s.kg || 0) * (s.reps || 0);
      }
      vol = Math.max(vol, v);
    }
    return { kg, e1rm: e, reps, sec, vol };
  }
  // What a just-completed set beat. Returns a list like ['Weight PR', 'e1RM PR'].
  function setPRs(prev, ex, s) {
    if (!s.done || s.type === 'warmup') return [];
    const out = [];
    if (ex.type === 'weight') {
      if (s.kg && prev.kg && s.kg > prev.kg) out.push('Heaviest');
      const e = e1rm(s.kg, s.reps);
      if (e && prev.e1rm && e > prev.e1rm) out.push('Best e1RM');
    } else if (ex.type === 'bodyweight') {
      if (s.reps && prev.reps && s.reps > prev.reps) out.push('Most reps');
    } else if (s.sec && prev.sec && s.sec > prev.sec) out.push('Longest');
    return out;
  }

  // Double progression. Returns {kg, reps, sec, why} for each working set of a plan item.
  function suggest(state, it, beforeWorkoutId) {
    const ex = exById(state, it.exId);
    const last = exHistory(state, it.exId, beforeWorkoutId)[0];
    const plan = it.sets.map((s) => ({ type: s.type || 'normal', kg: s.kg, reps: s.reps, sec: s.sec }));
    if (!last) return { sets: plan, why: 'First time — planned values' };
    const lw = last.sets;
    const topKg = Math.max.apply(null, lw.map((s) => s.kg || 0));
    if (ex.type === 'time' || ex.type === 'cardio') {
      const bestSec = Math.max.apply(null, lw.map((s) => s.sec || 0));
      return { sets: plan.map((p) => Object.assign(p, { sec: p.type === 'warmup' ? p.sec : Math.max(p.sec || 0, bestSec) || p.sec })), why: 'Matches your last ' + fmtSec(bestSec) };
    }
    const max = it.repMax, min = it.repMin;
    if (ex.type === 'bodyweight' || !topKg) {
      const lastReps = lw.map((s) => s.reps || 0);
      const allTop = max && lastReps.every((r) => r >= max);
      return {
        sets: plan.map((p, i) => { if (p.type === 'warmup') return p; const lr = lastReps[i] || lastReps[lastReps.length - 1] || p.reps || 0; return Object.assign(p, { kg: topKg || p.kg, reps: max ? Math.max(lr, Math.min(max, lr + 1)) : (lastReps[i] || p.reps) }); }),
        why: allTop ? 'You hit ' + max + ' reps on every set — make it harder (add weight or a slower tempo)' : max ? 'One more rep than last time, up to ' + max : 'Same as last time',
      };
    }
    const working = lw.filter((s) => (s.kg || 0) >= topKg - 0.001);
    const target = max || (it.sets.find((s) => s.type !== 'warmup') || {}).reps || 0;
    const hitAll = working.length >= plan.filter((p) => p.type !== 'warmup').length && working.every((s) => (s.reps || 0) >= target);
    if (hitAll) {
      const kg = round(topKg + (it.inc || 2.5), 0.25);
      return { sets: plan.map((p) => p.type === 'warmup' ? p : Object.assign(p, { kg, reps: min || target })), why: 'All sets hit ' + target + ' reps last time → +' + (it.inc || 2.5) + ' kg' };
    }
    const lastReps = working.map((s) => s.reps || 0);
    return {
      sets: plan.map((p, i) => p.type === 'warmup' ? p : Object.assign(p, { kg: topKg, reps: max ? Math.min(max, (lastReps[i] != null ? lastReps[i] : lastReps[lastReps.length - 1] || 0) + 1) : (lastReps[i] || p.reps) })),
      why: max ? 'Same weight, aim for one more rep (range ' + (min || '?') + '–' + max + ')' : 'Missed reps last time — same weight, no increase',
    };
  }
  function round(v, step) { return Math.round(v / step) * step; }
  function fmtSec(s) { s = Math.round(s || 0); if (s < 60) return s + 's'; const m = Math.floor(s / 60), r = s % 60; return m + ':' + pad(r); }

  // Plate maths: plates per side for a barbell total. Returns {perSide:[...], left: remainder kg}
  function plates(total, bar, available) {
    let side = (total - bar) / 2;
    if (side < 0) return { perSide: [], left: total - bar, ok: false };
    const out = [];
    for (const p of available.slice().sort((a, b) => b - a)) { while (side >= p - 1e-9) { out.push(p); side = Math.round((side - p) * 1000) / 1000; } }
    return { perSide: out, left: Math.round(side * 2 * 100) / 100, ok: side < 1e-9 };
  }

  // Volume (working sets) per muscle over [from, to]. Secondary muscles count as half a set.
  function muscleSets(state, from, to) {
    const m = {}; MUSCLES.forEach((k) => { m[k] = 0; });
    const last = {};
    for (const w of state.workouts) {
      if (w.date < from || w.date > to) continue;
      for (const e of w.entries) {
        const ex = exById(state, e.exId);
        const n = e.sets.filter((s) => s.done && s.type !== 'warmup').length;
        if (!n) continue;
        ex.primary.forEach((k) => { m[k] = (m[k] || 0) + n; });
        ex.secondary.forEach((k) => { m[k] = (m[k] || 0) + n / 2; });
      }
    }
    return m;
  }
  function lastTrained(state) {
    const out = {};
    for (const w of state.workouts) for (const e of w.entries) {
      if (!e.sets.some((s) => s.done)) continue;
      exById(state, e.exId).primary.forEach((k) => { if (!out[k] || w.date > out[k]) out[k] = w.date; });
    }
    return out;
  }

  function streakWeeks(state, today) {
    // consecutive weeks (Mon-based) with at least one workout, counting back from this week
    const weeks = new Set(state.workouts.map((w) => weekKey(w.date)));
    let n = 0; let d = today;
    if (!weeks.has(weekKey(d))) d = addDays(d, -7);
    while (weeks.has(weekKey(d))) { n++; d = addDays(d, -7); }
    return n;
  }
  function weekKey(date) { const wd = (weekday(date) + 6) % 7; return addDays(date, -wd); }

  // Body weight trend: kg per week from a least-squares line over the last `days`.
  function weeklyRate(body, today, days) {
    const pts = body.filter((b) => b.kg && daysBetween(b.date, today) <= (days || 28) && daysBetween(b.date, today) >= 0).map((b) => [-daysBetween(b.date, today), b.kg]);
    if (pts.length < 2) return null;
    const n = pts.length, sx = pts.reduce((a, p) => a + p[0], 0), sy = pts.reduce((a, p) => a + p[1], 0);
    const sxx = pts.reduce((a, p) => a + p[0] * p[0], 0), sxy = pts.reduce((a, p) => a + p[0] * p[1], 0);
    const den = n * sxx - sx * sx; if (!den) return null;
    return Math.round(((n * sxy - sx * sy) / den) * 7 * 100) / 100;
  }

  // ---------------------------------------------------------------- workouts
  function startWorkout(state, routine, date, now) {
    const w = { id: uid('wo'), date, start: (now || new Date()).toISOString(), end: null, routineId: routine ? routine.id : null, name: routine ? routine.name : 'Free workout', notes: '', entries: [] };
    if (routine) routine.items.forEach((it) => { w.entries.push(entryFromItem(state, it, w.id)); });
    return w;
  }
  function entryFromItem(state, it, wid) {
    const sg = suggest(state, it, wid);
    return { id: uid('en'), exId: it.exId, itemId: it.id, rest: it.rest, backup: it.backup || null, why: sg.why, note: it.note || '', sets: sg.sets.map((s) => ({ type: s.type || 'normal', kg: s.kg == null ? null : s.kg, reps: s.reps == null ? null : s.reps, sec: s.sec == null ? null : s.sec, rpe: null, done: false })) };
  }

  // ---------------------------------------------------------------- import / export
  function parseCsv(text) {
    const rows = []; let row = [], cur = '', q = false;
    text = String(text).replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim() !== ''));
  }
  function csvCell(v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }

  // Imports Strong or Hevy CSV exports. Returns {workouts, customExercises, format}
  function importCsv(state, text) {
    const rows = parseCsv(text); if (!rows.length) throw new Error('Empty file');
    const h = rows[0].map((x) => x.trim().toLowerCase());
    const col = (names) => { for (const n of names) { const i = h.indexOf(n); if (i >= 0) return i; } return -1; };
    let fmt;
    if (col(['exercise_title']) >= 0) fmt = 'Hevy';
    else if (col(['exercise name']) >= 0) fmt = 'Strong';
    else throw new Error('Unrecognised CSV — export from Strong or Hevy, or use a Kaizen Fit JSON backup');
    const ix = fmt === 'Hevy'
      ? { date: col(['start_time']), name: col(['title']), ex: col(['exercise_title']), kg: col(['weight_kg']), lbs: col(['weight_lbs']), reps: col(['reps']), sec: col(['duration_seconds']), type: col(['set_type']), rpe: col(['rpe']), end: col(['end_time']) }
      : { date: col(['date']), name: col(['workout name']), ex: col(['exercise name']), kg: col(['weight', 'weight (kg)']), reps: col(['reps']), sec: col(['seconds']), rpe: col(['rpe']), order: col(['set order']) };
    const known = {}; allExercises(state).forEach((e) => { known[e.name.toLowerCase()] = e.id; });
    const custom = [];
    const byKey = {};
    const list = [];
    for (const r of rows.slice(1)) {
      const rawDate = r[ix.date] || ''; const date = toYmd(rawDate); if (!date) continue;
      const key = rawDate + '|' + (r[ix.name] || '');
      let w = byKey[key];
      if (!w) { w = byKey[key] = { id: uid('wo'), date, start: toIso(rawDate), end: ix.end >= 0 ? toIso(r[ix.end]) : null, routineId: null, name: r[ix.name] || 'Imported workout', notes: 'Imported from ' + fmt, entries: [] }; list.push(w); }
      const exName = (r[ix.ex] || '').replace(/\s*\(.*?\)\s*$/, '').trim() || 'Exercise';
      let exId = known[(r[ix.ex] || '').toLowerCase()] || known[exName.toLowerCase()];
      if (!exId) { exId = 'c-' + slug(exName); known[exName.toLowerCase()] = exId; custom.push({ id: exId, name: exName, type: 'weight', equipment: '', primary: [], secondary: [], custom: true }); }
      let e = w.entries[w.entries.length - 1];
      if (!e || e.exId !== exId) { e = { id: uid('en'), exId, sets: [], rest: 90 }; w.entries.push(e); }
      let kg = num(r[ix.kg]); if (kg == null && ix.lbs >= 0) { const lb = num(r[ix.lbs]); kg = lb == null ? null : Math.round(lb * 0.45359237 * 10) / 10; }
      const t = (ix.type >= 0 ? r[ix.type] : (r[ix.order] === 'W' ? 'warmup' : '')) || '';
      e.sets.push({ type: /warm/i.test(t) ? 'warmup' : /drop/i.test(t) ? 'drop' : 'normal', kg: kg || null, reps: num(r[ix.reps]), sec: num(r[ix.sec]) || null, rpe: num(r[ix.rpe]), done: true });
    }
    // set exercise types for custom ones from the data
    custom.forEach((c) => {
      let anyKg = false, anySec = false;
      list.forEach((w) => w.entries.forEach((e) => { if (e.exId === c.id) e.sets.forEach((s) => { if (s.kg) anyKg = true; if (s.sec) anySec = true; }); }));
      c.type = anyKg ? 'weight' : anySec ? 'time' : 'bodyweight';
    });
    return { workouts: list, customExercises: custom, format: fmt };
  }
  function num(v) { if (v == null || String(v).trim() === '') return null; const n = Number(String(v).replace(',', '.')); return isFinite(n) ? n : null; }
  const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  function toYmd(s) {
    s = String(s || '').trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[1] + '-' + m[2] + '-' + m[3];
    m = s.match(/^(\d{1,2}) (\w{3}) (\d{4})/); if (m && MONTHS[m[2].toLowerCase()]) return m[3] + '-' + pad(MONTHS[m[2].toLowerCase()]) + '-' + pad(m[1]); // Hevy "12 Nov 2026, 18:05"
    return null;
  }
  function toIso(s) { const d = toYmd(s); if (!d) return null; const t = String(s).match(/(\d{1,2}):(\d{2})/); return d + 'T' + (t ? pad(t[1]) + ':' + t[2] : '12:00') + ':00'; }

  function exportCsv(state) {
    const out = [['Date', 'Workout', 'Exercise', 'Set', 'Type', 'Weight kg', 'Reps', 'Seconds', 'RPE', 'e1RM'].join(',')];
    state.workouts.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach((w) => w.entries.forEach((e) => {
      const ex = exById(state, e.exId);
      e.sets.filter((s) => s.done).forEach((s, i) => out.push([w.date, w.name, ex.name, i + 1, s.type, s.kg, s.reps, s.sec, s.rpe, e1rm(s.kg, s.reps) || ''].map(csvCell).join(',')));
    }));
    out.push('');
    out.push(['Date', 'Body weight kg', 'Waist cm', 'Chest cm', 'Arm cm', 'Hip cm', 'Thigh cm', 'Body fat %', 'Notes'].join(','));
    state.body.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach((b) => out.push([b.date, b.kg, b.waist, b.chest, b.arm, b.hip, b.thigh, b.bf, b.notes].map(csvCell).join(',')));
    return out.join('\n');
  }

  // Validate a JSON backup before replacing state.
  function checkBackup(obj) {
    if (!obj || typeof obj !== 'object' || obj.app !== 'kaizen-fit-gym' || !obj.state) throw new Error('Not a Kaizen Fit Gym backup');
    const s = obj.state;
    ['routines', 'workouts', 'body'].forEach((k) => { if (!Array.isArray(s[k])) throw new Error('Backup is missing ' + k); });
    const d = defaultState();
    return Object.assign(d, s, { settings: Object.assign(d.settings, s.settings || {}), active: s.active || null });
  }

  const API = { MUSCLES, LIBRARY, STARTERS, uid, ymd, parseYmd, addDays, weekday, daysBetween, defaultState, allExercises, exById, routineFor, nextSession, e1rm, setVolume, workoutVolume, doneSets, exHistory, bests, setPRs, suggest, plates, muscleSets, lastTrained, streakWeeks, weekKey, weeklyRate, startWorkout, entryFromItem, parseCsv, importCsv, exportCsv, checkBackup, fmtSec, slug, item, SET };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.KF = API;
})(typeof window !== "undefined" ? window : this);
