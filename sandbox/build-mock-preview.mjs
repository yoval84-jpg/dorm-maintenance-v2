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
  window.fetch = async function () {
    return { ok: true, text: async () => JSON.stringify({ ok: true, tasks: JSON.parse(JSON.stringify(tasks)), version: 'mock' }) };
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
