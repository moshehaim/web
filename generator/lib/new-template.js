/**
 * עמוד השכונה החדש (בבדיקה): /<שכונה>/new/ — noindex, לא ב-sitemap.
 * התבנית ב-new/page.html, הנתונים מוזרקים כ-window.D בבנייה (כל שעה).
 * מספרי טלפון לא נכנסים לעמוד: כל פריט מקשר לעמוד המלא שלו, ושם המספר נטען בלחיצה.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'new');
const PAGE = fs.readFileSync(path.join(DIR, 'page.html'), 'utf8');
const COMMON = fs.readFileSync(path.join(DIR, 'common.js'), 'utf8');
const escAttr = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// JSON בתוך <script>: לא לאפשר סגירת תגית
const safeJson = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, (ch) => '\\u' + ch.charCodeAt(0).toString(16));

export function newPage(D, { base }) {
  const title = `${D.name} · שכונה`;
  const desc = `${D.name}${D.alias ? ` (${D.alias})` : ''}: מבצעים, בעלי מקצוע, עסקים, דירות, מודעות, גמ״חים ובתי כנסת מהשכונה.`;
  const slug = 'seo-' + String(D.home || '').split('/').filter(Boolean).pop();
  const vals = { __IOS__: `https://apps.apple.com/il/app/id6785217131?pt=129097185&ct=${slug}&mt=8`, __AND__: `https://play.google.com/store/apps/details?id=com.shchuna.app&referrer=utm_source%3D${slug}%26utm_medium%3Dseo`, __TITLE__: title, __DESC__: desc, __CANON__: `${base}${D.home}`, __NAME__: D.name, __SUB__: D.sub, __CID__: D.cid };
  let html = PAGE;
  for (const [k, v] of Object.entries(vals)) html = html.split(k).join(escAttr(v));
  // אחרי ההחלפות: הנתונים עצמם יכולים להכיל כל טקסט
  return html.replace('<script>__DATA__</script>', () => `<script>window.D=${safeJson(D)};</script>`)
    .replace('<script>__COMMON__</script>', () => `<script>${COMMON}</script>`);
}
