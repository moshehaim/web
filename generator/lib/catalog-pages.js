/* עמוד קבוע לכל קטלוג שנפתח בהרשמה עצמית ופורסם: catalog/<slug>/index.html.
 * העמוד הוא עותק של catalog/index.html עם כותרת, תיאור וכתובת משלו, כדי שקישור בוואטסאפ יציג את שם העסק.
 * בלי העמוד הזה הקטלוג נטען דרך 404.html (עובד, אבל בלי תצוגה מקדימה בשיתוף).
 * עמודים שנוצרו כאן מסומנים ב-<meta name="bizcat-generated">. רק אותם מוחקים כשהקטלוג יורד.
 * עמוד שנבנה ידנית (chai, דפי ההדגמה) לא נוגעים בו.
 */
import fs from 'node:fs';
import path from 'node:path';

const MARK = '<meta name="bizcat-generated" content="1">';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; };

export function catalogHead(tpl, c, base) {
  const url = `${base}/catalog/${c.slug}/`;
  const title = clip(c.title, 60);
  const fallback = c.event_form ? 'בוחרים תפריט, המחיר לסועד כתוב, ושולחים הזמנה בוואטסאפ.' : 'בוחרים פריטים ושולחים את ההזמנה בוואטסאפ.';
  const desc = clip([c.headline, c.description].filter(Boolean).join('. ') || fallback, 160);
  const area = c.service_area ? clip(c.service_area, 60) : '';
  const ogDesc = area ? clip(desc + ' ' + area, 200) : desc;
  let h = tpl
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)} | קטלוג בשכונה</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`)
    .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + MARK)
    .replace('<link rel="icon"', `<link rel="canonical" href="${url}">\n<link rel="icon"`)
    .replace('<meta property="og:image"',
      `<meta property="og:title" content="${esc(title)}">\n<meta property="og:description" content="${esc(ogDesc)}">\n` +
      `<meta property="og:url" content="${url}">\n<meta property="og:site_name" content="שכונה">\n<meta property="og:image"`);
  if (c.hero_image_url && /^https:\/\//.test(c.hero_image_url))
    h = h.replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${esc(c.hero_image_url)}">`);
  return h;
}

/** כותב/מוחק את העמודים. write(rel, content) הוא ה-writer של build.js. מחזיר כמה נכתבו ונמחקו. */
export async function writeCatalogPages(db, { OUT, write, DRY, BASE }) {
  const tplFile = path.join(OUT, 'catalog', 'index.html');
  if (!fs.existsSync(tplFile)) { console.log('  קטלוגים: אין catalog/index.html, מדלגים'); return { wrote: 0, removed: 0 }; }
  const { data, error } = await db.from('bizcat_catalogs')
    .select('slug,title,headline,description,service_area,hero_image_url,event_form')
    .eq('is_published', true).eq('self_created', true).eq('is_demo', false);
  // שגיאה = לא נוגעים בכלום (בעיקר: לא מוחקים עמודים בגלל תקלת רשת)
  if (error) { console.log('  קטלוגים: השאילתה נכשלה, מדלגים —', error.message); return { wrote: 0, removed: 0 }; }
  const tpl = fs.readFileSync(tplFile, 'utf8');
  const live = new Set();
  let wrote = 0, removed = 0;
  for (const c of data || []) {
    if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(c.slug)) continue;
    const file = path.join(OUT, 'catalog', c.slug, 'index.html');
    if (fs.existsSync(file) && !fs.readFileSync(file, 'utf8').includes(MARK)) continue;   // עמוד ידני
    live.add(c.slug);
    const html = catalogHead(tpl, c, BASE);
    if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === html) continue;
    write(path.join('catalog', c.slug, 'index.html'), html); wrote++;
  }
  for (const d of fs.readdirSync(path.join(OUT, 'catalog'), { withFileTypes: true })) {
    if (!d.isDirectory() || live.has(d.name)) continue;
    const f = path.join(OUT, 'catalog', d.name, 'index.html');
    if (!fs.existsSync(f) || !fs.readFileSync(f, 'utf8').includes(MARK)) continue;
    if (DRY) console.log(`  [dry] מחיקה catalog/${d.name}/`);
    else fs.rmSync(path.join(OUT, 'catalog', d.name), { recursive: true });
    removed++;
  }
  console.log(`  קטלוגים: ${live.size} עמודים קבועים · ${wrote} נכתבו · ${removed} הוסרו`);
  return { wrote, removed };
}
