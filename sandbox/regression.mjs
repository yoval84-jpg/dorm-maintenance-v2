import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const files = {
  worker: fs.readFileSync(path.join(root, 'index.html'), 'utf8'),
  manager: fs.readFileSync(path.join(root, 'manager.html'), 'utf8'),
};

function inlineScripts(html) {
  return [...html.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1]);
}

for (const [name, html] of Object.entries(files)) {
  assert.match(html, /id="connection-status"[^>]*aria-live="polite"/,
    `${name}: connection status must be announced to assistive technology`);
  assert.match(html, /function retrySync\(\)/, `${name}: retry action is missing`);
  assert.match(html, /window\.addEventListener\('offline'/, `${name}: offline recovery listener is missing`);
  assert.match(html, /window\.addEventListener\('online'/, `${name}: reconnect listener is missing`);
  assert.match(html, /function resizeImage\(/, `${name}: image resize helper is missing`);
  assert.match(html, /maxDimension = 1280/, `${name}: image resize limit is missing`);
  assert.match(html, /photoProcessing/, `${name}: image processing guard is missing`);
  assert.match(html, /radial-gradient/, `${name}: modern soft background is missing`);
  assert.match(html, /@media \(max-width: 560px\)/, `${name}: mobile layout safeguard is missing`);
  assert.match(html, /serviceWorker\.register\('\.\/sw\.js'\)/, `${name}: app-shell offline registration is missing`);
  for (const script of inlineScripts(html)) new vm.Script(script, { filename: `${name}.html` });
}

assert.match(files.worker, /role="dialog" aria-modal="true"/, 'worker: issue dialog needs modal semantics');
assert.match(files.worker, /event\.key === 'Escape'/, 'worker: Escape should close the issue dialog');
assert.match(files.worker, /aria-expanded="false" aria-controls="actions-\$\{task\.id\}"/, 'worker: task disclosure needs keyboard state');
assert.match(files.manager, /הפעולה אינה הפיכה/, 'manager: delete action must explain permanence');
assert.match(files.manager, /function toggleHistory\(\)/, 'manager: history disclosure helper is missing');
assert.match(files.manager, /function toggleDoneToday\(\)/, 'manager: completed-today disclosure helper is missing');
assert.match(files.manager, /function moveTask\(id, direction\)/, 'manager: keyboard-friendly reorder helper is missing');
assert.match(files.manager, /class="ops-grid"/, 'manager: secondary operations dashboard is missing');
assert.match(files.worker, /id="worker-progress"/, 'worker: subtle progress feedback is missing');
assert.match(files.worker, /countDone\} de \$\{progressTotal\}/, 'worker: progress must expose its denominator');
assert.match(files.worker, /role="progressbar"[^>]*aria-valuenow="0"/, 'worker: progress must expose an accessible value');
assert.match(files.worker, /reasonPhotoBase64: ''/, 'worker: cached state must not retain photo payloads');
assert.match(files.manager, /reasonPhotoBase64: ''/, 'manager: cached state must not retain photo payloads');
assert.match(files.manager, /alt="תמונה מצורפת לתקלה"/, 'manager: task images need meaningful alt text');
assert.match(files.manager, /aria-label="מחק את התקלה"/, 'manager: icon-only delete buttons need labels');
assert.match(files.manager, /activeIndex === 0 \? 'disabled'/, 'manager: first reorder control must be disabled');
assert.match(files.manager, /#manager-screen > #connection-status/, 'manager: connection status should be reduced to a compact indicator');
assert.match(files.manager, /top:15px; right:15px/, 'manager: view controls should be anchored to the right in RTL');
assert.match(files.manager, /@media \(max-width: 560px\)[\s\S]*manager-tools \{ position:static !important/, 'manager: mobile controls must return to document flow');
assert.match(files.manager, /requiresConfirmation: false/, 'manager: newly added tasks must not require approval before worker action');
assert.match(files.manager, /initialStatus: 'active'/, 'manager: addBulk must request an active initial status');
assert.match(files.manager, /id="cross-task-input"/, 'manager: cross-task toggle is missing');
assert.match(files.manager, /id="corridors-input"/, 'manager: corridor list input is missing');
assert.match(files.manager, /payload\.isCrossTask = true/, 'manager: cross-task metadata must be sent with addBulk');
assert.match(files.manager, /function renderCorridorProgress\(task\)/, 'manager: corridor progress summary is missing');
assert.match(files.worker, /function toggleCorridor\(taskId, corridorIndex\)/, 'worker: corridor toggle action is missing');
assert.match(files.worker, /aria-pressed="\$\{checked\}"/, 'worker: corridor buttons need pressed state');
assert.match(files.worker, /maintenance-worker-corridor-progress-v1/, 'worker: corridor progress cache is missing');
assert.match(files.worker, /class="corridor-chip/, 'worker: corridor chip styling is missing');
assert.match(files.worker, /const urgentTasks = allActiveTasks\.filter\(task => !isCrossTask\(task\)\)/, 'worker: urgent tasks must be separated from cross tasks');
assert.match(files.worker, /const visibleTasks = urgentTasks\.length \? urgentTasks : crossTasks/, 'worker: cross tasks must wait until urgent tasks are finished');
assert.match(files.worker, /cross-task-ready/, 'worker: cross-task handoff state needs a visible cue');
assert.match(fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), /requestUrl\.origin !== self\.location\.origin/, 'service worker must not cache cross-origin API responses');

console.log('Sandbox regression checks passed: worker + manager syntax, connectivity, offline, image, deletion and accessibility safeguards.');

// מיון "ממתין לווידוא" לפי מסדרון ואז חדר (נתוני דמה בלבד)
{
  const start = files.manager.indexOf('function parseTaskLocation');
  const end = files.manager.indexOf('function applySmartEmojis');
  assert.ok(start > 0 && end > start, 'manager: pending location sort helpers are missing');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(`${files.manager.slice(start, end)}; this.parse = parseTaskLocation; this.sort = sortPendingByLocation;`, ctx);
  const at = day => new Date(2026, 11, day).toISOString();
  const mock = [
    { id: 'a', textHe: '312 ידית בדלת', completedAt: at(1) },
    { id: 'b', textHe: 'לסדר אור בחדר כביסה', completedAt: at(2) },
    { id: 'c', textHe: '💧 124 נזילה בכיור', completedAt: at(3) },
    { id: 'd', textHe: 'המעקה במסדרון 31 שבור', completedAt: at(4) },
    { id: 'e', textHe: 'חדר 118- מזגן מטפטף', completedAt: at(5) },
    { id: 'f', textHe: '124 אור במקלחת', completedAt: at(6) },
    { id: 'g', textHe: 'בחדר 225 ו 221 אין מים חמים', completedAt: at(7) },
    { id: 'h', textHe: 'מושב האסלה נופל', completedAt: at(8) },
  ];
  assert.deepEqual(ctx.sort(mock).map(t => t.id).join(''), 'hbefcgda',
    'manager: pending list must put tasks without location first, then corridor, then room, newest first within a room');
  assert.equal(ctx.parse('1234 מספר ארוך'), null, 'manager: long numbers are not rooms');
  assert.equal(ctx.parse('חדר 145'), null, 'manager: room digits outside 1-3 are not rooms');
  assert.equal(ctx.parse('מסדרון 22 נורה').corridor, 22, 'manager: corridor-only location must be parsed');
}

// תצוגה מקובצת וחסימת שורה בלי מילים
assert.match(files.manager, /id="task-input-error"[^>]*role="alert"/, 'manager: add-task validation message is missing');
{
  const start = files.manager.indexOf('function hasWords');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(`${files.manager.slice(start, files.manager.indexOf('function applySmartEmojis'))}; this.hasWords = hasWords;`, ctx);
  assert.equal(ctx.hasWords('311'), false, 'manager: number-only line must be rejected');
  assert.equal(ctx.hasWords('311 - 312.'), false, 'manager: numbers and punctuation only must be rejected');
  assert.equal(ctx.hasWords('311 מושב האסלה נופל'), true, 'manager: line with words must be accepted');
  assert.equal(ctx.hasWords('לסדר אור בחדר כביסה'), true, 'manager: line without number must be accepted');
}

// פרגונים מתחלפים בזמן אישור
assert.match(files.manager, /id="cheer-toast"[^>]*role="status"/, 'manager: cheer toast element is missing');
assert.match(files.manager, /function celebrateConfirm\(task\)/, 'manager: confirm celebration is missing');
assert.match(files.manager, /previousStatus === 'pending_confirm'\) celebrateConfirm\(t\)/, 'manager: confirmArchive must trigger celebration');
assert.match(files.manager, /undoCelebrateConfirm\(id\)/, 'manager: failed confirm must roll back the counter');
{
  const start = files.manager.indexOf('const CHEER_MILESTONES');
  const end = files.manager.indexOf('function showCheer');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(`${files.manager.slice(start, end)}; this.choose = chooseCheer; this.lines = CHEER_LINES; this.ms = CHEER_MILESTONES;`, ctx);
  assert.equal(ctx.ms.join(','), '5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100', 'manager: cheer every 5 up to 100');
  const st = n => ({ count: n, justReached: n, last: {} });
  assert.equal(ctx.choose(st(3), { remainingPending: 0, remainingInCorridor: 0, corridor: 11, now: 1e6 }).kind, 'allDone', 'manager: all-approved cheer comes first');
  assert.equal(ctx.choose(st(5), { remainingPending: 4, remainingInCorridor: 0, corridor: 11, now: 1e6 }).kind, 'milestone', 'manager: milestone cheer at 5');
  assert.equal(ctx.choose(st(6), { remainingPending: 4, remainingInCorridor: 0, corridor: 11, now: 1e6 }).kind, 'corridor', 'manager: corridor-cleared cheer');
  assert.equal(ctx.choose(st(6), { remainingPending: 4, remainingInCorridor: 2, corridor: 11, now: 1e6 }), null, 'manager: no cheer on ordinary approvals');
  assert.equal(ctx.choose({ count: 20, justReached: 0, last: {} }, { remainingPending: 4, remainingInCorridor: 2, corridor: 11, now: 1e6 }), null, 'manager: no milestone cheer when the count did not grow');
  for (const kind of ['allDone', 'milestone', 'corridor']) assert.ok(ctx.lines[kind].length >= 4, `manager: ${kind} needs varied lines`);
}

// מונה "אושרו היום" שגדל עם ההתקדמות
assert.match(files.manager, /id="stat-approved"/, 'manager: approved-today counter is missing');
assert.match(files.manager, /function renderApprovedStat\(\)/, 'manager: approved counter renderer is missing');
{
  const start = files.manager.indexOf('const APPROVED_LEVELS');
  const end = files.manager.indexOf('let lastApprovedShown');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(`${files.manager.slice(start, end)}; this.lvl = c => APPROVED_LEVELS.find(l => c >= l.min).level;`, ctx);
  assert.deepEqual([0, 1, 4, 5, 9, 10, 19, 20, 49, 50, 100].map(ctx.lvl).join(','), '0,1,1,2,2,3,3,4,4,5,5', 'manager: approved counter levels');
}
assert.match(files.manager, /if \(wasCountedToday\) undoCelebrateConfirm\(id\)/, 'manager: undoing an approval must lower the approved-today count');
assert.match(files.manager, /canvas-confetti@1\.9\.3/, 'manager: confetti library (same as worker page) is missing');
assert.match(files.manager, /disableForReducedMotion: true/, 'manager: confetti must respect reduced motion');

// סדר הדף, קיפול, כותרות מסדרון ו-+1 ליד האישור
assert.ok(files.manager.indexOf('id="list-pending"') < files.manager.indexOf('id="list-active"'), 'manager: pending list must come before active list');
assert.ok(files.manager.indexOf('id="add-btn"') < files.manager.indexOf('id="list-pending"'), 'manager: pending list must come right after the add form');
assert.match(files.manager, /id="toggle-pending-btn"[^>]*aria-expanded="true"[^>]*aria-controls="list-pending"/, 'manager: pending list needs a collapse arrow');
assert.match(files.manager, /class="corridor-label"/, 'manager: corridor headings in the pending list are missing');
assert.doesNotMatch(files.manager, /toggle-pending-group-btn/, 'manager: grouped-view toggle should be removed');
assert.match(files.manager, /confirmArchive\('\$\{task\.id\}', this\)/, 'manager: approve button must pass itself for the +1 float');
assert.match(files.manager, /function floatPlusOneAt\(el\)/, 'manager: +1 float near the approve button is missing');
