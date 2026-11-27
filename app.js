/* Kaizen Fit Gym — UI. Plain JS, no build step. Data lives on this device (localStorage + IndexedDB for photos). */
(function () {
  'use strict';
  const K = window.KF;
  const KEY = 'kfg_state_v1';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = () => K.ymd();
  const pl = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const fmtKg = (v) => v == null || v === '' ? '–' : (Math.round(v * 100) / 100).toLocaleString('en-IN');
  const big = (v) => v >= 100000 ? (Math.round(v / 1000)).toLocaleString('en-IN') + 'k' : Math.round(v).toLocaleString('en-IN');
  const fmtDate = (d, o) => K.parseYmd(d).toLocaleDateString('en-IN', o || { day: 'numeric', month: 'short' });
  const numOrNull = (v) => { if (v === '' || v == null) return null; const n = Number(String(v).replace(',', '.')); return isFinite(n) ? n : null; };

  // ------------------------------------------------------------------ state
  // Data is encrypted with a key made from your PIN (PBKDF2 → AES-GCM). Without the PIN it can't be read.
  // KEY is the old unencrypted store; it is moved into ENC the first time a PIN is set.
  const LOCK = 'kfg_lock_v1', ENC = 'kfg_enc_v1', ITER = 250000;
  let S = null, CK = null;
  const te = new TextEncoder(), td = new TextDecoder();
  function lockMeta() { try { return JSON.parse(localStorage.getItem(LOCK) || 'null'); } catch (e) { return null; } }
  function setMeta(m) { localStorage.setItem(LOCK, JSON.stringify(m)); }
  function b64(buf) { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(s) { const b = atob(s); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  async function deriveKey(pin, salt, iter) {
    const base = await crypto.subtle.importKey('raw', te.encode(pin), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function enc(bytes, key) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key || CK, bytes); return { iv, ct }; }
  async function readState(key) {
    const e = JSON.parse(localStorage.getItem(ENC) || 'null'); if (!e) throw new Error('no data');
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(e.iv) }, key, unb64(e.ct));
    return K.checkBackup({ app: 'kaizen-fit-gym', state: JSON.parse(td.decode(pt)) });
  }
  async function writeState(state, key) { const { iv, ct } = await enc(te.encode(JSON.stringify(state)), key); localStorage.setItem(ENC, JSON.stringify({ iv: b64(iv), ct: b64(ct) })); }
  let saving = Promise.resolve(), dirty = false;
  function save() {
    if (!S || !CK) return saving;
    dirty = true; const key = CK, state = S;
    saving = saving.then(async () => { if (!dirty) return; dirty = false; try { await writeState(state, key); } catch (e) { toast('Could not save — storage is full. Export a backup and delete old photos.'); } });
    return saving;
  }
  function legacyState() { try { const raw = localStorage.getItem(KEY); if (raw) return K.checkBackup({ app: 'kaizen-fit-gym', state: JSON.parse(raw) }); } catch (e) { /* ignore */ } return null; }
  const UI = { view: 'home', arg: null, arg2: null, sub: { progress: 'overview', body: 'weight', map: 'volume' }, modal: null, rest: null, photoSel: [], angle: 'all', prevBests: {} };

  // ------------------------------------------------------------------ icons
  const I = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    plan: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/>',
    train: '<path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12"/>',
    progress: '<path d="M4 19V5M4 19h16M8 15l3-4 3 2 5-6"/>',
    body: '<circle cx="12" cy="5" r="2.5"/><path d="M7 9h10l-2 5v7M9 21v-7L7 9"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    check: '<path d="M5 12.5 10 17 19 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM5 5h3v3a3 3 0 0 1-3-3zM19 5h-3v3a3 3 0 0 0 3-3zM12 13v4M8 21h8M9 17h6"/>',
    plate: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/>',
    dots: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
    del: '<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1zM17 9l-5 6M12 9l5 6"/>',
  };
  const ic = (n, extra) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ' + (extra || '') + '>' + I[n] + '</svg>';

  // ------------------------------------------------------------------ routing
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  function route() {
    const parts = (location.hash.replace(/^#/, '') || 'home').split('/');
    UI.view = ['home', 'plan', 'train', 'progress', 'body', 'settings', 'history'].includes(parts[0]) ? parts[0] : 'home';
    UI.arg = parts[1] ? decodeURIComponent(parts[1]) : null;
    UI.arg2 = parts[2] ? decodeURIComponent(parts[2]) : null;
    if (!S) { renderAuth(); return; }
    render();
    window.scrollTo(0, 0);
    wake();
  }
  window.addEventListener('hashchange', route);

  // ------------------------------------------------------------------ render shell
  function render() {
    const nav = [['home', 'Home'], ['plan', 'Plan'], ['train', S.active ? 'Workout' : 'Train'], ['progress', 'Progress'], ['body', 'Body']];
    const cur = UI.view === 'history' ? 'progress' : UI.view;
    const v = VIEWS[UI.view] || VIEWS.home;
    $('#app').innerHTML =
      '<div class="app"><aside class="side">' +
      '<div class="brand"><img src="icons/icon.svg" alt="">Kaizen Fit Gym</div>' +
      '<div class="welcome"><small>Welcome back</small><b>' + esc(greeting()) + '</b></div>' +
      nav.map(([k, t]) => '<button class="nav ' + (cur === k ? 'on' : '') + '" data-a="nav" data-h="#' + k + '">' + ic(k) + t + (k === 'train' && S.active ? '<span class="dot"></span>' : '') + '</button>').join('') +
      '<div class="sp"></div><button class="nav ' + (cur === 'settings' ? 'on' : '') + '" data-a="nav" data-h="#settings">' + ic('settings') + 'Settings</button>' +
      '<button class="nav" data-a="lockNow">' + ic('lock') + 'Lock</button>' +
      '</aside><main class="main" id="main">' + v() + '</main></div>' +
      '<nav class="tabbar">' + nav.map(([k, t]) => '<button class="' + (cur === k ? 'on ' : '') + (k === 'train' ? 'go' : '') + '" data-a="nav" data-h="#' + k + '">' + ic(k) + t + '</button>').join('') + '</nav>' +
      '<div id="restslot"></div><div id="modal"></div>';
    paintRest();
    if (UI.modal) openModal(UI.modal.kind, UI.modal.data, true);
  }
  function greeting() { const h = new Date().getHours(); const m = lockMeta(); const n = m && m.name ? ', ' + m.name.split(' ')[0] : ''; return (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + n; }
  function top(title, sub, right) {
    return '<div class="top"><div><h1>' + title + '</h1>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div><div class="sp"></div>' + (right || '') +
      '<button class="ico" data-a="lockNow" aria-label="Lock">' + ic('lock') + '</button><button class="ico" data-a="nav" data-h="#settings" aria-label="Settings">' + ic('settings') + '</button></div>';
  }
  function backTop(title, sub, h, right) {
    return '<div class="top"><button class="ico" data-a="nav" data-h="' + h + '" aria-label="Back">' + ic('back') + '</button><div style="min-width:0"><h1>' + title + '</h1>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div><div class="sp"></div>' + (right || '') + '</div>';
  }
  function pills(group, opts, cur) { return '<div class="pills">' + opts.map(([k, t]) => '<button class="pill ' + (cur === k ? 'on' : '') + '" data-a="sub" data-g="' + group + '" data-k="' + k + '">' + t + '</button>').join('') + '</div>'; }

  // ------------------------------------------------------------------ helpers over data
  const ex = (id) => K.exById(S, id);
  const routine = (id) => S.routines.find((r) => r.id === id);
  const latestBody = () => S.body.filter((b) => b.kg).sort((a, b) => b.date.localeCompare(a.date))[0] || null;
  const workoutsOn = (d) => S.workouts.filter((w) => w.date === d);
  function routineMuscles(r) { const m = {}; (r ? r.items : []).forEach((it) => { const e = ex(it.exId); e.primary.forEach((k) => { m[k] = (m[k] || 0) + it.sets.length; }); e.secondary.forEach((k) => { m[k] = (m[k] || 0) + it.sets.length / 2; }); }); return m; }
  function entryMuscles(w) { const m = {}; w.entries.forEach((en) => { const e = ex(en.exId); const n = en.sets.length; e.primary.forEach((k) => { m[k] = (m[k] || 0) + n; }); e.secondary.forEach((k) => { m[k] = (m[k] || 0) + n / 2; }); }); return m; }
  function muscleTags(m, n) { return Object.entries(m).filter(([k, v]) => v > 0 && k !== 'cardio').sort((a, b) => b[1] - a[1]).slice(0, n || 4).map(([k]) => '<span class="tag">' + esc(k) + '</span>').join(' ') + (m.cardio ? ' <span class="tag">cardio</span>' : ''); }

  // Records re-read from the whole history in date order, so editing past workouts fixes them.
  function prEvents() {
    const best = {}; const out = [];
    S.workouts.slice().sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''))).forEach((w) => {
      w.entries.forEach((en) => {
        const e = ex(en.exId); const b = best[en.exId] || (best[en.exId] = { kg: 0, e1rm: 0, reps: 0, sec: 0, seen: false });
        let hit = null;
        en.sets.forEach((s) => {
          if (!s.done || s.type === 'warmup') return;
          if (b.seen) { const p = K.setPRs(b, e, s); if (p.length) hit = { label: p[0], set: s }; }
          b.kg = Math.max(b.kg, s.kg || 0); b.e1rm = Math.max(b.e1rm, K.e1rm(s.kg, s.reps)); b.reps = Math.max(b.reps, s.reps || 0); b.sec = Math.max(b.sec, s.sec || 0);
        });
        if (en.sets.some((s) => s.done && s.type !== 'warmup')) b.seen = true;
        if (hit) out.push({ date: w.date, wid: w.id, exId: en.exId, label: hit.label, text: setText(e, hit.set) });
      });
    });
    return out.reverse();
  }
  function setText(e, s) {
    if (!s) return '';
    if (e.type === 'time' || e.type === 'cardio') return K.fmtSec(s.sec) + (s.kg ? ' @ ' + fmtKg(s.kg) + ' kg' : '');
    if (e.type === 'bodyweight') return (s.reps || 0) + ' reps' + (s.kg ? ' +' + fmtKg(s.kg) + ' kg' : '');
    return fmtKg(s.kg) + ' kg × ' + (s.reps || 0);
  }

  // ------------------------------------------------------------------ views
  const VIEWS = {};

  VIEWS.home = function () {
    const d = today(); const r = K.routineFor(S, d); const done = workoutsOn(d);
    const wk = K.weekKey(d);
    const weekDates = Array.from({ length: 7 }, (_, i) => K.addDays(wk, i));
    const weekWos = S.workouts.filter((w) => w.date >= wk && w.date <= K.addDays(wk, 6));
    const vol = weekWos.reduce((a, w) => a + K.workoutVolume(w), 0);
    const lb = latestBody(); const rate = K.weeklyRate(S.body, d, 28);
    const prs = prEvents().slice(0, 5);
    const next = K.nextSession(S, d);
    let todayCard;
    if (S.active) {
      todayCard = '<div class="card dark"><h3>Workout in progress</h3><div class="kpi">' + esc(S.active.name) + '</div><div class="muted" style="margin:6px 0 14px">' + K.doneSets(S.active) + ' sets done · started ' + new Date(S.active.start).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) + '</div><button class="btn blue big" data-a="nav" data-h="#train">Resume workout</button></div>';
    } else if (r) {
      const m = routineMuscles(r);
      todayCard = '<div class="card dark"><div class="row" style="align-items:flex-start"><div class="grow" style="flex:1;min-width:0"><h3>Today · ' + DAYS_LONG[K.weekday(d)] + (done.length ? ' <span class="tag good">✓ trained</span>' : '') + '</h3><div class="kpi">' + esc(r.name) + '</div>' +
        '<div class="muted" style="margin:6px 0 10px">' + pl(r.items.length, 'exercise') + ' · ' + r.items.reduce((a, it) => a + it.sets.length, 0) + ' sets</div><div style="margin-bottom:14px">' + muscleTags(m) + '</div>' +
        (r.note ? '<div class="muted" style="font-size:13px;margin-bottom:12px">' + esc(r.note) + '</div>' : '') +
        '<div class="row wrap"><button class="btn blue big" data-a="start" data-r="' + r.id + '">' + (done.length ? 'Train again' : 'Start workout') + '</button><button class="btn ghost sm" data-a="moveToday">Move</button></div></div>' +
        '<div style="width:96px;flex:none">' + bodySvg('front', m, true) + '</div></div></div>';
    } else {
      todayCard = '<div class="card dark"><h3>Today · ' + DAYS_LONG[K.weekday(d)] + '</h3><div class="kpi">Rest day</div><div class="muted" style="margin:6px 0 14px">' +
        (next ? 'Next: <b style="color:#fff">' + esc(next.routine.name) + '</b> on ' + DAYS_LONG[K.weekday(next.date)] + ' (' + fmtDate(next.date) + ')' : 'Nothing planned — set up your week in Plan.') + '</div>' +
        '<div class="row wrap"><button class="btn ghost" data-a="nav" data-h="#train">Train anyway</button><button class="btn ghost" data-a="nav" data-h="#plan">Open plan</button></div></div>';
    }
    const strip = '<div class="days">' + weekDates.map((x) => { const rr = K.routineFor(S, x); const did = workoutsOn(x).length; return '<div class="day ' + (x === d ? 'on' : '') + '"><b>' + DAYS[K.weekday(x)] + '</b>' + K.parseYmd(x).getDate() + '<i>' + esc(rr ? rr.name : 'Rest') + '</i><div class="dt ' + (did ? 'done' : '') + '"></div></div>'; }).join('') + '</div>';
    const last7 = Array.from({ length: 7 }, (_, i) => K.addDays(d, i - 6));
    const sets7 = last7.map((x) => workoutsOn(x).reduce((a, w) => a + K.doneSets(w), 0));
    const mx = Math.max.apply(null, sets7.concat([1]));
    const bars = '<div class="bars">' + last7.map((x, i) => '<div class="bar"><div class="b ' + (sets7[i] > 0 ? (x === d ? 'today' : 'fill') : '') + '" style="height:' + Math.max(6, (sets7[i] / mx) * 100) + '%" title="' + sets7[i] + ' sets"></div><span>' + DAYS[K.weekday(x)][0] + '</span></div>').join('') + '</div>';
    const weekSets = weekWos.reduce((a, w) => a + K.doneSets(w), 0);
    const lastBackup = S.lastBackup ? K.daysBetween(S.lastBackup.slice(0, 10), d) : null;
    const backupNag = S.workouts.length >= 3 && (lastBackup == null || lastBackup > 14) ? '<div class="card" style="background:var(--warnSoft)"><div class="row wrap"><div class="grow" style="flex:1;min-width:180px"><b>Back up your data</b><div class="faint" style="color:var(--warn)">Everything lives on this phone. ' + (lastBackup == null ? 'You have never exported a backup.' : 'Last backup ' + lastBackup + ' days ago.') + '</div></div><button class="btn sm" data-a="exportJson">Export backup</button></div></div>' : '';
    return top(greeting(), DAYS_LONG[K.weekday(d)] + ', ' + fmtDate(d, { day: 'numeric', month: 'long' })) +
      '<div class="grid">' + backupNag + '<div class="grid g2">' + todayCard +
      '<div class="card"><h3>This week<span class="sp"></span><span class="faint">' + fmtDate(wk) + ' – ' + fmtDate(K.addDays(wk, 6)) + '</span></h3>' + bars + '<div class="grid g3 keep" style="margin-top:14px;grid-template-columns:repeat(3,minmax(0,1fr))">' +
      '<div><div class="kpi num">' + weekWos.length + '</div><div class="faint">workouts</div></div><div><div class="kpi num">' + weekSets + '</div><div class="faint">sets' + (vol ? ' · ' + big(vol) + ' kg' : '') + '</div></div><div><div class="kpi num">' + K.streakWeeks(S, d) + '</div><div class="faint">week streak</div></div></div></div></div>' +
      strip +
      '<div class="grid g2"><div class="card"><h3>' + ic('trophy', 'width="17" height="17"') + 'Recent records<span class="sp"></span><button class="btn xs ghost" data-a="nav" data-h="#progress">All progress</button></h3>' +
      (prs.length ? '<div class="list">' + prs.map((p) => '<button class="li" data-a="nav" data-h="#progress/ex/' + encodeURIComponent(p.exId) + '"><span class="tag blue">' + esc(p.label) + '</span><div class="grow"><div class="t">' + esc(ex(p.exId).name) + '</div><div class="s">' + esc(p.text) + ' · ' + fmtDate(p.date) + '</div></div></button>').join('') + '</div>' : '<div class="empty">Records show up after your second session of an exercise.</div>') + '</div>' +
      '<div class="card"><h3>Body weight<span class="sp"></span><button class="btn xs ghost" data-a="weighIn">+ Weigh in</button></h3>' +
      (lb ? '<div class="row"><div class="kpi num">' + fmtKg(lb.kg) + '<small>kg</small></div><div class="sp"></div>' + (rate != null ? '<span class="tag ' + rateTone(rate) + '">' + (rate > 0 ? '+' : '') + rate + ' kg/week</span>' : '') + '</div><div class="faint">' + fmtDate(lb.date) + (S.settings.goalKg ? ' · goal ' + fmtKg(S.settings.goalKg) + ' kg' : '') + '</div>' + weightChart(90, 150) : '<div class="empty">No weigh-ins yet.</div>') + '</div></div>' +
      '</div>';
  };
  function rateTone(rate) { const m = S.settings.goalMode; if (rate === 0) return ''; if (m === 'lose') return rate < 0 ? 'good' : 'warn'; if (m === 'gain') return rate > 0 ? 'good' : 'warn'; return Math.abs(rate) <= 0.25 ? 'good' : 'warn'; }

  // ---------------------------------------------------------------- plan
  VIEWS.plan = function () {
    if (UI.arg) return routineEditor(routine(UI.arg));
    const d = today();
    const order = S.settings.weekStart === 0 ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 0];
    const unscheduled = S.routines.filter((r) => r.day == null);
    const ov = Object.entries(S.overrides || {}).filter(([k]) => k >= d).sort();
    return top('Plan', 'One routine per weekday. Tap a routine to edit it.', '<button class="btn sm" data-a="newRoutine">' + ic('plus', 'width="15" height="15"') + 'New routine</button><button class="btn sm ghost" data-a="starters">Starter plans</button>') +
      '<div class="grid">' +
      (ov.length ? '<div class="card"><h3>Moved sessions</h3><div class="list">' + ov.map(([k, id]) => '<div class="li"><div class="grow"><div class="t">' + DAYS_LONG[K.weekday(k)] + ', ' + fmtDate(k) + '</div><div class="s">' + (id ? esc((routine(id) || {}).name || 'Deleted routine') : 'Rest (session moved away)') + '</div></div><button class="btn xs ghost" data-a="clearOverride" data-d="' + k + '">Undo</button></div>').join('') + '</div></div>' : '') +
      '<div class="grid g2">' + order.map((wd) => {
        const r = S.routines.find((x) => x.day === wd);
        const isToday = K.weekday(d) === wd;
        if (!r) return '<div class="card"><h3>' + DAYS_LONG[wd] + (isToday ? ' <span class="tag blue">today</span>' : '') + '</h3><div class="row"><span class="muted">Rest day</span><span class="sp"></span><button class="btn xs ghost" data-a="newRoutine" data-day="' + wd + '">+ Add routine</button></div></div>';
        const m = routineMuscles(r);
        return '<button class="card" style="text-align:left" data-a="nav" data-h="#plan/' + r.id + '"><div class="row" style="align-items:flex-start"><div style="flex:1;min-width:0"><h3>' + DAYS_LONG[wd] + (isToday ? ' <span class="tag blue">today</span>' : '') + '</h3><div style="font-weight:700;font-size:17px">' + esc(r.name) + '</div><div class="faint" style="margin:3px 0 8px">' + pl(r.items.length, 'exercise') + ' · ' + r.items.reduce((a, it) => a + it.sets.length, 0) + ' sets</div><div>' + muscleTags(m, 3) + '</div></div><div style="width:58px;flex:none">' + bodySvg('front', m, true) + '</div></div></button>';
      }).join('') + '</div>' +
      (unscheduled.length ? '<div class="card"><h3>Other routines (no fixed day)</h3><div class="list">' + unscheduled.map((r) => '<button class="li" data-a="nav" data-h="#plan/' + r.id + '"><div class="grow"><div class="t">' + esc(r.name) + '</div><div class="s">' + pl(r.items.length, 'exercise') + '</div></div></button>').join('') + '</div></div>' : '') +
      '</div>';
  };

  function routineEditor(r) {
    if (!r) return backTop('Routine not found', '', '#plan');
    const it = r.items;
    return backTop(esc(r.name), r.day == null ? 'No fixed day' : 'Every ' + DAYS_LONG[r.day], '#plan', '<button class="btn sm blue" data-a="start" data-r="' + r.id + '">Start</button>') +
      '<div class="grid">' +
      '<div class="card"><div class="fields"><label class="field"><span>Name</span><input data-f="r.name" data-r="' + r.id + '" value="' + esc(r.name) + '"></label>' +
      '<label class="field"><span>Day</span><select data-f="r.day" data-r="' + r.id + '"><option value="">No fixed day</option>' + DAYS_LONG.map((n, i) => '<option value="' + i + '" ' + (r.day === i ? 'selected' : '') + '>' + n + '</option>').join('') + '</select></label></div>' +
      '<label class="field" style="margin-top:10px"><span>Note (shown before you start)</span><input data-f="r.note" data-r="' + r.id + '" value="' + esc(r.note || '') + '" placeholder="e.g. No squats on Thursday"></label></div>' +
      it.map((x, i) => itemCard(r, x, i)).join('') +
      '<div class="row wrap"><button class="btn" data-a="pickEx" data-mode="routine" data-r="' + r.id + '">' + ic('plus', 'width="15" height="15"') + 'Add exercise</button><span class="sp"></span><button class="btn ghost sm" data-a="dupRoutine" data-r="' + r.id + '">Duplicate</button><button class="btn danger sm" data-a="delRoutine" data-r="' + r.id + '">Delete routine</button></div>' +
      '</div>';
  }
  function itemCard(r, it, i) {
    const e = ex(it.exId);
    const timed = e.type === 'time' || e.type === 'cardio';
    const head = '<div class="sets" style="grid-template-columns:34px repeat(2,minmax(0,1fr)) 44px"><div class="h">Set</div><div class="h">' + (timed ? 'Seconds' : 'Reps') + '</div><div class="h">' + (e.type === 'bodyweight' ? '+kg' : 'kg') + '</div><div></div>';
    const rows = it.sets.map((s, j) => '<button class="sn ' + (s.type || '') + '" data-a="itemSetType" data-r="' + r.id + '" data-i="' + i + '" data-j="' + j + '" title="Tap: normal → warm-up → drop set">' + (s.type === 'warmup' ? 'W' : s.type === 'drop' ? 'D' : j + 1) + '</button>' +
      '<input inputmode="numeric" data-f="is.' + (timed ? 'sec' : 'reps') + '" data-r="' + r.id + '" data-i="' + i + '" data-j="' + j + '" value="' + esc(timed ? s.sec : s.reps) + '">' +
      '<input inputmode="decimal" data-f="is.kg" data-r="' + r.id + '" data-i="' + i + '" data-j="' + j + '" value="' + esc(s.kg) + '" placeholder="' + (e.type === 'weight' ? '' : '–') + '">' +
      '<button class="ico" data-a="itemDelSet" data-r="' + r.id + '" data-i="' + i + '" data-j="' + j + '" aria-label="Delete set">' + ic('x') + '</button>').join('');
    const backups = K.allExercises(S).filter((x) => x.id !== it.exId && x.primary.some((m) => e.primary.includes(m)));
    return '<div class="ex"><div class="exhead"><div style="flex:1;min-width:0"><div class="t">' + (i + 1) + '. ' + esc(e.name) + '</div><div class="faint">' + esc(e.primary.join(', ')) + (e.equipment ? ' · ' + esc(e.equipment) : '') + '</div></div>' +
      '<button class="ico" data-a="itemMove" data-r="' + r.id + '" data-i="' + i + '" data-d="-1" aria-label="Move up">' + ic('up') + '</button><button class="ico" data-a="itemMove" data-r="' + r.id + '" data-i="' + i + '" data-d="1" aria-label="Move down">' + ic('down') + '</button><button class="ico" data-a="itemDel" data-r="' + r.id + '" data-i="' + i + '" aria-label="Remove">' + ic('trash') + '</button></div>' +
      head + rows + '</div><button class="btn xs ghost" style="margin-top:8px" data-a="itemAddSet" data-r="' + r.id + '" data-i="' + i + '">+ Set</button>' +
      '<div class="fields f4" style="margin-top:12px">' +
      '<label class="field"><span>Rest sec</span><input inputmode="numeric" data-f="it.rest" data-r="' + r.id + '" data-i="' + i + '" value="' + esc(it.rest) + '"></label>' +
      (timed ? '' : '<label class="field"><span>Rep range min</span><input inputmode="numeric" data-f="it.repMin" data-r="' + r.id + '" data-i="' + i + '" value="' + esc(it.repMin) + '"></label><label class="field"><span>max</span><input inputmode="numeric" data-f="it.repMax" data-r="' + r.id + '" data-i="' + i + '" value="' + esc(it.repMax) + '"></label>') +
      (e.type === 'weight' ? '<label class="field"><span>+kg when range hit</span><input inputmode="decimal" data-f="it.inc" data-r="' + r.id + '" data-i="' + i + '" value="' + esc(it.inc) + '"></label>' : '') + '</div>' +
      '<div class="fields" style="margin-top:10px"><label class="field"><span>Backup if machine is taken</span><select data-f="it.backup" data-r="' + r.id + '" data-i="' + i + '"><option value="">None</option>' + backups.map((b) => '<option value="' + b.id + '" ' + (it.backup === b.id ? 'selected' : '') + '>' + esc(b.name) + '</option>').join('') + '</select></label>' +
      '<label class="field"><span>Note</span><input data-f="it.note" data-r="' + r.id + '" data-i="' + i + '" value="' + esc(it.note || '') + '"></label></div></div>';
  }

  // ---------------------------------------------------------------- train
  VIEWS.train = function () {
    if (S.active) return workoutView(S.active, 'live');
    const d = today(); const r = K.routineFor(S, d);
    return top('Train', 'Pick a session. Weights are filled in from last time.') +
      '<div class="grid">' +
      (r ? '<div class="card dark"><h3>Planned for today</h3><div class="kpi">' + esc(r.name) + '</div><div class="muted" style="margin:6px 0 14px">' + r.items.map((it) => esc(ex(it.exId).name)).join(' · ') + '</div><button class="btn blue big" data-a="start" data-r="' + r.id + '">Start workout</button></div>' : '<div class="card dark"><h3>Today</h3><div class="kpi">Rest day</div><div class="muted" style="margin-top:6px">You can still train any routine below.</div></div>') +
      '<div class="card"><h3>All routines</h3><div class="list">' + S.routines.map((x) => '<div class="li"><div class="grow"><div class="t">' + esc(x.name) + '</div><div class="s">' + (x.day == null ? 'No fixed day' : DAYS_LONG[x.day]) + ' · ' + pl(x.items.length, 'exercise') + '</div></div><button class="btn xs" data-a="start" data-r="' + x.id + '">Start</button></div>').join('') + '</div></div>' +
      '<div class="row wrap"><button class="btn ghost" data-a="start" data-r="">Empty workout</button><button class="btn ghost" data-a="logPast">Log a past workout</button></div>' +
      '</div>';
  };

  function workoutView(w, mode) {
    const live = mode === 'live';
    const total = w.entries.reduce((a, e) => a + e.sets.filter((s) => s.type !== 'warmup').length, 0);
    const done = K.doneSets(w);
    const head = live
      ? '<div class="wobar"><div style="min-width:0;flex:1"><div style="font-weight:700;font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(w.name) + '</div><div class="faint num"><span id="elapsed">' + elapsed(w) + '</span> · <span id="wovol">' + big(K.workoutVolume(w)) + '</span> kg · ' + done + '/' + total + ' sets</div></div><button class="btn blue" data-a="finish">Finish</button><div class="prog"><i style="width:' + (total ? done / total * 100 : 0) + '%"></i></div></div>'
      : backTop(esc(w.name), fmtDate(w.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), '#progress', '<button class="btn danger sm" data-a="delWorkout" data-w="' + w.id + '">Delete</button>');
    const meta = live ? '' : '<div class="card"><div class="fields"><label class="field"><span>Name</span><input data-f="w.name" value="' + esc(w.name) + '"></label><label class="field"><span>Date</span><input type="date" data-f="w.date" value="' + esc(w.date) + '" max="' + today() + '"></label></div><label class="field" style="margin-top:10px"><span>Notes</span><textarea rows="2" data-f="w.notes">' + esc(w.notes || '') + '</textarea></label><div class="faint" style="margin-top:8px">Changes save as you type. Records are worked out again from the corrected history.</div></div>';
    return head + '<div class="grid">' + meta + w.entries.map((en) => entryCard(w, en, live)).join('') +
      (w.entries.length ? '' : '<div class="card empty">No exercises yet — add one below.</div>') +
      '<div class="row wrap"><button class="btn" data-a="pickEx" data-mode="workout">' + ic('plus', 'width="15" height="15"') + 'Add exercise</button><span class="sp"></span>' +
      (live ? '<button class="btn danger sm" data-a="discard">Discard workout</button>' : '') + '</div>' +
      (live ? '<label class="field"><span>Workout notes</span><textarea rows="2" data-f="w.notes" placeholder="How did it feel? Skip count, energy…">' + esc(w.notes || '') + '</textarea></label>' : '') +
      '</div>';
  }
  function elapsed(w) { const ms = Date.now() - new Date(w.start).getTime(); const m = Math.floor(ms / 60000); return m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + ' min'; }

  function entryCard(w, en, live) {
    const e = ex(en.exId);
    const timed = e.type === 'time' || e.type === 'cardio';
    const eff = S.settings.effort !== 'off';
    const hist = K.exHistory(S, en.exId, w.id);
    const prevSets = (hist[0] || {}).sets || [];
    const allDone = en.sets.length && en.sets.every((s) => s.done);
    const isBar = e.type === 'weight' && /barbell|ez bar/.test(e.equipment || '');
    let rows = '<div class="h">Set</div><div class="h">' + (timed ? 'Time (sec)' : e.type === 'bodyweight' ? '+kg' : 'kg') + '</div><div class="h">' + (timed ? 'kg' : 'Reps') + '</div>' + (eff ? '<div class="h">' + S.settings.effort.toUpperCase() + '</div>' : '<div></div>') + '<div class="h">Done</div>';
    let n = 0;
    en.sets.forEach((s, j) => {
      const label = s.type === 'warmup' ? 'W' : s.type === 'drop' ? 'D' : ++n;
      const p = s.type === 'warmup' ? null : prevSets[n - 1];
      const a1 = timed ? ['sec', s.sec, 'numeric'] : ['kg', s.kg, 'decimal'];
      const a2 = timed ? ['kg', s.kg, 'decimal'] : ['reps', s.reps, 'numeric'];
      const cls = s.done ? ' setrow-done' : '';
      rows += '<button class="sn ' + (s.type || '') + '" data-a="setMenu" data-e="' + en.id + '" data-j="' + j + '" aria-label="Set options">' + label + '</button>' +
        '<span class="' + cls + '"><input inputmode="' + a1[2] + '" data-f="s.' + a1[0] + '" data-e="' + en.id + '" data-j="' + j + '" value="' + esc(a1[1]) + '" placeholder="' + (a1[0] === 'kg' && e.type !== 'weight' ? '0' : '–') + '"></span>' +
        '<span class="' + cls + '"><input inputmode="' + a2[2] + '" data-f="s.' + a2[0] + '" data-e="' + en.id + '" data-j="' + j + '" value="' + esc(a2[1]) + '" placeholder="' + (a2[0] === 'kg' ? '0' : '–') + '"></span>' +
        (eff ? '<select data-f="s.rpe" data-e="' + en.id + '" data-j="' + j + '"><option value=""></option>' + effortOpts().map((o) => '<option value="' + o[0] + '" ' + (s.rpe === o[0] ? 'selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' : '<span></span>') +
        '<button class="chk ' + (s.done ? 'on' : '') + '" data-a="tick" data-e="' + en.id + '" data-j="' + j + '" aria-label="Mark set done" aria-pressed="' + !!s.done + '">' + ic('check') + '</button>' +
        (p ? '<div class="prev">last: ' + esc(setText(e, p)) + '</div>' : '');
    });
    return '<div class="ex ' + (allDone ? 'alldone' : '') + '" id="en-' + en.id + '"><div class="exhead"><div style="flex:1;min-width:0"><div class="t">' + esc(e.name) + '</div><div class="faint">' + esc(e.primary.join(', ')) + (en.rest ? ' · rest ' + K.fmtSec(en.rest) : '') + '</div></div>' +
      (isBar ? '<button class="ico" data-a="plates" data-e="' + en.id + '" aria-label="Plate maths">' + ic('plate') + '</button>' : '') +
      '<button class="ico" data-a="nav" data-h="#progress/ex/' + encodeURIComponent(en.exId) + '" aria-label="Exercise history">' + ic('progress') + '</button>' +
      '<button class="ico" data-a="entryMenu" data-e="' + en.id + '" aria-label="Exercise options">' + ic('dots') + '</button></div>' +
      (live && en.why ? '<div class="why">' + esc(en.why) + '</div>' : '') + (en.note ? '<div class="faint" style="margin-bottom:8px">' + esc(en.note) + '</div>' : '') +
      '<div class="sets ' + (eff ? 'eff' : '') + '">' + rows + '</div>' +
      '<div class="row" style="margin-top:10px"><button class="btn xs ghost" data-a="addSet" data-e="' + en.id + '">+ Set</button>' + (en.backup ? '<button class="btn xs ghost" data-a="swapBackup" data-e="' + en.id + '">' + ic('swap', 'width="13" height="13"') + 'Use ' + esc(ex(en.backup).name) + '</button>' : '') + '</div></div>';
  }
  function effortOpts() { return S.settings.effort === 'rir' ? [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4+']] : [[6, '6'], [7, '7'], [7.5, '7.5'], [8, '8'], [8.5, '8.5'], [9, '9'], [9.5, '9.5'], [10, '10']]; }

  // ---------------------------------------------------------------- progress
  VIEWS.progress = function () {
    if (UI.arg === 'ex' && UI.arg2) return exerciseDetail(UI.arg2);
    const sub = UI.sub.progress;
    const body = sub === 'exercises' ? progressExercises() : sub === 'history' ? progressHistory() : progressOverview();
    return top('Progress', '', '') + '<div style="margin-bottom:14px">' + pills('progress', [['overview', 'Overview'], ['exercises', 'Exercises'], ['history', 'History']], sub) + '</div>' + body;
  };
  function progressOverview() {
    const d = today();
    const all = S.workouts.reduce((a, w) => a + K.workoutVolume(w), 0);
    const month = S.workouts.filter((w) => w.date.slice(0, 7) === d.slice(0, 7));
    const mins = S.workouts.filter((w) => w.end).reduce((a, w) => a + (new Date(w.end) - new Date(w.start)) / 60000, 0);
    const from = K.addDays(d, -6);
    const m = UI.sub.map;
    let vals, legend;
    if (m === 'untrained') {
      const lt = K.lastTrained(S); vals = {};
      K.MUSCLES.forEach((k) => { const g = lt[k] ? K.daysBetween(lt[k], d) : 99; vals[k] = g >= 8 ? 3 : g >= 5 ? 1.5 : 0; });
      legend = '<span><i style="background:#d5d9e1"></i>trained in last 4 days</span><span><i style="background:#f6b26b"></i>5–7 days ago</span><span><i style="background:#e8743b"></i>8+ days / never</span>';
    } else { vals = K.muscleSets(S, from, d); legend = '<span><i style="background:#d5d9e1"></i>0 sets</span><span><i style="background:#c9d8ff"></i>1–2</span><span><i style="background:#9db8ff"></i>3–4</span><span><i style="background:#6f97ff"></i>5–7</span><span><i style="background:#2f6bff"></i>8–9</span><span><i style="background:#1b4fd6"></i>10+ sets</span>';
      const top = Object.entries(vals).filter(([k, v]) => v > 0 && k !== 'cardio').sort((a, b) => b[1] - a[1]);
      legend += '<div style="flex-basis:100%;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:8px">' + (top.length ? top.map(([k, v]) => '<span class="tag">' + esc(k) + ' · ' + (Math.round(v * 10) / 10) + '</span>').join('') : '<span class="faint">No sets in the last 7 days</span>') + '</div>'; }
    const weeks = Array.from({ length: 8 }, (_, i) => K.addDays(K.weekKey(d), (i - 7) * 7));
    const wv = weeks.map((wk) => S.workouts.filter((w) => w.date >= wk && w.date <= K.addDays(wk, 6)).reduce((a, w) => a + K.workoutVolume(w), 0));
    const wmx = Math.max.apply(null, wv.concat([1]));
    const lb = latestBody();
    return '<div class="grid"><div class="grid g4">' +
      kpiCard('Workouts', S.workouts.length, '', 'all time') + kpiCard('This month', month.length, '', 'workouts') + kpiCard('Lifted in total', big(all), 'kg', lb ? '≈ ' + big(all / lb.kg) + '× your body weight' : 'all time') + kpiCard('Time training', Math.round(mins / 60), 'h', Math.round(mins % 60) + ' min extra') +
      '</div><div class="grid g2"><div class="card"><h3>Muscle map<span class="sp"></span>' + pills('map', [['volume', 'Last 7 days'], ['untrained', 'Untrained']], m) + '</h3><div class="bodymap">' + bodySvg('front', vals, false, m) + bodySvg('back', vals, false, m) + '</div><div class="legend">' + legend + '</div></div>' +
      '<div class="card"><h3>Weekly volume<span class="sp"></span><span class="faint">last 8 weeks</span></h3><div class="bars" style="height:170px">' + weeks.map((wk, i) => '<div class="bar"><div class="b ' + (wv[i] ? (i === 7 ? 'today' : 'fill') : '') + '" style="height:' + Math.max(5, wv[i] / wmx * 100) + '%" title="' + big(wv[i]) + ' kg"></div><span>' + fmtDate(wk, { day: 'numeric', month: 'numeric' }) + '</span></div>').join('') + '</div></div></div>' +
      '<div class="card"><h3>Training days · last 12 months</h3>' + heatmap() + '</div></div>';
  }
  function kpiCard(t, v, unit, sub) { return '<div class="card"><div class="faint">' + t + '</div><div class="kpi num">' + v + (unit ? '<small>' + unit + '</small>' : '') + '</div><div class="faint">' + esc(sub) + '</div></div>'; }
  function heatmap() {
    const d = today(); const start = K.addDays(K.weekKey(d), -51 * 7);
    const count = {}; S.workouts.forEach((w) => { count[w.date] = (count[w.date] || 0) + 1 + K.doneSets(w) / 30; });
    let cells = ''; let days = 0;
    for (let x = start; x <= d; x = K.addDays(x, 1)) { const c = count[x] || 0; cells += '<i class="' + (c ? (c > 1.6 ? 'l3' : c > 1.25 ? 'l2' : 'l1') : '') + '" title="' + x + '"></i>'; if (c) days++; }
    return '<div class="heat">' + cells + '</div><div class="faint" style="margin-top:6px">' + days + ' training days in the last year</div>';
  }
  function progressExercises() {
    const used = {};
    S.workouts.forEach((w) => w.entries.forEach((e) => { if (e.sets.some((s) => s.done)) { used[e.exId] = used[e.exId] || { n: 0, last: '' }; used[e.exId].n++; if (w.date > used[e.exId].last) used[e.exId].last = w.date; } }));
    const ids = Object.keys(used).sort((a, b) => used[b].last.localeCompare(used[a].last));
    if (!ids.length) return '<div class="card empty">Finish a workout and your exercises show up here with their charts.</div>';
    return '<div class="card"><div class="list">' + ids.map((id) => { const e = ex(id); const b = K.bests(S, id); return '<button class="li" data-a="nav" data-h="#progress/ex/' + encodeURIComponent(id) + '"><div class="grow"><div class="t">' + esc(e.name) + '</div><div class="s">' + used[id].n + ' sessions · last ' + fmtDate(used[id].last) + '</div></div><div style="text-align:right"><div style="font-weight:700" class="num">' + (e.type === 'weight' ? fmtKg(b.e1rm) + ' kg' : e.type === 'bodyweight' ? b.reps + ' reps' : K.fmtSec(b.sec)) + '</div><div class="s">' + (e.type === 'weight' ? 'best e1RM' : 'best') + '</div></div></button>'; }).join('') + '</div></div>';
  }
  function progressHistory() {
    const ws = S.workouts.slice().sort((a, b) => (b.date + (b.start || '')).localeCompare(a.date + (a.start || '')));
    const head = '<div class="row wrap" style="margin-bottom:12px"><button class="btn sm" data-a="logPast">' + ic('plus', 'width="14" height="14"') + 'Log a past workout</button></div>';
    if (!ws.length) return head + '<div class="card empty">No workouts yet.</div>';
    const prs = prEvents(); const prBy = {}; prs.forEach((p) => { prBy[p.wid] = (prBy[p.wid] || 0) + 1; });
    let html = head, month = '';
    ws.forEach((w) => {
      const mo = fmtDate(w.date, { month: 'long', year: 'numeric' });
      if (mo !== month) { if (month) html += '</div></div>'; html += '<div class="card" style="margin-bottom:12px"><h3>' + mo + '</h3><div class="list">'; month = mo; }
      const dur = w.end ? Math.round((new Date(w.end) - new Date(w.start)) / 60000) : null;
      html += '<button class="li" data-a="nav" data-h="#history/' + w.id + '"><div class="ico" style="background:var(--accentSoft);color:var(--accent);font-weight:700;font-size:13px">' + K.parseYmd(w.date).getDate() + '</div><div class="grow"><div class="t">' + esc(w.name) + '</div><div class="s">' + DAYS[K.weekday(w.date)] + ' · ' + K.doneSets(w) + ' sets · ' + big(K.workoutVolume(w)) + ' kg' + (dur ? ' · ' + dur + ' min' : '') + '</div></div>' + (prBy[w.id] ? '<span class="tag blue">' + prBy[w.id] + ' PR</span>' : '') + '</button>';
    });
    return html + '</div></div>';
  }
  function exerciseDetail(id) {
    const e = ex(id); const hist = K.exHistory(S, id).slice().reverse(); const b = K.bests(S, id); const lb = latestBody();
    const metric = e.type === 'weight' ? (h) => Math.max.apply(null, h.sets.map((s) => K.e1rm(s.kg, s.reps))) : e.type === 'bodyweight' ? (h) => Math.max.apply(null, h.sets.map((s) => s.reps || 0)) : (h) => Math.max.apply(null, h.sets.map((s) => s.sec || 0));
    const pts = hist.map((h) => ({ x: h.date, y: metric(h) }));
    const label = e.type === 'weight' ? 'Estimated 1-rep max (kg)' : e.type === 'bodyweight' ? 'Best reps in a set' : 'Longest set (sec)';
    return backTop(esc(e.name), esc(e.primary.concat(e.secondary).join(', ')), '#progress') +
      '<div class="grid"><div class="grid g4">' +
      (e.type === 'weight' ? kpiCard('Best e1RM', fmtKg(b.e1rm), 'kg', lb && b.e1rm ? Math.round(b.e1rm / lb.kg * 100) + '% of body weight' : 'Epley formula') + kpiCard('Heaviest', fmtKg(b.kg), 'kg', 'single set') + kpiCard('Best session volume', big(b.vol), 'kg', 'sets × reps × kg') : kpiCard('Best', e.type === 'bodyweight' ? b.reps : K.fmtSec(b.sec), e.type === 'bodyweight' ? 'reps' : '', 'one set')) +
      kpiCard('Sessions', hist.length, '', hist.length ? 'since ' + fmtDate(hist[0].date) : '') + '</div>' +
      '<div class="card"><h3>' + label + '</h3>' + (pts.length >= 2 ? lineChart(pts, { h: 200 }) : '<div class="empty">The chart appears after two sessions.</div>') + '</div>' +
      '<div class="card"><h3>History</h3>' + (hist.length ? '<div class="list">' + hist.slice().reverse().map((h) => '<button class="li" data-a="nav" data-h="#history/' + h.workoutId + '"><div class="grow"><div class="t">' + fmtDate(h.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + '</div><div class="s">' + h.sets.map((s) => esc(setText(e, s))).join(' · ') + '</div></div>' + (e.type === 'weight' ? '<span class="faint num">' + fmtKg(metric(h)) + '</span>' : '') + '</button>').join('') + '</div>' : '<div class="empty">Not trained yet.</div>') + '</div></div>';
  }

  VIEWS.history = function () {
    const w = S.workouts.find((x) => x.id === UI.arg);
    if (!w) return backTop('Workout not found', '', '#progress');
    return workoutView(w, 'edit');
  };

  // ---------------------------------------------------------------- body
  VIEWS.body = function () {
    const sub = UI.sub.body;
    const body = sub === 'measure' ? bodyMeasure() : sub === 'photos' ? bodyPhotos() : bodyWeight();
    return top('Body', '', '') + '<div style="margin-bottom:14px">' + pills('body', [['weight', 'Weight'], ['measure', 'Measurements'], ['photos', 'Photos']], sub) + '</div>' + body;
  };
  function bodyWeight() {
    const list = S.body.filter((b) => b.kg).sort((a, b) => a.date.localeCompare(b.date));
    const d = today(); const lb = list[list.length - 1]; const first = list[0]; const rate = K.weeklyRate(S.body, d, 28);
    const g = S.settings.goalKg;
    let eta = '';
    if (lb && g && rate && Math.sign(g - lb.kg) === Math.sign(rate)) { const wks = Math.abs((g - lb.kg) / rate); eta = 'At this rate: about ' + (wks < 1 ? 'a week' : Math.round(wks) + ' weeks') + ' (' + fmtDate(K.addDays(d, Math.round(wks * 7)), { day: 'numeric', month: 'short', year: 'numeric' }) + ')'; }
    return '<div class="grid"><div class="grid g4">' +
      kpiCard('Latest', lb ? fmtKg(lb.kg) : '–', 'kg', lb ? fmtDate(lb.date) : 'no weigh-ins') +
      kpiCard('Change', lb && first ? (lb.kg - first.kg > 0 ? '+' : '') + fmtKg(Math.round((lb.kg - first.kg) * 10) / 10) : '–', 'kg', first ? 'since ' + fmtDate(first.date) : '') +
      kpiCard('Weekly rate', rate == null ? '–' : (rate > 0 ? '+' : '') + rate, 'kg/wk', 'trend over 4 weeks') +
      kpiCard('Goal', g ? fmtKg(g) : '–', g ? 'kg' : '', g ? (S.settings.goalMode === 'lose' ? 'losing' : S.settings.goalMode === 'gain' ? 'gaining' : 'holding') + (lb ? ' · ' + fmtKg(Math.abs(Math.round((g - lb.kg) * 10) / 10)) + ' kg to go' : '') : 'set it in Settings') + '</div>' +
      '<div class="card"><h3>Weight trend<span class="sp"></span><button class="btn sm" data-a="weighIn">+ Weigh in</button></h3>' + (list.length >= 2 ? weightChart(3650, 230) : '<div class="empty">Add two weigh-ins to see the chart.</div>') + (eta ? '<div class="faint" style="margin-top:8px">' + eta + '</div>' : '') + '</div>' +
      '<div class="card"><h3>Weigh-ins</h3>' + (list.length ? '<div class="list">' + list.slice().reverse().slice(0, 60).map((b) => '<div class="li"><div class="grow"><div class="t num">' + fmtKg(b.kg) + ' kg</div><div class="s">' + fmtDate(b.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + (b.notes ? ' · ' + esc(b.notes) : '') + '</div></div><button class="ico" data-a="delBody" data-id="' + b.id + '" aria-label="Delete">' + ic('trash') + '</button></div>').join('') + '</div>' : '<div class="empty">No weigh-ins yet.</div>') + '</div></div>';
  }
  function bodyMeasure() {
    const list = S.body.slice().sort((a, b) => b.date.localeCompare(a.date));
    const F = [['waist', 'Waist cm'], ['chest', 'Chest cm'], ['arm', 'Arm cm'], ['hip', 'Hip cm'], ['thigh', 'Thigh cm'], ['bf', 'Body fat %']];
    const first = {}, last = {};
    list.slice().reverse().forEach((b) => F.forEach(([k]) => { if (b[k] != null) { if (first[k] == null) first[k] = b[k]; last[k] = b[k]; } }));
    return '<div class="grid"><div class="card"><h3>Add measurements</h3><div class="fields f4"><label class="field"><span>Date</span><input type="date" id="m-date" value="' + today() + '" max="' + today() + '"></label><label class="field"><span>Weight kg</span><input id="m-kg" inputmode="decimal"></label>' + F.map(([k, t]) => '<label class="field"><span>' + t + '</span><input id="m-' + k + '" inputmode="decimal"></label>').join('') + '</div><label class="field" style="margin-top:10px"><span>Notes</span><input id="m-notes" placeholder="Same time, same conditions each week"></label><button class="btn" style="margin-top:12px" data-a="addMeasure">Save</button></div>' +
      '<div class="grid g3">' + F.map(([k, t]) => last[k] != null ? '<div class="card"><div class="faint">' + t + '</div><div class="kpi num">' + fmtKg(last[k]) + '</div><div class="faint">' + (first[k] !== last[k] ? (last[k] - first[k] > 0 ? '+' : '') + fmtKg(Math.round((last[k] - first[k]) * 10) / 10) + ' since first' : 'first entry') + '</div></div>' : '').join('') + '</div>' +
      '<div class="card"><h3>History</h3>' + (list.length ? '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13.5px" class="num"><thead><tr style="color:var(--ink3);text-align:left"><th style="padding:6px">Date</th><th>kg</th>' + F.map(([, t]) => '<th>' + t.replace(' cm', '') + '</th>').join('') + '<th></th></tr></thead><tbody>' + list.map((b) => '<tr style="border-top:1px solid var(--line)"><td style="padding:8px 6px;white-space:nowrap">' + fmtDate(b.date, { day: 'numeric', month: 'short', year: '2-digit' }) + '</td><td>' + fmtKg(b.kg) + '</td>' + F.map(([k]) => '<td>' + fmtKg(b[k]) + '</td>').join('') + '<td><button class="ico" data-a="delBody" data-id="' + b.id + '" aria-label="Delete">' + ic('trash') + '</button></td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">No measurements yet.</div>') + '</div></div>';
  }
  function bodyPhotos() {
    const angles = ['front', 'side', 'back'];
    const list = S.photos.slice().sort((a, b) => b.date.localeCompare(a.date)).filter((p) => UI.angle === 'all' || p.angle === UI.angle);
    const sel = UI.photoSel;
    let compare = '';
    if (sel.length === 2) {
      const [a, b] = sel.map((id) => S.photos.find((p) => p.id === id)).sort((x, y) => x.date.localeCompare(y.date));
      compare = '<div class="card"><h3>Before / after<span class="sp"></span><button class="btn xs ghost" data-a="clearSel">Close</button></h3><div class="compare" id="cmp"><img data-photo="' + a.id + '" alt="Before"><img class="after" data-photo="' + b.id + '" alt="After"><div class="knob"></div><span class="lbl" style="left:8px">' + fmtDate(a.date, { day: 'numeric', month: 'short', year: '2-digit' }) + '</span><span class="lbl" style="right:8px">' + fmtDate(b.date, { day: 'numeric', month: 'short', year: '2-digit' }) + '</span></div><div class="faint" style="text-align:center;margin-top:8px">Drag across the photo to compare' + (a.kg && b.kg ? ' · ' + fmtKg(a.kg) + ' → ' + fmtKg(b.kg) + ' kg' : '') + '</div></div>';
    }
    return '<div class="grid"><div class="card"><h3>Progress photos<span class="sp"></span><label class="btn sm" style="cursor:pointer">' + ic('camera', 'width="15" height="15"') + 'Add photo<input type="file" accept="image/*" id="photoFile" hidden></label></h3>' +
      '<div class="fields f3" style="margin-bottom:12px"><label class="field"><span>Angle for new photo</span><select id="ph-angle">' + angles.map((a) => '<option>' + a + '</option>').join('') + '</select></label><label class="field"><span>Date taken</span><input type="date" id="ph-date" value="' + today() + '" max="' + today() + '"></label><label class="field"><span>Show</span><select data-f="ui.angle"><option value="all">All angles</option>' + angles.map((a) => '<option ' + (UI.angle === a ? 'selected' : '') + '>' + a + '</option>').join('') + '</select></label></div>' +
      '<div class="faint" style="margin-bottom:10px">Photos stay on this phone. Location data is removed when you add them. Tap two photos to compare.</div>' +
      (list.length ? '<div class="photos">' + list.map((p) => '<button class="ph ' + (sel.includes(p.id) ? 'sel' : '') + '" data-a="selPhoto" data-id="' + p.id + '"><img data-photo="' + p.id + '" data-thumb="1" alt="' + esc(p.angle) + ' ' + p.date + '"><span>' + fmtDate(p.date, { day: 'numeric', month: 'short', year: '2-digit' }) + ' · ' + esc(p.angle) + '</span></button>').join('') + '</div>' : '<div class="empty">No photos yet.</div>') +
      (sel.length === 1 ? '<div class="row" style="margin-top:10px"><span class="faint">1 selected — pick one more to compare</span><span class="sp"></span><button class="btn xs danger" data-a="delPhoto" data-id="' + sel[0] + '">Delete this photo</button></div>' : '') +
      '</div>' + compare + '</div>';
  }

  // ---------------------------------------------------------------- settings
  VIEWS.settings = function () {
    const st = S.settings;
    const f = (k, t, v, extra) => '<label class="field"><span>' + t + '</span><input data-f="set.' + k + '" value="' + esc(v == null ? '' : v) + '" ' + (extra || 'inputmode="decimal"') + '></label>';
    const sel = (k, t, opts) => '<label class="field"><span>' + t + '</span><select data-f="set.' + k + '">' + opts.map(([v, l]) => '<option value="' + v + '" ' + (String(st[k]) === String(v) ? 'selected' : '') + '>' + l + '</option>').join('') + '</select></label>';
    const tg = (k, t) => '<label class="row" style="gap:8px"><input type="checkbox" style="width:auto" data-f="set.' + k + '" ' + (st[k] ? 'checked' : '') + '>' + t + '</label>';
    const usage = S.workouts.length + ' workouts · ' + S.body.length + ' body entries · ' + S.photos.length + ' photos';
    return top('Settings', usage) + '<div class="grid">' +
      '<div class="card"><h3>Training</h3><div class="fields">' + f('rest', 'Default rest (sec)', st.rest, 'inputmode="numeric"') + sel('effort', 'Effort column', [['off', 'Off'], ['rpe', 'RPE (6–10)'], ['rir', 'RIR (reps in reserve)']]) + sel('weekStart', 'Week starts on', [[1, 'Monday'], [0, 'Sunday']]) + f('barKg', 'Barbell weight (kg)', st.barKg) + '</div>' +
      '<label class="field" style="margin-top:10px"><span>Plates you have (kg, per side, comma separated)</span><input data-f="set.plates" value="' + esc(st.plates.join(', ')) + '"></label>' +
      '<div class="row wrap" style="margin-top:12px;gap:18px">' + tg('sound', 'Beep when rest ends') + tg('vibrate', 'Vibrate') + tg('flash', 'Flash the screen') + '</div></div>' +
      '<div class="card"><h3>Body goal</h3><div class="fields">' + f('goalKg', 'Goal weight (kg)', st.goalKg) + sel('goalMode', 'Direction', [['lose', 'Lose'], ['gain', 'Gain'], ['hold', 'Hold']]) + '</div><div class="faint" style="margin-top:8px">The app doesn\'t set calorie or protein targets — take those from your trainer.</div></div>' +
      securityCard() +
      '<div class="card"><h3>Your data</h3><div class="faint" style="margin-bottom:12px">Everything is stored only on this device. Export a backup regularly' + (S.lastBackup ? ' (last: ' + fmtDate(S.lastBackup.slice(0, 10), { day: 'numeric', month: 'short', year: 'numeric' }) + ')' : '') + '.</div>' +
      '<div class="row wrap"><button class="btn" data-a="exportJson">Export backup (.json)</button><button class="btn ghost" data-a="exportJson" data-photos="1">Backup with photos</button><button class="btn ghost" data-a="exportCsv">Export spreadsheet (.csv)</button>' +
      '<label class="btn ghost" style="cursor:pointer">Import…<input type="file" accept=".json,.csv,application/json,text/csv" id="importFile" hidden></label></div>' +
      '<div class="faint" style="margin-top:10px">Import accepts a Kaizen Fit Gym backup (.json) or a workout export from Strong or Hevy (.csv).</div>' +
      '<hr><button class="btn danger sm" data-a="wipe">Erase everything on this device</button></div>' +
      '<div class="card"><h3>Install on your phone</h3><div class="muted" style="font-size:14px"><b>Android (Chrome):</b> menu ⋮ → <i>Add to Home screen</i> / <i>Install app</i>.<br><b>iPhone (Safari):</b> Share → <i>Add to Home Screen</i>.<br>After that it opens full-screen and works without internet.</div></div>' +
      '<div class="faint" style="text-align:center">Kaizen Fit Gym · inspired by the open-source openGym project · v1.0</div></div>';
  };

  // ------------------------------------------------------------------ charts
  function lineChart(pts, o) {
    o = o || {}; const W = 640, H = o.h || 200, P = { l: 38, r: 10, t: 10, b: 24 };
    const xs = pts.map((p) => K.parseYmd(p.x).getTime()); const ys = pts.map((p) => p.y).concat(o.goal != null ? [o.goal] : []);
    let x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs); if (x0 === x1) { x0 -= 86400000; x1 += 86400000; }
    let y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys); const pad = (y1 - y0) * 0.12 || 1; y0 -= pad; y1 += pad;
    const X = (t) => P.l + (t - x0) / (x1 - x0) * (W - P.l - P.r); const Y = (v) => P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b);
    const path = pts.map((p, i) => (i ? 'L' : 'M') + X(xs[i]).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' ');
    const area = path + ' L' + X(xs[xs.length - 1]).toFixed(1) + ' ' + (H - P.b) + ' L' + X(xs[0]).toFixed(1) + ' ' + (H - P.b) + ' Z';
    let grid = '';
    for (let i = 0; i <= 3; i++) { const v = y0 + (y1 - y0) * i / 3; grid += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#e6e8ec"/><text x="' + (P.l - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="11" fill="#9aa0ab">' + (Math.round(v * 10) / 10) + '</text>'; }
    const lbls = [0, Math.floor((pts.length - 1) / 2), pts.length - 1].filter((v, i, a) => a.indexOf(v) === i).map((i) => '<text x="' + X(xs[i]) + '" y="' + (H - 6) + '" text-anchor="' + (i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle') + '" font-size="11" fill="#9aa0ab">' + fmtDate(pts[i].x) + '</text>').join('');
    const goal = o.goal != null ? '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + Y(o.goal) + '" y2="' + Y(o.goal) + '" stroke="#16a34a" stroke-dasharray="5 5" stroke-width="1.5"/><text x="' + (W - P.r) + '" y="' + (Y(o.goal) - 5) + '" text-anchor="end" font-size="11" fill="#16a34a">goal ' + o.goal + '</text>' : '';
    const dots = pts.length <= 40 ? pts.map((p, i) => '<circle cx="' + X(xs[i]) + '" cy="' + Y(p.y) + '" r="3" fill="#fff" stroke="#2f6bff" stroke-width="2"><title>' + p.x + ': ' + p.y + '</title></circle>').join('') : '';
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img"><defs><linearGradient id="ga" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2f6bff" stop-opacity=".18"/><stop offset="1" stop-color="#2f6bff" stop-opacity="0"/></linearGradient></defs>' + grid + goal + '<path d="' + area + '" fill="url(#ga)"/><path d="' + path + '" fill="none" stroke="#2f6bff" stroke-width="2.4" stroke-linejoin="round"/>' + dots + lbls + '</svg>';
  }
  function weightChart(days, h) {
    const d = today(); const pts = S.body.filter((b) => b.kg && K.daysBetween(b.date, d) <= days).sort((a, b) => a.date.localeCompare(b.date)).map((b) => ({ x: b.date, y: b.kg }));
    if (pts.length < 2) return pts.length ? '' : '';
    return '<div style="margin-top:10px">' + lineChart(pts, { h, goal: S.settings.goalKg || null }) + '</div>';
  }

  // Anatomical front/back body map (shapes in body-map.js). vals: muscle -> sets (or "untrained" score).
  const SLUG = { chest: ['chest'], obliques: ['obliques'], abs: ['abs'], biceps: ['biceps'], triceps: ['triceps'], deltoids: ['shoulders'], forearm: ['forearms'], trapezius: ['traps'], 'upper-back': ['upper back', 'lats'], 'lower-back': ['lower back'], gluteal: ['glutes'], quadriceps: ['quads'], hamstring: ['hamstrings'], calves: ['calves'], tibialis: ['calves'], adductors: ['adductors'] };
  const RAMP = ['#c9d8ff', '#9db8ff', '#6f97ff', '#2f6bff', '#1b4fd6'];
  function bodySvg(side, vals, mini, mode) {
    const B = window.KF_BODY && window.KF_BODY[side]; if (!B) return '';
    const skin = mini ? 'rgba(255,255,255,.10)' : '#e9ebef';
    const idle = mini ? 'rgba(255,255,255,.20)' : '#d5d9e1';
    const line = mini ? '#111317' : '#ffffff';
    const col = (v) => {
      if (mode === 'untrained') return v >= 3 ? '#e8743b' : v > 0 ? '#f6b26b' : idle;
      if (!v) return idle;
      return RAMP[Math.min(RAMP.length - 1, Math.floor(v / 2.5))];
    };
    let svg = '<svg viewBox="' + B.viewBox + '" role="img" aria-label="' + side + ' muscle map" style="width:100%;height:auto;display:block">';
    if (B.outline[0] && !mini) svg += '<path d="' + B.outline[0] + '" fill="none" stroke="#c6cbd4" stroke-width="2"/>';
    B.parts.forEach((p) => {
      const ms = SLUG[p.slug];
      const v = ms ? Math.max.apply(null, ms.map((k) => vals[k] || 0)) : 0;
      const fill = ms ? col(v) : skin;
      const tip = ms ? ms.join(' / ') + (v && mode !== 'untrained' ? ': ' + Math.round(v * 10) / 10 + ' sets' : '') : '';
      svg += '<path d="' + p.d.join(' ') + '" fill="' + fill + '" stroke="' + line + '" stroke-width="' + (mini ? 3 : 2) + '" stroke-linejoin="round">' + (tip ? '<title>' + esc(tip) + '</title>' : '') + '</path>';
    });
    svg += '</svg>';
    return mini ? svg : '<div>' + svg + '<div class="faint" style="text-align:center;margin-top:4px;text-transform:capitalize">' + side + '</div></div>';
  }

  // ------------------------------------------------------------------ actions
  const A = {};
  A.nav = (d) => go(d.h);
  A.sub = (d) => { UI.sub[d.g] = d.k; render(); };

  // plan
  A.newRoutine = (d) => {
    const day = d.day != null && d.day !== '' ? Number(d.day) : null;
    if (day != null) S.routines.forEach((r) => { if (r.day === day) r.day = null; });
    const r = { id: K.uid('rt'), name: day != null ? DAYS_LONG[day] + ' workout' : 'New routine', day, items: [], note: '' };
    S.routines.push(r); save(); go('#plan/' + r.id);
  };
  A.dupRoutine = (d) => { const r = routine(d.r); const c = JSON.parse(JSON.stringify(r)); c.id = K.uid('rt'); c.name += ' (copy)'; c.day = null; c.items.forEach((it) => { it.id = K.uid('it'); }); S.routines.push(c); save(); go('#plan/' + c.id); };
  A.delRoutine = (d) => { if (!confirm('Delete this routine? Past workouts stay in your history.')) return; S.routines = S.routines.filter((r) => r.id !== d.r); save(); go('#plan'); };
  A.itemMove = (d) => { const r = routine(d.r); const i = +d.i, j = i + +d.d; if (j < 0 || j >= r.items.length) return; const t = r.items[i]; r.items[i] = r.items[j]; r.items[j] = t; save(); render(); };
  A.itemDel = (d) => { const r = routine(d.r); r.items.splice(+d.i, 1); save(); render(); };
  A.itemAddSet = (d) => { const it = routine(d.r).items[+d.i]; const last = it.sets[it.sets.length - 1] || K.SET(10, null); it.sets.push(Object.assign({}, last, { type: 'normal' })); save(); render(); };
  A.itemDelSet = (d) => { const it = routine(d.r).items[+d.i]; if (it.sets.length <= 1) return toast('An exercise needs at least one set'); it.sets.splice(+d.j, 1); save(); render(); };
  A.itemSetType = (d) => { const s = routine(d.r).items[+d.i].sets[+d.j]; s.type = s.type === 'warmup' ? 'drop' : s.type === 'drop' ? 'normal' : 'warmup'; save(); render(); };
  A.starters = () => openModal('starters');
  A.loadStarter = (d) => {
    if (!confirm('Replace your current weekly plan with "' + d.k + '"? Your workout history is kept.')) return;
    S.routines = K.STARTERS[d.k](); S.overrides = {}; save(); closeModal(); go('#plan'); toast('Loaded ' + d.k);
  };
  A.moveToday = () => openModal('move');
  A.doMove = (d) => {
    const t = today(); const r = K.routineFor(S, t); if (!r) return;
    if (d.to === 'swap') { S.overrides[t] = d.r; } else { S.overrides[t] = ''; S.overrides[d.to] = r.id; }
    save(); closeModal(); render(); toast(d.to === 'swap' ? 'Today: ' + routine(d.r).name : 'Moved to ' + DAYS_LONG[K.weekday(d.to)]);
  };
  A.clearOverride = (d) => { delete S.overrides[d.d]; save(); render(); };

  // exercise picker
  A.pickEx = (d) => openModal('picker', { mode: d.mode, r: d.r, q: '', m: '', swapE: d.swapE || null });
  A.choose = (d) => {
    const md = UI.modal.data;
    if (md.mode === 'routine') {
      const r = routine(md.r); const e = ex(d.id);
      const timed = e.type === 'time' || e.type === 'cardio';
      r.items.push(K.item(d.id, timed ? [K.SET(null, null, { sec: 45 }), K.SET(null, null, { sec: 45 }), K.SET(null, null, { sec: 45 })] : [K.SET(10, null), K.SET(10, null), K.SET(10, null)], { rest: timed ? 45 : S.settings.rest, repMin: timed ? null : 8, repMax: timed ? null : 12, inc: e.equipment === 'dumbbell' ? 2 : 2.5 }));
    } else {
      const w = curWorkout(); if (!w) return;
      const e = ex(d.id); const timed = e.type === 'time' || e.type === 'cardio';
      const it = K.item(d.id, timed ? [K.SET(null, null, { sec: 45 })] : [K.SET(10, null), K.SET(10, null), K.SET(10, null)], { rest: S.settings.rest });
      const en = K.entryFromItem(S, it, w.id); en.why = '';
      if (md.swapE) { const i = w.entries.findIndex((x) => x.id === md.swapE); const old = w.entries[i]; en.sets = old.sets.map((s) => Object.assign({}, s, { kg: null, done: false })); w.entries[i] = en; } else w.entries.push(en);
    }
    save(); closeModal(); render();
    if (md.mode !== 'routine') setTimeout(() => { const el = document.querySelector('.ex:last-of-type'); if (el && !md.swapE) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 30);
  };
  A.newCustomEx = () => openModal('custom', UI.modal ? UI.modal.data : {});
  A.saveCustom = () => {
    const name = ($('#cx-name').value || '').trim(); if (!name) return toast('Give it a name');
    const prim = Array.from(document.querySelectorAll('[data-cxm]:checked')).map((x) => x.value);
    const e = { id: 'c-' + K.slug(name) + '-' + Date.now().toString(36).slice(-3), name, type: $('#cx-type').value, equipment: ($('#cx-eq').value || '').trim(), primary: prim, secondary: [], custom: true };
    S.customExercises.push(e); save();
    const back = UI.modal.data; openModal('picker', Object.assign({}, back, { q: name }));
  };

  // workouts
  function curWorkout() { return UI.view === 'history' ? S.workouts.find((x) => x.id === UI.arg) : S.active; }
  function findEntry(id) { const w = curWorkout(); return w ? w.entries.find((e) => e.id === id) : null; }
  A.start = (d) => {
    if (S.active) { if (!confirm('A workout is already running. Discard it and start a new one?')) { go('#train'); return; } }
    const r = d.r ? routine(d.r) : null;
    S.active = K.startWorkout(S, r, today()); UI.prevBests = {}; save(); go('#train');
  };
  A.discard = () => { if (!confirm('Discard this workout? Nothing from it will be saved.')) return; S.active = null; stopRest(); save(); go('#home'); };
  A.finish = () => {
    const w = S.active; const notDone = w.entries.reduce((a, e) => a + e.sets.filter((s) => !s.done).length, 0);
    if (!K.doneSets(w) && !w.entries.some((e) => e.sets.some((s) => s.done))) return toast('Tick at least one set first — or discard the workout');
    if (notDone && !confirm(notDone + ' set' + (notDone > 1 ? 's are' : ' is') + ' not ticked and will be left out. Finish anyway?')) return;
    w.entries.forEach((e) => { e.sets = e.sets.filter((s) => s.done); delete e.why; });
    w.entries = w.entries.filter((e) => e.sets.length);
    w.end = new Date().toISOString();
    S.workouts.push(w); S.active = null; stopRest(); save();
    const prs = prEvents().filter((p) => p.wid === w.id);
    openModal('summary', { id: w.id, prs });
    go('#home');
  };
  A.tick = (d, el) => {
    const en = findEntry(d.e); const s = en.sets[+d.j]; const e = ex(en.exId);
    if (!s.done) {
      if (e.type === 'weight' && !s.reps) return toast('Enter reps first');
      if (e.type === 'bodyweight' && !s.reps) return toast('Enter reps first');
      if ((e.type === 'time' || e.type === 'cardio') && !s.sec) return toast('Enter the time first');
    }
    s.done = !s.done; save();
    if (s.done && UI.view === 'train') {
      const prev = prevBest(en, s);
      const p = K.setPRs(prev, e, s); if (p.length) toast('🏆 ' + p[0] + ' — ' + setText(e, s));
      const rest = s.type === 'warmup' ? Math.min(60, en.rest || S.settings.rest) : (en.rest == null ? S.settings.rest : en.rest);
      if (rest > 0 && !isLastSet(S.active, en, +d.j)) startRest(rest);
    }
    repaintEntry(en);
  };
  function isLastSet(w, en, j) { return w.entries[w.entries.length - 1] === en && j === en.sets.length - 1; }
  function prevBest(en, s) {
    const base = UI.prevBests[en.exId] || (UI.prevBests[en.exId] = K.bests(S, en.exId, S.active.id));
    const b = { kg: base.kg, e1rm: base.e1rm, reps: base.reps, sec: base.sec };
    if (!K.exHistory(S, en.exId, S.active.id).length) return { kg: 0, e1rm: 0, reps: 0, sec: 0 }; // first session: no "records"
    S.active.entries.forEach((x) => { if (x.exId !== en.exId) return; x.sets.forEach((o) => { if (o === s || !o.done || o.type === 'warmup') return; b.kg = Math.max(b.kg, o.kg || 0); b.e1rm = Math.max(b.e1rm, K.e1rm(o.kg, o.reps)); b.reps = Math.max(b.reps, o.reps || 0); b.sec = Math.max(b.sec, o.sec || 0); }); });
    return b;
  }
  function repaintEntry(en) {
    const w = curWorkout(); const el = document.getElementById('en-' + en.id);
    if (el) { const tmp = document.createElement('div'); tmp.innerHTML = entryCard(w, en, UI.view === 'train'); el.replaceWith(tmp.firstChild); }
    if (UI.view === 'train') { const bar = $('.wobar'); if (bar) { const tmp = document.createElement('div'); tmp.innerHTML = workoutView(w, 'live'); bar.replaceWith(tmp.querySelector('.wobar')); } }
  }
  A.addSet = (d) => { const en = findEntry(d.e); const last = en.sets[en.sets.length - 1] || {}; en.sets.push({ type: 'normal', kg: last.kg == null ? null : last.kg, reps: last.reps == null ? null : last.reps, sec: last.sec == null ? null : last.sec, rpe: null, done: false }); save(); repaintEntry(en); };
  A.setMenu = (d) => openModal('setMenu', { e: d.e, j: +d.j });
  A.setType = (d) => { const en = findEntry(UI.modal.data.e); en.sets[UI.modal.data.j].type = d.t; save(); closeModal(); repaintEntry(en); };
  A.copySet = () => { const en = findEntry(UI.modal.data.e); const s = en.sets[UI.modal.data.j]; en.sets.splice(UI.modal.data.j + 1, 0, Object.assign({}, s, { done: false })); save(); closeModal(); repaintEntry(en); };
  A.delSet = () => {
    const md = UI.modal.data; const en = findEntry(md.e); const removed = en.sets.splice(md.j, 1)[0]; save(); closeModal(); repaintEntry(en);
    toast('Set deleted', 'Undo', () => { en.sets.splice(md.j, 0, removed); save(); repaintEntry(en); });
  };
  A.entryMenu = (d) => openModal('entryMenu', { e: d.e });
  A.entryUp = (d) => { const w = curWorkout(); const i = w.entries.findIndex((x) => x.id === UI.modal.data.e); const j = i + +d.d; if (j < 0 || j >= w.entries.length) return closeModal(); const t = w.entries[i]; w.entries[i] = w.entries[j]; w.entries[j] = t; save(); closeModal(); render(); };
  A.entryRemove = () => { const w = curWorkout(); const i = w.entries.findIndex((x) => x.id === UI.modal.data.e); const removed = w.entries.splice(i, 1)[0]; save(); closeModal(); render(); toast('Exercise removed', 'Undo', () => { w.entries.splice(i, 0, removed); save(); render(); }); };
  A.entryReplace = () => { const id = UI.modal.data.e; closeModal(); A.pickEx({ mode: 'workout', swapE: id }); };
  A.entryNote = () => { const en = findEntry(UI.modal.data.e); const v = prompt('Note for this exercise', en.note || ''); if (v == null) return; en.note = v; save(); closeModal(); repaintEntry(en); };
  A.swapBackup = (d) => {
    const en = findEntry(d.e); const old = en.exId; en.exId = en.backup; en.backup = old;
    const last = K.exHistory(S, en.exId, curWorkout().id)[0];
    en.sets.forEach((s, i) => { if (s.done) return; const p = last && last.sets[i]; s.kg = p ? p.kg : null; if (p && p.reps) s.reps = p.reps; });
    en.why = 'Swapped from ' + ex(old).name; save(); repaintEntry(en);
  };
  A.plates = (d) => { const en = findEntry(d.e); const s = en.sets.find((x) => !x.done) || en.sets[en.sets.length - 1]; openModal('plates', { kg: s ? s.kg : S.settings.barKg }); };
  A.logPast = () => openModal('logPast');
  A.doLogPast = () => {
    const date = $('#lp-date').value; if (!date || date > today()) return toast('Pick a date up to today');
    const r = $('#lp-r').value ? routine($('#lp-r').value) : null;
    const w = K.startWorkout(S, r, date); w.start = date + 'T12:00:00'; w.end = null; w.notes = 'Logged afterwards';
    w.entries.forEach((e) => { delete e.why; });
    S.workouts.push(w); save(); closeModal(); go('#history/' + w.id); toast('Tick the sets you did — they save as you go');
  };
  A.delWorkout = (d) => { if (!confirm('Delete this workout from your history?')) return; S.workouts = S.workouts.filter((w) => w.id !== d.w); save(); go('#progress'); };

  // rest timer
  function startRest(sec) { UI.rest = { end: Date.now() + sec * 1000, total: sec }; paintRest(); }
  function stopRest() { UI.rest = null; paintRest(); }
  A.restAdd = (d) => { if (!UI.rest) return; UI.rest.end += +d.s * 1000; UI.rest.total = Math.max(1, UI.rest.total + +d.s); if (UI.rest.end <= Date.now()) stopRest(); else paintRest(); };
  A.restSkip = () => stopRest();
  function paintRest() {
    const slot = $('#restslot'); if (!slot) return;
    if (!UI.rest) { slot.innerHTML = ''; return; }
    const left = Math.max(0, Math.ceil((UI.rest.end - Date.now()) / 1000));
    if (!slot.firstChild) slot.innerHTML = '<div class="restbar" role="timer" aria-live="off"><span class="tm" id="rtm"></span><div class="prog"><i id="rpg"></i></div><button data-a="restAdd" data-s="-15">−15</button><button data-a="restAdd" data-s="15">+15</button><button data-a="restSkip">Skip</button></div>';
    $('#rtm').textContent = K.fmtSec(left).replace(/^(\d+)s$/, '0:$1').replace(/^0:(\d)$/, '0:0$1');
    $('#rpg').style.width = (100 - (left / UI.rest.total) * 100) + '%';
  }
  setInterval(() => {
    if (UI.rest) {
      if (Date.now() >= UI.rest.end) { stopRest(); restDone(); } else paintRest();
    }
    const el = $('#elapsed'); if (el && S.active) el.textContent = elapsed(S.active);
  }, 250);
  let audio;
  function restDone() {
    if (S.settings.vibrate && navigator.vibrate) navigator.vibrate([200, 100, 200]);
    if (S.settings.sound) { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); [0, 0.25, 0.5].forEach((t) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; o.connect(g); g.connect(audio.destination); g.gain.setValueAtTime(0.25, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + t + 0.18); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.2); }); } catch (e) { /* no audio */ } }
    if (S.settings.flash) { document.body.classList.remove('flash'); void document.body.offsetWidth; document.body.classList.add('flash'); }
    toast('Rest over — next set');
  }

  // keep the screen on while a workout runs
  let lock = null;
  async function wake() {
    try {
      if (S && S.active && UI.view === 'train' && 'wakeLock' in navigator && document.visibilityState === 'visible') { if (!lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } }
      else if (lock) { await lock.release(); lock = null; }
    } catch (e) { lock = null; }
  }
  document.addEventListener('visibilitychange', wake);

  // body
  A.weighIn = () => openModal('weigh');
  A.saveWeigh = () => {
    const kg = numOrNull($('#w-kg').value); const date = $('#w-date').value;
    if (!kg || kg < 20 || kg > 400) return toast('Enter your weight in kg');
    const ex0 = S.body.find((b) => b.date === date && b.kg != null && Object.keys(b).every((k) => ['id', 'date', 'kg', 'notes'].includes(k)));
    if (ex0) { ex0.kg = kg; ex0.notes = $('#w-notes').value; } else S.body.push({ id: K.uid('b'), date, kg, notes: $('#w-notes').value });
    save(); closeModal(); render(); toast('Saved ' + fmtKg(kg) + ' kg');
  };
  A.addMeasure = () => {
    const rec = { id: K.uid('b'), date: $('#m-date').value || today(), kg: numOrNull($('#m-kg').value), notes: $('#m-notes').value };
    ['waist', 'chest', 'arm', 'hip', 'thigh', 'bf'].forEach((k) => { rec[k] = numOrNull($('#m-' + k).value); });
    if (['kg', 'waist', 'chest', 'arm', 'hip', 'thigh', 'bf'].every((k) => rec[k] == null)) return toast('Enter at least one measurement');
    S.body.push(rec); save(); render(); toast('Measurements saved');
  };
  A.delBody = (d) => { if (!confirm('Delete this entry?')) return; S.body = S.body.filter((b) => b.id !== d.id); save(); render(); };
  A.selPhoto = (d) => { const s = UI.photoSel; const i = s.indexOf(d.id); if (i >= 0) s.splice(i, 1); else { s.push(d.id); if (s.length > 2) s.shift(); } render(); };
  A.clearSel = () => { UI.photoSel = []; render(); };
  A.delPhoto = async (d) => { if (!confirm('Delete this photo from this device?')) return; await idb('delete', d.id); S.photos = S.photos.filter((p) => p.id !== d.id); UI.photoSel = []; save(); render(); };

  // settings / data
  A.exportJson = async (d) => {
    const out = { app: 'kaizen-fit-gym', version: 1, exported: new Date().toISOString(), state: Object.assign({}, S, { active: S.active }) };
    if (d.photos) { out.photoData = {}; for (const p of S.photos) { const rec = await idb('get', p.id); if (rec && rec.full) out.photoData[p.id] = await blobToData(rec.full); } }
    download('kaizen-fit-gym-' + today() + (d.photos ? '-with-photos' : '') + '.json', JSON.stringify(out), 'application/json');
    S.lastBackup = new Date().toISOString(); save(); render();
  };
  A.exportCsv = () => download('kaizen-fit-gym-' + today() + '.csv', K.exportCsv(S), 'text/csv');
  A.wipe = async () => {
    if (!confirm('Erase all workouts, plans, body data and photos on this device? This cannot be undone.')) return;
    if (prompt('Type ERASE to confirm') !== 'ERASE') return;
    for (const p of S.photos) await idb('delete', p.id);
    S = K.defaultState(); save(); go('#home'); toast('Everything erased');
  };
  async function importFile(file) {
    const text = await file.text();
    try {
      if (/\.json$/i.test(file.name) || text.trim().startsWith('{')) {
        const obj = JSON.parse(text); const st = K.checkBackup(obj);
        if (!confirm('Replace everything on this device with this backup from ' + (obj.exported ? obj.exported.slice(0, 10) : 'an unknown date') + '? (' + st.workouts.length + ' workouts)')) return;
        if (obj.photoData) for (const id of Object.keys(obj.photoData)) { const full = await (await fetch(obj.photoData[id])).blob(); const thumb = await resizeBlob(full, 360, 0.8); await idb('put', { id, full, thumb }); }
        S = st; save(); go('#home'); toast('Backup restored');
      } else {
        const res = K.importCsv(S, text);
        const existing = new Set(S.workouts.map((w) => w.date + '|' + w.name));
        const fresh = res.workouts.filter((w) => !existing.has(w.date + '|' + w.name));
        if (!confirm('Import ' + fresh.length + ' workouts from ' + res.format + (res.workouts.length - fresh.length ? ' (' + (res.workouts.length - fresh.length) + ' already here, skipped)' : '') + '?')) return;
        const have = new Set(K.allExercises(S).map((e) => e.id));
        res.customExercises.forEach((c) => { if (!have.has(c.id)) S.customExercises.push(c); });
        S.workouts = S.workouts.concat(fresh); save(); render(); toast('Imported ' + fresh.length + ' workouts');
      }
    } catch (e) { toast(e.message || 'Could not read that file'); }
  }
  function download(name, data, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }

  // ------------------------------------------------------------------ photos (IndexedDB)
  let dbp;
  function db() { return dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open('kaizen-fit-gym', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); }
  // Photos are encrypted with the same PIN key. Older unencrypted photos (plain Blobs) are still readable.
  async function idb(op, arg, key) {
    key = key || CK;
    if (op === 'put') {
      const rec = { id: arg.id };
      for (const k of ['full', 'thumb']) if (arg[k]) { const { iv, ct } = await enc(await arg[k].arrayBuffer(), key); rec[k] = { iv, ct, type: arg[k].type || 'image/jpeg' }; }
      return rawIdb('put', rec);
    }
    if (op === 'get') {
      const r = await rawIdb('get', arg); if (!r) return r;
      const out = { id: r.id };
      for (const k of ['full', 'thumb']) { const v = r[k]; if (!v) continue; out[k] = v instanceof Blob ? v : new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: v.iv }, key, v.ct)], { type: v.type }); }
      return out;
    }
    return rawIdb(op, arg);
  }
  async function rawIdb(op, arg) { const d = await db(); return new Promise((res, rej) => { const tx = d.transaction('photos', op === 'get' || op === 'all' ? 'readonly' : 'readwrite'); const st = tx.objectStore('photos'); const rq = op === 'get' ? st.get(arg) : op === 'all' ? st.getAll() : op === 'put' ? st.put(arg) : st.delete(arg); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); }); }
  function resizeBlob(blob, max, q) {
    return new Promise((res, rej) => {
      const img = new Image(); const url = URL.createObjectURL(blob);
      img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob((b) => b ? res(b) : rej(new Error('Could not read image')), 'image/jpeg', q); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Could not read that image')); };
      img.src = url;
    });
  }
  function blobToData(b) { return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); }); }
  const urls = {};
  async function hydratePhotos() {
    for (const img of document.querySelectorAll('img[data-photo]:not([src])')) {
      const id = img.dataset.photo; const kind = img.dataset.thumb ? 'thumb' : 'full'; const k = id + kind;
      if (!urls[k]) { const rec = await idb('get', id).catch(() => null); if (!rec) continue; urls[k] = URL.createObjectURL(rec[kind] || rec.full); }
      img.src = urls[k];
    }
  }
  async function addPhoto(file) {
    const date = ($('#ph-date') || {}).value || today(); const angle = ($('#ph-angle') || {}).value || 'front';
    try {
      // Re-drawing on a canvas drops EXIF, including GPS location.
      const full = await resizeBlob(file, 1440, 0.86); const thumb = await resizeBlob(file, 360, 0.8);
      const id = K.uid('ph'); const lb = latestBody();
      await idb('put', { id, full, thumb });
      S.photos.push({ id, date: date > today() ? today() : date, angle, kg: lb ? lb.kg : null });
      save(); render(); toast('Photo added');
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
    } catch (e) { toast(e.message); }
  }

  // ------------------------------------------------------------------ modals
  function openModal(kind, data, repaint) {
    UI.modal = { kind, data: data || {} };
    const m = MODALS[kind](UI.modal.data);
    $('#modal').innerHTML = '<div class="scrim" data-a="scrim"><div class="sheet" role="dialog" aria-modal="true">' + m + '</div></div>';
    if (!repaint) { const f = $('#modal input:not([type=checkbox]):not([type=date])'); if (f && kind !== 'summary') setTimeout(() => f.focus(), 30); }
  }
  function closeModal() { UI.modal = null; $('#modal').innerHTML = ''; }
  A.close = closeModal;
  A.scrim = (d, el, ev) => { if (ev.target === el) closeModal(); };
  const head = (t) => '<h2>' + t + '<span class="sp"></span><button class="ico" data-a="close" aria-label="Close">' + ic('x') + '</button></h2>';
  const MODALS = {};
  MODALS.picker = (md) => {
    const q = (md.q || '').toLowerCase();
    const list = K.allExercises(S).filter((e) => (!q || e.name.toLowerCase().includes(q) || (e.equipment || '').includes(q)) && (!md.m || e.primary.includes(md.m) || e.secondary.includes(md.m)));
    return head(md.swapE ? 'Replace exercise' : 'Add exercise') +
      '<input id="pk-q" placeholder="Search ' + K.allExercises(S).length + ' exercises" value="' + esc(md.q || '') + '" data-f="pk.q" autocomplete="off">' +
      '<div class="row wrap" style="gap:6px;margin:10px 0">' + ['', ...K.MUSCLES].map((m) => '<button class="tag ' + (md.m === m ? 'blue' : '') + '" data-a="pkM" data-m="' + m + '">' + (m || 'all') + '</button>').join('') + '</div>' +
      '<div class="list" id="pk-list">' + pickerRows(list) + '</div>' +
      '<button class="btn ghost sm" style="margin-top:10px" data-a="newCustomEx">' + ic('plus', 'width="14" height="14"') + 'Create your own exercise</button>';
  };
  function pickerRows(list) { return list.length ? list.slice(0, 120).map((e) => '<button class="li" data-a="choose" data-id="' + e.id + '"><div class="grow"><div class="t">' + esc(e.name) + (e.custom ? ' <span class="tag">yours</span>' : '') + '</div><div class="s">' + esc(e.primary.join(', ')) + (e.equipment ? ' · ' + esc(e.equipment) : '') + '</div></div>' + ic('plus', 'width="18" height="18"') + '</button>').join('') : '<div class="empty">No match. Create your own below.</div>'; }
  A.pkM = (d) => { UI.modal.data.m = d.m; openModal('picker', UI.modal.data, true); };
  MODALS.custom = () => head('Your own exercise') +
    '<div class="stack"><label class="field"><span>Name</span><input id="cx-name"></label><div class="fields"><label class="field"><span>Logged as</span><select id="cx-type"><option value="weight">Weight × reps</option><option value="bodyweight">Reps (bodyweight)</option><option value="time">Time</option><option value="cardio">Cardio (time)</option></select></label><label class="field"><span>Equipment</span><input id="cx-eq" placeholder="e.g. machine, cable"></label></div>' +
    '<div class="field"><span>Main muscles</span><div class="row wrap" style="gap:10px">' + K.MUSCLES.map((m) => '<label class="row" style="gap:5px;font-size:13.5px"><input type="checkbox" style="width:auto" data-cxm value="' + m + '">' + m + '</label>').join('') + '</div></div>' +
    '<button class="btn" data-a="saveCustom">Save exercise</button></div>';
  MODALS.starters = () => head('Starter plans') + '<div class="faint" style="margin-bottom:10px">Loads as normal routines you can edit. Replaces your current weekly plan; your history stays.</div><div class="list">' +
    Object.keys(K.STARTERS).map((k) => { const rs = K.STARTERS[k](); return '<div class="li"><div class="grow"><div class="t">' + esc(k) + '</div><div class="s">' + rs.map((r) => DAYS[r.day] + ' ' + esc(r.name)).join(' · ') + '</div></div><button class="btn xs" data-a="loadStarter" data-k="' + esc(k) + '">Use</button></div>'; }).join('') + '</div>';
  MODALS.move = () => {
    const t = today(); const r = K.routineFor(S, t);
    return head('Move today\'s session') + '<div class="faint" style="margin-bottom:10px">Moves "' + esc(r.name) + '" for this week only — your weekly plan doesn\'t change.</div><div class="list">' +
      Array.from({ length: 6 }, (_, i) => K.addDays(t, i + 1)).map((dd) => { const other = K.routineFor(S, dd); return '<button class="li" data-a="doMove" data-to="' + dd + '"><div class="grow"><div class="t">' + DAYS_LONG[K.weekday(dd)] + ', ' + fmtDate(dd) + '</div><div class="s">' + (other ? 'Replaces ' + esc(other.name) : 'Rest day') + '</div></div></button>'; }).join('') + '</div>' +
      '<h3 style="margin:14px 0 6px;font-size:14px">Or train a different routine today</h3><div class="list">' + S.routines.filter((x) => x.id !== r.id).map((x) => '<button class="li" data-a="doMove" data-to="swap" data-r="' + x.id + '"><div class="grow"><div class="t">' + esc(x.name) + '</div></div></button>').join('') + '</div>';
  };
  MODALS.setMenu = (md) => { const en = findEntry(md.e); const s = en && en.sets[md.j]; if (!s) return head('Set'); return head('Set options') + '<div class="list">' + [['normal', 'Normal set'], ['warmup', 'Warm-up (not counted in volume or records)'], ['drop', 'Drop set']].map(([t, l]) => '<button class="li" data-a="setType" data-t="' + t + '"><div class="grow"><div class="t">' + l + '</div></div>' + (s.type === t ? ic('check', 'width="18" height="18"') : '') + '</button>').join('') + '<button class="li" data-a="copySet"><div class="grow"><div class="t">Copy this set</div></div></button><button class="li" data-a="delSet"><div class="grow"><div class="t" style="color:var(--bad)">Delete this set</div></div></button></div>'; };
  MODALS.entryMenu = (md) => { const en = findEntry(md.e); return head(esc(en ? ex(en.exId).name : 'Exercise')) + '<div class="list"><button class="li" data-a="entryReplace"><div class="grow"><div class="t">Replace with another exercise</div><div class="s">Machine taken? Keeps the sets and reps</div></div></button><button class="li" data-a="entryNote"><div class="grow"><div class="t">Add a note</div></div></button><button class="li" data-a="entryUp" data-d="-1"><div class="grow"><div class="t">Move up</div></div></button><button class="li" data-a="entryUp" data-d="1"><div class="grow"><div class="t">Move down</div></div></button><button class="li" data-a="entryRemove"><div class="grow"><div class="t" style="color:var(--bad)">Remove from this workout</div></div></button></div>'; };
  MODALS.plates = (md) => {
    const kg = md.kg || S.settings.barKg; const p = K.plates(kg, S.settings.barKg, S.settings.plates);
    const colors = { 25: '#dc2626', 20: '#2f6bff', 15: '#eab308', 10: '#16a34a', 5: '#f3f4f6', 2.5: '#111317', 1.25: '#9aa0ab' };
    return head('Plate maths') + '<div class="row" style="margin-bottom:12px"><label class="field" style="flex:1"><span>Total weight (kg)</span><input id="pl-kg" inputmode="decimal" value="' + esc(kg) + '" data-f="pl.kg"></label></div>' +
      '<div style="font-weight:700;margin-bottom:8px">Each side: ' + (p.perSide.length ? p.perSide.join(' + ') + ' kg' : 'just the bar') + '</div>' +
      '<div class="row" style="justify-content:center;gap:3px;height:110px;background:#f3f4f6;border-radius:14px;margin-bottom:10px"><div style="width:60px;height:10px;background:#9aa0ab;border-radius:4px"></div>' + p.perSide.map((x) => '<div title="' + x + ' kg" style="width:' + (x >= 10 ? 14 : 10) + 'px;height:' + (40 + Math.min(60, x * 2.4)) + 'px;border-radius:4px;background:' + (colors[x] || '#5b616e') + ';border:1px solid rgba(0,0,0,.15)"></div>').join('') + '<div style="width:14px;height:22px;background:#5b616e;border-radius:3px"></div></div>' +
      '<div class="faint">Bar ' + S.settings.barKg + ' kg' + (p.ok ? '' : ' · ' + (p.left < 0 ? 'lighter than the bar' : fmtKg(p.left) + ' kg can\'t be made with your plates')) + '. Change the bar and plates in Settings.</div>';
  };
  MODALS.changePin = () => head('Change PIN') + '<div class="stack"><label class="field"><span>Current PIN</span><input id="cp-cur" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password"></label><label class="field"><span>New PIN (4–6 digits)</span><input id="cp-new" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></label><label class="field"><span>Confirm new PIN</span><input id="cp-new2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></label><div class="auth-err" id="cp-err"></div><button class="btn" data-a="doChangePin">Change PIN</button></div>';
  function securityCard() {
    const m = lockMeta() || {};
    const opts = [[1, '1 minute'], [5, '5 minutes'], [15, '15 minutes'], [60, '1 hour'], [0, 'Only when I tap Lock']];
    return '<div class="card"><h3>' + ic('lock', 'width="16" height="16"') + 'Sign-in &amp; privacy</h3><div class="fields"><label class="field"><span>Your name</span><input data-f="lock.name" value="' + esc(m.name || '') + '"></label>' +
      '<label class="field"><span>Lock automatically after the app is closed for</span><select data-f="lock.autoLock">' + opts.map(([v, t]) => '<option value="' + v + '" ' + (Number(m.autoLock != null ? m.autoLock : 5) === v ? 'selected' : '') + '>' + t + '</option>').join('') + '</select></label></div>' +
      '<div class="row wrap" style="margin-top:12px"><button class="btn sm" data-a="changePin">Change PIN</button><button class="btn sm ghost" data-a="lockNow">' + ic('lock', 'width="14" height="14"') + 'Lock now</button></div>' +
      '<div class="faint" style="margin-top:10px">Workouts, body data and photos are encrypted on this phone with your PIN. Backup files you export are not PIN-protected — keep them private.</div></div>';
  }
  MODALS.logPast = () => head('Log a past workout') + '<div class="stack"><label class="field"><span>Date</span><input type="date" id="lp-date" value="' + K.addDays(today(), -1) + '" max="' + today() + '"></label><label class="field"><span>Routine</span><select id="lp-r"><option value="">Empty workout</option>' + S.routines.map((r) => '<option value="' + r.id + '">' + esc(r.name) + '</option>').join('') + '</select></label><button class="btn" data-a="doLogPast">Create</button></div>';
  MODALS.weigh = () => { const lb = latestBody(); return head('Weigh in') + '<div class="stack"><div class="fields keep"><label class="field"><span>Weight (kg)</span><input id="w-kg" inputmode="decimal" placeholder="' + (lb ? fmtKg(lb.kg) : '') + '"></label><label class="field"><span>Date</span><input type="date" id="w-date" value="' + today() + '" max="' + today() + '"></label></div><label class="field"><span>Note</span><input id="w-notes" placeholder="e.g. morning, after toilet"></label><button class="btn" data-a="saveWeigh">Save</button></div>'; };
  MODALS.summary = (md) => {
    const w = S.workouts.find((x) => x.id === md.id); if (!w) return head('Saved');
    const dur = Math.round((new Date(w.end) - new Date(w.start)) / 60000);
    return '<div style="text-align:center;padding:6px 4px"><div style="font-size:40px">💪</div><h2 style="justify-content:center">Workout saved</h2><div class="muted">' + esc(w.name) + '</div>' +
      '<div class="grid g3 keep" style="grid-template-columns:repeat(3,minmax(0,1fr));margin:16px 0"><div><div class="kpi num">' + dur + '</div><div class="faint">minute' + (dur === 1 ? '' : 's') + '</div></div><div><div class="kpi num">' + K.doneSets(w) + '</div><div class="faint">sets</div></div><div><div class="kpi num">' + big(K.workoutVolume(w)) + '</div><div class="faint">kg volume</div></div></div>' +
      (md.prs.length ? '<div class="card" style="background:var(--accentSoft);box-shadow:none;text-align:left"><b>' + ic('trophy', 'width="16" height="16" style="vertical-align:-3px"') + ' ' + md.prs.length + ' new record' + (md.prs.length > 1 ? 's' : '') + '</b>' + md.prs.map((p) => '<div style="font-size:14px;margin-top:4px">' + esc(ex(p.exId).name) + ': ' + esc(p.label.toLowerCase()) + ' — ' + esc(p.text) + '</div>').join('') + '</div>' : '') +
      '<div class="row" style="justify-content:center;margin-top:16px"><button class="btn" data-a="close">Done</button><button class="btn ghost" data-a="summaryOpen" data-w="' + w.id + '">View / edit</button></div></div>';
  };
  A.summaryOpen = (d) => { closeModal(); go('#history/' + d.w); };

  // ------------------------------------------------------------------ toast
  let toastT;
  function toast(msg, actLabel, act) {
    let el = $('#toast'); if (el) el.remove();
    el = document.createElement('div'); el.className = 'toast'; el.id = 'toast'; el.setAttribute('role', 'status');
    el.innerHTML = esc(msg) + (actLabel ? ' <button style="color:#8fb0ff;font-weight:700;margin-left:10px">' + esc(actLabel) + '</button>' : '');
    if (act) el.querySelector('button').onclick = () => { el.remove(); act(); };
    document.body.appendChild(el); clearTimeout(toastT); toastT = setTimeout(() => el.remove(), actLabel ? 5000 : 2600);
  }

  // ------------------------------------------------------------------ events
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-a]'); if (!el) return;
    const fn = A[el.dataset.a]; if (!fn) return;
    if (el.dataset.a !== 'scrim') ev.preventDefault();
    fn(Object.assign({}, el.dataset), el, ev);
  });
  document.addEventListener('input', (ev) => {
    const el = ev.target; const f = el.dataset && el.dataset.f; if (!f) return;
    if (f.startsWith('lock.')) return;
    if (f === 'pk.q') { UI.modal.data.q = el.value; const q = el.value.toLowerCase(); const md = UI.modal.data; $('#pk-list').innerHTML = pickerRows(K.allExercises(S).filter((e) => (!q || e.name.toLowerCase().includes(q) || (e.equipment || '').includes(q)) && (!md.m || e.primary.includes(md.m) || e.secondary.includes(md.m)))); return; }
    if (f.startsWith('s.') || f.startsWith('w.') || f.startsWith('it.') || f.startsWith('is.') || f === 'r.name' || f === 'r.note') applyField(el, false);
  });
  document.addEventListener('change', (ev) => {
    const el = ev.target;
    if (el.id === 'photoFile' && el.files[0]) { addPhoto(el.files[0]); el.value = ''; return; }
    if (el.id === 'importFile' && el.files[0]) { importFile(el.files[0]); el.value = ''; return; }
    const f = el.dataset && el.dataset.f; if (!f) return;
    applyField(el, true);
  });
  function applyField(el, committed) {
    const f = el.dataset.f; const v = el.type === 'checkbox' ? el.checked : el.value;
    if (f.startsWith('s.')) {
      const en = findEntry(el.dataset.e); if (!en) return; const s = en.sets[+el.dataset.j]; const k = f.slice(2);
      s[k] = numOrNull(v); save();
      if (committed && s.done) repaintEntry(en);
      if (k === 'kg' || k === 'reps') { const vol = $('#wovol'); if (vol && S.active) vol.textContent = big(K.workoutVolume(S.active)); }
      return;
    }
    if (f.startsWith('w.')) { const w = curWorkout(); const k = f.slice(2); if (k === 'date' && (!v || v > today())) return; w[k] = v; save(); return; }
    if (f.startsWith('r.')) { const r = routine(el.dataset.r); const k = f.slice(2); if (k === 'day') { const day = v === '' ? null : Number(v); if (day != null) S.routines.forEach((x) => { if (x !== r && x.day === day) x.day = null; }); r.day = day; save(); render(); return; } r[k] = v; save(); return; }
    if (f.startsWith('it.')) { const it = routine(el.dataset.r).items[+el.dataset.i]; const k = f.slice(3); it[k] = k === 'backup' || k === 'note' ? (v || null) : numOrNull(v); if (k === 'note') it.note = v; save(); return; }
    if (f.startsWith('is.')) { const s = routine(el.dataset.r).items[+el.dataset.i].sets[+el.dataset.j]; s[f.slice(3)] = numOrNull(v); save(); return; }
    if (f.startsWith('set.')) {
      const k = f.slice(4); const st = S.settings;
      if (k === 'plates') st.plates = String(v).split(/[ ,;]+/).map(Number).filter((n) => n > 0);
      else if (['effort', 'goalMode'].includes(k)) st[k] = v;
      else if (['sound', 'vibrate', 'flash'].includes(k)) st[k] = !!v;
      else if (k === 'weekStart') st[k] = Number(v);
      else st[k] = numOrNull(v);
      save(); if (committed) toast('Saved'); return;
    }
    if (f.startsWith('lock.')) { const m = lockMeta(); const k = f.slice(5); m[k] = k === 'autoLock' ? Number(v) : String(v).trim().slice(0, 40); setMeta(m); if (committed) { toast('Saved'); if (k === 'name') render(); } return; }
    if (f === 'ui.angle') { UI.angle = v; UI.photoSel = []; render(); return; }
    if (f === 'pl.kg') { UI.modal.data.kg = numOrNull(v); openModal('plates', UI.modal.data, true); const i = $('#pl-kg'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  }
  // before/after slider
  document.addEventListener('pointermove', (ev) => { const c = ev.target.closest && ev.target.closest('#cmp'); if (!c || (ev.pointerType === 'mouse' && !ev.buttons)) return; const r = c.getBoundingClientRect(); c.style.setProperty('--x', Math.max(0, Math.min(100, (ev.clientX - r.left) / r.width * 100)) + '%'); });
  document.addEventListener('pointerdown', (ev) => { const c = ev.target.closest && ev.target.closest('#cmp'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--x', Math.max(0, Math.min(100, (ev.clientX - r.left) / r.width * 100)) + '%'); });
  new MutationObserver(() => hydratePhotos()).observe(document.getElementById('app'), { childList: true, subtree: true });
  // Every change is saved immediately. If another tab changes the data, pick it up instead of overwriting it.
  window.addEventListener('storage', (ev) => { if (ev.key === ENC && CK) readState(CK).then((st) => { S = st; render(); }).catch(() => lockApp()); if (ev.key === LOCK && !lockMeta()) location.reload(); });

  // ------------------------------------------------------------------ sign-in / PIN
  const AUTH = { pin: '', busy: false, msg: '', timer: null };
  function renderAuth() {
    closeModalSilently();
    const m = lockMeta();
    const logo = '<img src="icons/icon.svg" alt="" class="auth-logo">';
    if (!m) {
      const legacy = !!localStorage.getItem(KEY);
      $('#app').innerHTML = '<div class="auth"><div class="auth-card">' + logo + '<h1>Set up Kaizen Fit</h1><p class="muted">Create a PIN to sign in. It also encrypts your workouts, body data and photos on this phone.</p>' +
        '<div class="stack" style="text-align:left"><label class="field"><span>Your name</span><input id="su-name" autocomplete="name" placeholder="e.g. Hanif"></label>' +
        '<label class="field"><span>PIN (4–6 digits)</span><input id="su-pin" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6"></label>' +
        '<label class="field"><span>Confirm PIN</span><input id="su-pin2" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6"></label>' +
        (legacy ? '<div class="note">Your existing workouts on this phone will be locked with this PIN.</div>' : '') +
        '<div class="note warn">If you forget the PIN, the data can\'t be recovered. Export a backup now and then (Settings).</div>' +
        '<div class="auth-err" id="auth-err"></div><button class="btn blue big" data-a="setupPin">Create PIN &amp; continue</button></div></div></div>';
      setTimeout(() => { const i = $('#su-name'); if (i) i.focus(); }, 30);
      return;
    }
    const wait = Math.max(0, Math.ceil(((m.until || 0) - Date.now()) / 1000));
    const len = m.len || 4;
    const dots = Array.from({ length: len }, (_, i) => '<i class="' + (i < AUTH.pin.length ? 'on' : '') + '"></i>').join('');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k) => k === '' ? '<span></span>' : '<button class="key" data-a="pinKey" data-k="' + k + '" ' + (wait || AUTH.busy ? 'disabled' : '') + ' aria-label="' + (k === 'del' ? 'Delete' : k) + '">' + (k === 'del' ? ic('del') : k) + '</button>').join('');
    $('#app').innerHTML = '<div class="auth"><div class="auth-card">' + logo + '<h1>' + esc(greeting()) + '</h1><p class="muted">Enter your PIN to open Kaizen Fit</p>' +
      '<div class="pin-dots ' + (AUTH.msg ? 'shake' : '') + '" aria-label="' + AUTH.pin.length + ' of ' + len + ' digits">' + dots + '</div>' +
      '<div class="auth-err" role="alert">' + (wait ? 'Too many wrong tries. Try again in ' + wait + 's' : AUTH.busy ? 'Unlocking…' : esc(AUTH.msg)) + '</div>' +
      '<div class="keypad">' + keys + '</div><button class="linkbtn" data-a="forgotPin">Forgot PIN?</button></div></div>';
    clearTimeout(AUTH.timer); if (wait) AUTH.timer = setTimeout(renderAuth, 1000);
  }
  function closeModalSilently() { UI.modal = null; const md = $('#modal'); if (md) md.innerHTML = ''; }
  A.pinKey = (d) => {
    if (AUTH.busy) return; const m = lockMeta(); if (!m || (m.until || 0) > Date.now()) return;
    AUTH.msg = '';
    if (d.k === 'del') AUTH.pin = AUTH.pin.slice(0, -1); else if (AUTH.pin.length < (m.len || 6)) AUTH.pin += d.k;
    renderAuth();
    if (AUTH.pin.length === (m.len || 4)) tryUnlock();
  };
  async function tryUnlock() {
    const m = lockMeta(); AUTH.busy = true; renderAuth();
    let st = null, key = null;
    try { key = await deriveKey(AUTH.pin, unb64(m.salt), m.iter || ITER); st = await readState(key); } catch (e) { st = null; }
    AUTH.busy = false; AUTH.pin = '';
    const m2 = lockMeta();
    if (!st) {
      m2.fails = (m2.fails || 0) + 1;
      if (m2.fails >= 5) m2.until = Date.now() + 30000 * Math.pow(2, Math.min(5, m2.fails - 5));
      setMeta(m2); AUTH.msg = m2.fails >= 5 ? '' : 'Wrong PIN — ' + (5 - m2.fails) + ' tr' + (5 - m2.fails === 1 ? 'y' : 'ies') + ' left';
      renderAuth(); if (navigator.vibrate) navigator.vibrate(120); return;
    }
    m2.fails = 0; m2.until = 0; setMeta(m2);
    CK = key; S = st; AUTH.msg = ''; afterUnlock();
  }
  A.setupPin = async () => {
    const name = ($('#su-name').value || '').trim(); const p1 = $('#su-pin').value, p2 = $('#su-pin2').value;
    const err = (t) => { $('#auth-err').textContent = t; };
    if (!/^\d{4,6}$/.test(p1)) return err('PIN must be 4 to 6 digits');
    if (p1 !== p2) return err('The two PINs don\'t match');
    if (/^(\d)\1+$/.test(p1) || '0123456789'.includes(p1) || '9876543210'.includes(p1)) return err('Pick a less obvious PIN than ' + p1);
    err('Setting up…');
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await deriveKey(p1, salt, ITER);
    const st = legacyState() || K.defaultState();
    await writeState(st, key);
    setMeta({ v: 1, name, salt: b64(salt), iter: ITER, len: p1.length, autoLock: 5, fails: 0, until: 0 });
    CK = key; S = st;
    // encrypt every stored photo; drop ones no longer linked to your data
    const keep = new Set(S.photos.map((p) => p.id));
    for (const rec of await rawIdb('all').catch(() => [])) { try { if (!keep.has(rec.id)) await rawIdb('delete', rec.id); else if (rec.full instanceof Blob) await idb('put', rec, key); } catch (e) { /* skip */ } }
    localStorage.removeItem(KEY);
    afterUnlock(); toast('PIN set — your data is now locked with it');
  };
  A.forgotPin = () => {
    if (!confirm('Without the PIN your data can\'t be opened. Erase everything on this phone and start again? You can restore a backup afterwards.')) return;
    if (prompt('Type ERASE to confirm') !== 'ERASE') return;
    [LOCK, ENC, KEY].forEach((k) => localStorage.removeItem(k));
    try { indexedDB.deleteDatabase('kaizen-fit-gym'); } catch (e) { /* ignore */ }
    location.hash = '#home'; location.reload();
  };
  function afterUnlock() {
    if (navigator.storage && navigator.storage.persist && S.workouts.length) navigator.storage.persist();
    route();
  }
  async function lockApp() {
    if (!S) return;
    await save();
    S = null; CK = null; UI.rest = null; UI.photoSel = []; UI.prevBests = {}; AUTH.pin = ''; AUTH.msg = '';
    Object.keys(urls).forEach((k) => { URL.revokeObjectURL(urls[k]); delete urls[k]; });
    if (lock) { try { await lock.release(); } catch (e) { /* ignore */ } lock = null; }
    renderAuth();
  }
  A.lockNow = () => lockApp();
  // auto-lock after the app has been in the background for a while
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); if (S) save(); return; }
    const m = lockMeta(); const mins = m && m.autoLock != null ? m.autoLock : 5;
    if (S && hiddenAt && mins > 0 && Date.now() - hiddenAt > mins * 60000) lockApp();
    hiddenAt = 0;
  });
  A.changePin = () => openModal('changePin');
  A.doChangePin = async () => {
    const cur = $('#cp-cur').value, p1 = $('#cp-new').value, p2 = $('#cp-new2').value; const err = (t) => { $('#cp-err').textContent = t; };
    const m = lockMeta();
    let ok = false; try { const k = await deriveKey(cur, unb64(m.salt), m.iter || ITER); await readState(k); ok = true; } catch (e) { ok = false; }
    if (!ok) return err('Current PIN is wrong');
    if (!/^\d{4,6}$/.test(p1)) return err('New PIN must be 4 to 6 digits');
    if (p1 !== p2) return err('The new PINs don\'t match');
    err('Re-encrypting your data…');
    await save();
    const oldKey = CK; const salt = crypto.getRandomValues(new Uint8Array(16)); const key = await deriveKey(p1, salt, ITER);
    for (const p of S.photos) { const rec = await idb('get', p.id, oldKey).catch(() => null); if (rec) await idb('put', rec, key); }
    await writeState(S, key);
    setMeta(Object.assign(m, { salt: b64(salt), iter: ITER, len: p1.length, fails: 0, until: 0 }));
    CK = key; closeModal(); toast('PIN changed');
  };

  document.addEventListener('keydown', (ev) => {
    if (S || !lockMeta() || ev.target.tagName === 'INPUT') return;
    if (/^d$/.test(ev.key)) A.pinKey({ k: ev.key }); else if (ev.key === 'Backspace') A.pinKey({ k: 'del' });
  });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  route();
})();
