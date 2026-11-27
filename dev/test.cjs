// Logic tests for core.js:  node dev/test.cjs
const K = require('../core.js');
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log('  ok  ' + name); } catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); } }
function eq(a, b, msg) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error((msg || '') + ' expected ' + y + ' got ' + x); }
function ok(v, msg) { if (!v) throw new Error(msg || 'expected truthy'); }

const wo = (date, exId, sets, name) => ({ id: K.uid('wo'), date, start: date + 'T10:00:00', end: date + 'T11:00:00', name: name || 'W', entries: [{ id: K.uid('en'), exId, sets: sets.map((s) => Object.assign({ type: 'normal', done: true, sec: null, rpe: null }, s)) }] });

t('library ids are unique and muscles are known', () => {
  const ids = new Set(); K.LIBRARY.forEach((e) => { ok(!ids.has(e.id), 'dup ' + e.id); ids.add(e.id); e.primary.concat(e.secondary).forEach((m) => ok(K.MUSCLES.includes(m), e.name + ' bad muscle ' + m)); ok(e.primary.length, e.name + ' has no primary'); });
  ok(K.LIBRARY.length >= 70);
});
t('every starter plan uses real exercises', () => {
  Object.entries(K.STARTERS).forEach(([n, f]) => f().forEach((r) => r.items.forEach((it) => ok(K.LIBRARY.some((e) => e.id === it.exId), n + ': ' + it.exId))));
});
t('default plan matches the personal split (Thursday has no squats)', () => {
  const s = K.defaultState();
  const thu = s.routines.find((r) => r.day === 4); ok(thu && !thu.items.some((i) => i.exId === 'x-squats'));
  const mon = s.routines.find((r) => r.day === 1); ok(mon.items.some((i) => i.exId === 'x-squats') && mon.items.length === 10);
  eq(s.routines.map((r) => r.day).sort(), [0, 1, 2, 3, 4, 5, 6]);
});
t('e1RM (Epley)', () => { eq(K.e1rm(100, 1), 100); eq(K.e1rm(100, 5), 116.7); eq(K.e1rm(0, 5), 0); });
t('routineFor respects weekday and overrides', () => {
  const s = K.defaultState(); const thu = '2026-11-26'; // a Thursday
  eq(K.routineFor(s, thu).day, 4);
  s.overrides[thu] = ''; eq(K.routineFor(s, thu), null);
  const sat = s.routines.find((r) => r.day === 6); s.overrides[thu] = sat.id; eq(K.routineFor(s, thu).id, sat.id);
});
t('double progression: all sets at top of range adds weight', () => {
  const s = K.defaultState(); s.routines = [];
  const it = K.item('x-bench-press', [K.SET(8, 40), K.SET(8, 40), K.SET(8, 40)], { repMin: 6, repMax: 10, inc: 2.5 });
  s.workouts.push(wo('2026-11-20', 'x-bench-press', [{ kg: 40, reps: 10 }, { kg: 40, reps: 10 }, { kg: 40, reps: 10 }]));
  const sg = K.suggest(s, it); eq(sg.sets.map((x) => [x.kg, x.reps]), [[42.5, 6], [42.5, 6], [42.5, 6]]); ok(/\+2.5/.test(sg.why));
});
t('double progression: missed reps never add weight', () => {
  const s = K.defaultState();
  const it = K.item('x-bench-press', [K.SET(8, 40), K.SET(8, 40), K.SET(8, 40)], { repMin: 6, repMax: 10 });
  s.workouts.push(wo('2026-11-20', 'x-bench-press', [{ kg: 40, reps: 10 }, { kg: 40, reps: 9 }, { kg: 40, reps: 7 }]));
  const sg = K.suggest(s, it); eq(sg.sets.map((x) => [x.kg, x.reps]), [[40, 10], [40, 10], [40, 8]]);
});
t('bodyweight: never suggests fewer reps than last time', () => {
  const s = K.defaultState();
  const it = K.item('x-push-ups', [K.SET(12), K.SET(12), K.SET(12)], { repMin: 10, repMax: 15 });
  s.workouts.push(wo('2026-11-20', 'x-push-ups', [{ reps: 19 }, { reps: 18 }, { reps: 12 }]));
  eq(K.suggest(s, it).sets.map((x) => x.reps), [19, 18, 13]);
});
t('first time uses the planned values', () => {
  const s = K.defaultState(); const it = K.item('x-deadlift', [K.SET(5, 60)], {}); const sg = K.suggest(s, it); eq(sg.sets[0].kg, 60); ok(/First time/.test(sg.why));
});
t('warm-up sets are excluded from volume, history and records', () => {
  const s = K.defaultState();
  const w = wo('2026-11-20', 'x-back-squat', [{ type: 'warmup', kg: 20, reps: 10 }, { kg: 60, reps: 5 }]); s.workouts.push(w);
  eq(K.workoutVolume(w), 300); eq(K.doneSets(w), 1); eq(K.exHistory(s, 'x-back-squat')[0].sets.length, 1); eq(K.bests(s, 'x-back-squat').kg, 60);
});
t('PR detection', () => {
  const prev = { kg: 60, e1rm: 70, reps: 12, sec: 45 };
  eq(K.setPRs(prev, { type: 'weight' }, { done: true, type: 'normal', kg: 62.5, reps: 3 }), ['Heaviest']);
  eq(K.setPRs(prev, { type: 'weight' }, { done: true, type: 'normal', kg: 55, reps: 10 }), ['Best e1RM']);
  eq(K.setPRs(prev, { type: 'bodyweight' }, { done: true, type: 'normal', reps: 13 }), ['Most reps']);
  eq(K.setPRs(prev, { type: 'weight' }, { done: false, type: 'normal', kg: 100, reps: 1 }), []);
});
t('plate maths', () => {
  eq(K.plates(100, 20, [25, 20, 15, 10, 5, 2.5, 1.25]).perSide, [25, 15]);
  eq(K.plates(62.5, 20, [20, 10, 5, 2.5, 1.25]).perSide, [20, 1.25]);
  const odd = K.plates(61, 20, [20, 10, 5, 2.5]); ok(!odd.ok); eq(odd.left, 1);
  ok(!K.plates(15, 20, [5]).ok);
});
t('muscle volume counts secondary as half', () => {
  const s = K.defaultState(); s.workouts.push(wo('2026-11-20', 'x-bench-press', [{ kg: 40, reps: 8 }, { kg: 40, reps: 8 }]));
  const m = K.muscleSets(s, '2026-11-14', '2026-11-20'); eq(m.chest, 2); eq(m.triceps, 1); eq(m.quads, 0);
});
t('weekly body-weight rate', () => {
  const body = [{ date: '2026-11-01', kg: 80 }, { date: '2026-11-08', kg: 79.5 }, { date: '2026-11-15', kg: 79 }, { date: '2026-11-22', kg: 78.5 }];
  eq(K.weeklyRate(body, '2026-11-22', 28), -0.5); eq(K.weeklyRate(body.slice(0, 1), '2026-11-22'), null);
});
t('week streak', () => {
  const s = K.defaultState(); ['2026-11-25', '2026-11-18', '2026-11-11', '2026-10-28'].forEach((d) => s.workouts.push(wo(d, 'x-push-ups', [{ reps: 10 }])));
  eq(K.streakWeeks(s, '2026-11-27'), 3);
});
t('startWorkout prefills from history and never marks sets done', () => {
  const s = K.defaultState(); s.workouts.push(wo('2026-11-23', 'x-squats', [{ reps: 15 }, { reps: 15 }, { reps: 15 }]));
  const mon = s.routines.find((r) => r.day === 1); const w = K.startWorkout(s, mon, '2026-11-30');
  eq(w.entries.length, 10); ok(w.entries.every((e) => e.sets.every((x) => x.done === false)));
  eq(w.entries[0].sets.map((x) => x.reps), [15, 15, 15]);
});
t('Strong CSV import', () => {
  const csv = 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE\n2026-11-01 18:00:00,"Push, heavy",1h,Bench Press (Barbell),1,60,5,0,0,,,8\n2026-11-01 18:00:00,"Push, heavy",1h,Bench Press (Barbell),2,60,5,0,0,,,\n2026-11-01 18:00:00,"Push, heavy",1h,Cable Fly,1,15,12,0,0,,,\n';
  const r = K.importCsv(K.defaultState(), csv); eq(r.format, 'Strong'); eq(r.workouts.length, 1); eq(r.workouts[0].name, 'Push, heavy');
  eq(r.workouts[0].entries[0].exId, 'x-bench-press'); eq(r.workouts[0].entries[0].sets.length, 2); eq(r.workouts[0].entries[0].sets[0].rpe, 8);
  eq(r.customExercises.map((c) => c.name), ['Cable Fly']);
});
t('Hevy CSV import (lbs converted, warm-up kept as warm-up)', () => {
  const csv = 'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_lbs,reps,distance_miles,duration_seconds,rpe\nLegs,"12 Nov 2026, 18:05","12 Nov 2026, 19:00",,Squat (Barbell),,,0,warmup,95,10,,,\nLegs,"12 Nov 2026, 18:05","12 Nov 2026, 19:00",,Squat (Barbell),,,1,normal,225,5,,,8\n';
  const r = K.importCsv(K.defaultState(), csv); eq(r.format, 'Hevy'); eq(r.workouts[0].date, '2026-11-12');
  const sets = r.workouts[0].entries[0].sets; eq(sets[0].type, 'warmup'); eq(sets[1].kg, 102.1);
});
t('unknown CSV is rejected', () => { let err; try { K.importCsv(K.defaultState(), 'a,b\n1,2'); } catch (e) { err = e; } ok(err && /Unrecognised/.test(err.message)); });
t('CSV export quotes commas', () => {
  const s = K.defaultState(); s.workouts.push(wo('2026-11-20', 'x-bench-press', [{ kg: 40, reps: 8 }], 'Push, A'));
  const out = K.exportCsv(s); ok(out.includes('"Push, A"')); ok(out.includes('Bench press'));
});
t('backup validation', () => {
  let err; try { K.checkBackup({ app: 'other' }); } catch (e) { err = e; } ok(err);
  const st = K.checkBackup({ app: 'kaizen-fit-gym', state: { routines: [], workouts: [], body: [], settings: { rest: 120 } } });
  eq(st.settings.rest, 120); eq(st.settings.barKg, 20); ok(Array.isArray(st.photos));
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
