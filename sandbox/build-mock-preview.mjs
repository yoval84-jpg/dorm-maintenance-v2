// בונה עותק ניסיון של דף המנהל עם נתוני דמה, בלי שום קריאה לשרת החי.
// הרצה: node sandbox/build-mock-preview.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const html = fs.readFileSync(path.join(root, 'manager.html'), 'utf8');

const mockScript = `<script>
// מצב ניסיון: כל קריאה לשרת מוחלפת בנתוני דמה. שום דבר לא נשמר בגיליון.
(function () {
  const hoursAgo = h => new Date(Date.now() - h * 3600e3).toISOString();
  const rows = [
    ['316 המים החמים במקלחת חלשים', 'pending_confirm', 30],
    ['לסדר אור בחדר כביסה', 'pending_confirm', 20],
    ['124 נזילה בכיור', 'pending_confirm', 18],
    ['המעקה במסדרון 33 שבור', 'pending_confirm', 40],
    ['118 מזגן מטפטף', 'pending_confirm', 12],
    ['124 אור במקלחת', 'pending_confirm', 10],
    ['225 אין מים חמים', 'pending_confirm', 9],
    ['131 דלת הארון לא נסגרת', 'issue_pending', 8],
    ['337 ידית בדלת', 'pending_confirm', 7],
    ['212 זרם חלש במקלחת', 'pending_confirm', 6],
    ['114 לסדר את הדלת', 'pending_confirm', 5],
    ['331 האור במקלחת', 'pending_confirm', 4],
    ['111 זרם חלש במים החמים', 'pending_confirm', 3.5],
    ['113 ברז מטפטף', 'pending_confirm', 3.4],
    ['121 לסדר את הדלת', 'pending_confirm', 3.3],
    ['126 נורה בשרותים', 'pending_confirm', 3.2],
    ['133 מתלה מעילים שבור', 'pending_confirm', 3.1],
    ['136 ראש טוש', 'pending_confirm', 3],
    ['216 מנורה בשרותים', 'pending_confirm', 2.9],
    ['223 ידית בדלת', 'pending_confirm', 2.8],
    ['231 מכסה ביוב במקלחת', 'pending_confirm', 2.7],
    ['236 לקבע ארון לקיר', 'pending_confirm', 2.6],
    ['312 דלת מרפסת', 'pending_confirm', 2.5],
    ['322 אור במקלחת', 'pending_confirm', 2.4],
    ['325 אין אור בשרותים', 'pending_confirm', 2.3],
    ['132 מיטה שבורה', 'active', 0],
    ['221 הזרוע בדלת', 'active', 0]
  ];
  const tasks = rows.map(([textHe, status, h], i) => ({
    id: 'mock-' + i, textHe, textEs: textHe, status, createdAt: hoursAgo(60), order: i,
    completedAt: status === 'active' ? '' : hoursAgo(h), reasonText: status === 'issue_pending' ? 'חסר חלק' : '',
    reasonPhotoBase64: '', requiresConfirmation: true
  }));
  try { localStorage.removeItem('maintenance-manager-state-v2'); localStorage.removeItem('maintenance-manager-cheers-v1'); } catch (e) {}
  // שרת דמה ששומר את השינויים, כדי שסנכרון תקופתי לא יחזיר את הנתונים להתחלה.
  let version = 1;
  const nowIso = () => new Date().toISOString();
  const find = id => tasks.find(t => t.id === id);
  const apply = p => {
    const t = p.id ? find(p.id) : null;
    switch (p.action) {
      case 'confirmArchive': if (t) t.status = 'archived'; break;
      case 'undoHistory': if (t) { t.status = 'active'; t.order = tasks.length; } break;
      case 'resubmitTask': if (t) { t.status = 'active'; t.reasonText = ''; } break;
      case 'deleteTask': { const i = tasks.findIndex(x => x.id === p.id); if (i >= 0) tasks.splice(i, 1); break; }
      case 'markFixed': if (t) { t.status = 'pending_confirm'; t.completedAt = nowIso(); } break;
      case 'reportIssue': if (t) { t.status = 'issue_pending'; t.completedAt = nowIso(); t.reasonText = p.reasonTextEs || ''; } break;
      case 'reorder': (p.ids || []).forEach((id, i) => { const x = find(id); if (x) x.order = i; }); break;
      case 'addBulk': (p.lines || []).forEach(line => tasks.push({ id: 'mock-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), textHe: line, textEs: line, status: 'active', createdAt: nowIso(), order: tasks.length, completedAt: '', reasonText: '', reasonPhotoBase64: '', requiresConfirmation: true })); break;
    }
    version += 1;
  };
  window.fetch = async function (url, options) {
    if (options && options.method === 'POST') {
      try { apply(JSON.parse(options.body)); } catch (e) {}
    }
    return { ok: true, text: async () => JSON.stringify({ ok: true, tasks: JSON.parse(JSON.stringify(tasks)), version: 'mock-' + version }) };
  };
})();
</script>`;

const banner = '<div style="position:sticky;top:0;z-index:10000;background:#fff3cd;color:#664d03;text-align:center;padding:8px;font-size:14px;font-weight:700;">מצב ניסיון עם נתוני דמה. לא מחובר לגיליון.</div>';

let out = html.replace('<script src="https://cdn.jsdelivr.net/npm/sortablejs', mockScript + '\n    <script src="https://cdn.jsdelivr.net/npm/sortablejs');
out = out.replace(/<body([^>]*)>/, `<body$1>\n${banner}`);
out = out.replace("navigator.serviceWorker.register('./sw.js')", "Promise.resolve()");
if (out === html || !out.includes('window.fetch = async function')) throw new Error('mock injection failed');
fs.writeFileSync(path.join(root, 'sandbox', 'manager-mock-preview.html'), out);
console.log('wrote sandbox/manager-mock-preview.html');
