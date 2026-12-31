/* קטלוג בשכונה — מסך הניהול של בעל העסק (/catalog/manage/).
 * התחברות: אותה התחברות של האתר והאפליקציה (ShchunaAuth מתוך /js/auth.js).
 * הרשאה: נבדקת בשרת (RLS + bizcat_can_edit) — בעל העסק לפי אותו כלל של "העסקים שלי", או מנהל המערכת.
 * נתונים: רק טבלאות bizcat_* ותיקיית התמונות catalog. לא כותב לשום טבלה של האפליקציה.
 * מנהל המערכת יכול לפתוח כל קטלוג עם ?c=<slug>.
 */
(function () {
  'use strict';
  var A, sb, user, C = null, cats = [], items = [], images = [];
  var TINTS = ['#FFE08A', '#A8E0F5', '#D9C8FF', '#FFC2AE', '#F6D9C4', '#FFD1A8', '#B5EBD9', '#D4DCF2', '#C9D6FF', '#F1E3C8', '#E9E1D2', '#CFEBC9', '#E3E6EC'];
  /* הפלטות של העמוד. הצבעים כאן הם להמחשה בבורר בלבד — ההגדרה עצמה ב-catalog.css (data-palette). */
  var PALETTES = [
    { id: 'blue',  name: 'כחול שכונה', desc: 'צעיר וצבעוני, עם דגלונים',        n: '#12305E', s: '#1A56C4', f: '#EEF4FF', p: '#FFFFFF' },
    { id: 'gold',  name: 'קרם וזהב',   desc: 'חגיגי ואלגנטי, פתיחה כהה',        n: '#3A2E22', s: '#96620A', f: '#F6EBD7', p: '#FDFAF4', dark: 1 },
    { id: 'slate', name: 'אפור פחם',   desc: 'נקי ועסקי, פתיחה כהה',            n: '#1F2733', s: '#3F4A5C', f: '#ECEFF3', p: '#FAFBFC', dark: 1 },
    { id: 'teal',  name: 'טורקיז',     desc: 'רענן וקליל',                      n: '#0F3B44', s: '#0B7482', f: '#E3F4F6', p: '#FFFFFF' },
    { id: 'green', name: 'ירוק',       desc: 'טבעי ורגוע',                      n: '#12402E', s: '#17794F', f: '#E9F6EF', p: '#FFFFFF' },
    { id: 'plum',  name: 'סגול',       desc: 'עדין ומיוחד',                     n: '#35204F', s: '#6B3FA8', f: '#F3ECFA', p: '#FFFFFF' },
    { id: 'rose',  name: 'ורוד עמוק',  desc: 'חם ונשי',                         n: '#4A1730', s: '#B3265A', f: '#FBE8EF', p: '#FFFFFF' },
    { id: 'warm',  name: 'טרקוטה',     desc: 'חם וביתי',                        n: '#4A2413', s: '#B4481C', f: '#FBEFE6', p: '#FFFFFF' }
  ];
  /* כרטיס בבורר: המחשה קטנה של העמוד בצבעי הפלטה */
  function paletteCard(p, on) {
    return '<button type="button" class="pal" role="radio" aria-checked="' + on + '" data-pal="' + p.id + '" style="--n:' + p.n + ';--s:' + p.s + ';--f:' + p.f + ';--p:' + p.p + '">' +
      '<span class="pv' + (p.dark ? ' dark' : '') + '" aria-hidden="true"><i class="t"></i><i class="h"><b></b><em></em><u></u></i><i class="r"><s></s><s></s><s></s></i></span>' +
      '<span class="pn"><b>' + p.name + '</b><small>' + p.desc + '</small></span></button>';
  }
  /* תבניות העמוד (showcase.js). classic = העמוד הרגיל, ואז בוחרים גם צבע. בשאר התבניות הצבעים מתואמים מראש. */
  var TEMPLATES = [
    { id: 'classic', name: 'קלאסי', desc: 'העמוד הרגיל, בצבע שבוחרים כאן למטה', bg: '#FFFFFF', c: ['#EEF4FF', '#DCE3EF', '#EEF4FF', '#DCE3EF'], acc: '#1A56C4', shape: 'none' },
    { id: 'warm', name: 'צבעוני חם', desc: 'צלחות גדולות על רקעים צבעוניים', bg: '#2B1A12', c: ['#B5301A', '#F2B705', '#2F6B3A', '#7A2E5A'], acc: '#F2B705', shape: 'round', food: 1 },
    { id: 'dark', name: 'כהה ומעודן', desc: 'רקע כהה, תמונות גדולות והילה בצבע', bg: '#15100C', c: ['#15100C', '#2A1A12', '#15100C', '#2A1A12'], acc: '#D9A441', shape: 'rect' },
    { id: 'lux', name: 'יוקרתי', desc: 'גוונים עמוקים, זהב ואות מעודנת', bg: '#121212', c: ['#0F3B2E', '#4A1424', '#14213D', '#2E1A3A'], acc: '#C9A45C', shape: 'frame', goods: 1 },
    { id: 'light', name: 'בהיר ואלגנטי', desc: 'שנהב ושמפניה, הרבה אוויר', bg: '#FBF8F3', c: ['#EFE6D6', '#F1E2DD', '#E3E8DD', '#E2E5EA'], acc: '#1C1A17', shape: 'frame' },
    { id: 'fun', name: 'צבעוני ושמח', desc: 'צבעים חזקים, לאירועי ילדים ומסיבות', bg: '#141B2D', c: ['#1A56C4', '#FFC93C', '#C2185B', '#0A7564'], acc: '#FFC93C', shape: 'rect' }
  ];
  function tplCard(p, on, food) {
    var rec = food ? p.food : p.goods;
    return '<button type="button" class="pal tpl" role="radio" aria-checked="' + on + '" data-tpl="' + p.id + '" style="--s:' + (p.id === 'light' || p.id === 'classic' ? '#1A56C4' : p.acc) + '">' +
      '<span class="pv tpv" aria-hidden="true" style="background:' + p.bg + '"><i class="st" style="background:linear-gradient(90deg,' + p.c[0] + ' 0 25%,' + p.c[1] + ' 25% 50%,' + p.c[2] + ' 50% 75%,' + p.c[3] + ' 75%)"></i>' +
      (p.shape === 'none' ? '<i class="cl"></i>' : '<i class="sh ' + p.shape + '"></i>') + '<i class="ln" style="background:' + p.acc + '"></i></span>' +
      '<span class="pn"><b>' + p.name + (rec ? ' <em class="rec">מומלץ</em>' : '') + '</b><small>' + p.desc + '</small></span></button>';
  }
  var BUCKET = 'catalog';
  /* מה כלול בכל מסלול (אותם מספרים גם ב-catalog.js). קטלוג בלי עמודת plan נחשב מורחב. */
  var LIMITS = { basic: { items: 40, images: 3 }, plus: { items: 100000, images: 6 } };
  function PLUS() { return !C || C.plan !== 'basic'; }
  /* עמודת מחיר המבצע קיימת במסד? (לפני העדכון במסד השדה פשוט לא מוצג) */
  /* מבצעים כבויים כרגע (הוחלט 15.11). כדי להחזיר: true כאן וב-catalog.js. */
  var SALES_ON = true;
  function hasSale() { return SALES_ON && (!items.length || 'sale_price' in items[0]); }
  /* מבצע כמות — רק בירקן / קצב / חנות, ורק כשהעמודות קיימות במסד */
  function hasDeal() { return hasSale() && (KIND() === 'weight' || KIND() === 'products') && (!items.length || 'deal_qty' in items[0]); }
  function dealLbl(i) { var u = WEIGHT() ? (i.unit || 'kg') : 'unit', q = Number(i.deal_qty); return (u === 'kg' ? q + ' ק"ג' : u === '100g' ? (q * 100) + ' גרם' : q) + ' ב־' + fmt(i.deal_price); }
  function lim() { return LIMITS[PLUS() ? 'plus' : 'basic']; }
  var UPSELL = 'במסלול המורחב: פריטים בלי הגבלה, עד 6 תמונות לפריט, בחירה מ־8 סגנונות, לוגו, תמונת פתיחה, "הכי מבוקשים" ושאלות נפוצות. לשדרוג כתבו לנו: info@shchuna.co.il';
  var state = { tab: 'items', q: '', cat: '', edit: null, err: '', saved: '', arm: null, busy: false, up: '', catEdit: null };

  /* קטלוג מסוג "דירות" (עמוד מתווך): הנכסים אינם בטבלאות הקטלוג אלא באפליקציה. כאן רק מציגים אותם ומפנים לטופס הפרסום הקיים של האתר. */
  var props = { sale: [], rent: [] }, propCid = '', team = [], joinCode = '', orders = [];
  function PROPS() { return !!C && C.kind === 'properties'; }
  /* סוג הקטלוג — קובע אילו שדות מופיעים */
  var KIND_NAME = { properties: 'מתווכים', catering: 'קייטרינג', events: 'אירועים', products: 'מוצרים', weight: 'מכירה במשקל' };
  function KIND() { return (C && C.kind) || (C && C.event_form ? 'catering' : 'products'); }
  function WEIGHT() { return KIND() === 'weight'; }
  var W_UNITS = [['kg', 'ק"ג'], ['100g', '100 גרם'], ['unit', 'יחידה'], ['pack', 'מארז']], W_PER = { kg: 'לק"ג', '100g': 'ל־100 גרם', unit: 'ליחידה', pack: 'למארז' };
  var PTYPES = { apartment: 'דירה', cottage: 'קוטג׳', duplex: 'דופלקס', penthouse: 'פנטהאוז', gardenApartment: 'דירת גן', lot: 'מגרש', business: 'נכס מסחרי', other: 'נכס' };
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n) { n = Number(n); return n.toLocaleString('he-IL', n % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {}) + ' ₪'; }   // 21.9 → 21.90
  function bySort(a, b) { return (a.sort_order - b.sort_order) || (a.created_at < b.created_at ? -1 : 1); }
  function now() { return new Date().toISOString(); }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  }
  function ok(r) { if (r.error) throw r.error; return r.data; }
  var toastT;
  function toast(t) { var el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { el.hidden = true; }, 3200); }
  function fail(e) {
    state.busy = false;
    var m = e && e.message || '';
    state.err = /row-level security|permission denied|JWT|not authorized/i.test(m) ? 'אין הרשאה לשמור. נסו להתחבר מחדש.' : 'השמירה נכשלה. בדקו את החיבור ונסו שוב.';
    render();
  }

  /* ── עזרי נתונים ── */
  function catOf(id) { for (var i = 0; i < cats.length; i++) if (cats[i].id === id) return cats[i]; return null; }
  function itemOf(id) { for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i]; return null; }
  function imagesOf(itemId) { return images.filter(function (m) { return m.item_id === itemId; }).sort(bySort); }
  function tintOf(catId) { var i = cats.findIndex(function (c) { return c.id === catId; }); return TINTS[(i < 0 ? 12 : i) % TINTS.length]; }
  function nextOrder(list) { return list.reduce(function (m, x) { return Math.max(m, x.sort_order || 0); }, 0) + 10; }
  function pathOf(url) { var k = '/object/public/' + BUCKET + '/', i = String(url).indexOf(k); return i < 0 ? null : decodeURIComponent(url.slice(i + k.length).split('?')[0]); }

  /* ── שער: התחברות, בחירת קטלוג ── */
  function gate(html) { $('adminView').hidden = true; $('gate').hidden = false; $('gate').innerHTML = '<div class="gate">' + html + '</div>'; }
  var booting = false;
  function boot() {
    A = window.ShchunaAuth;
    if (!A) return gate('<h1>לא הצלחנו לטעון את העמוד</h1><p>נסו לרענן.</p>');
    if (booting) return; booting = true;
    A.getUser().then(function (r) {
      booting = false;
      sb = r.sb; user = r.user;
      if (!user) {
        gate('<h1>ניהול הקטלוג</h1><p>כדי לנהל את הקטלוג של העסק צריך להתחבר לחשבון שלכם בשכונה.</p><button type="button" class="btn btn-blue" id="doLogin">התחברות</button>');
        $('doLogin').addEventListener('click', function () { A.login('כדי לנהל את הקטלוג'); });
        return;
      }
      return findCatalogs().then(function (list) {
        if (!list.length) return gate('<h1>אין קטלוג בחשבון הזה</h1><p>לא מצאנו קטלוג שמשויך לחשבון. רוצים אתר משלכם? <a href="/catalog/new/">פותחים כאן</a>. לשאר העסקים כתבו לנו ונסדר: <a href="mailto:info@shchuna.co.il">info@shchuna.co.il</a></p>');
        if (list.length === 1) return openCatalog(list[0]);
        gate('<h1>איזה קטלוג לנהל?</h1><div class="pick">' + list.map(function (c, i) { return '<button type="button" data-pick="' + i + '">' + esc(c.title) + '</button>'; }).join('') + '</div>');
        $('gate').querySelectorAll('[data-pick]').forEach(function (b) { b.addEventListener('click', function () { openCatalog(list[Number(b.dataset.pick)]); }); });
      });
    }).catch(function () { booting = false; gate('<h1>לא הצלחנו לטעון</h1><p>בדקו את החיבור לאינטרנט ונסו לרענן את העמוד.</p>'); });
  }
  function findCatalogs() {
    var slug = (new URLSearchParams(location.search).get('c') || '').toLowerCase();
    if (slug) {
      return sb.from('bizcat_catalogs').select('*').eq('slug', slug).maybeSingle().then(function (r) {
        var c = ok(r); if (!c) return [];
        return sb.rpc('bizcat_can_edit', { p_catalog_id: c.id }).then(function (p) { return ok(p) === true ? [c] : []; });
      });
    }
    return Promise.all([
      sb.from('businesses').select('id').eq('user_id', user.id).eq('is_locked', true).eq('is_active', true),
      sb.from('professionals').select('id').eq('user_id', user.id).eq('is_active', true),
      sb.from('bizcat_members').select('catalog_id').eq('user_id', user.id).eq('role', 'manager')   /* מנהל במשרד שאינו בעל העסק */
    ]).then(function (rs) {
      var ids = [user.id].concat(ok(rs[0]).concat(ok(rs[1])).map(function (x) { return x.id; }));   /* user.id: קטלוג עצמאי ששייך לחשבון */
      var mine = (rs[2].error ? [] : rs[2].data || []).map(function (x) { return x.catalog_id; });
      return Promise.all([
        ids.length ? sb.from('bizcat_catalogs').select('*').in('entity_id', ids).order('created_at', { ascending: true }).then(ok) : [],
        mine.length ? sb.from('bizcat_catalogs').select('*').in('id', mine).then(ok) : []
      ]).then(function (ls) {
        var out = ls[0].slice();
        ls[1].forEach(function (c) { if (!out.some(function (x) { return x.id === c.id; })) out.push(c); });
        return out;
      });
    });
  }
  function loadProps() {
    if (C.is_demo) return fetch('/catalog/' + encodeURIComponent(C.slug) + '/data.json').then(function (r) { return r.json(); }).then(function (j) { props = { sale: j.sale || [], rent: j.rent || [] }; }, function () { props = { sale: [], rent: [] }; });   /* הדגמה: נכסים לדוגמה מקובץ באתר */
    return sb.rpc('bizcat_properties', { p_slug: C.slug }).then(function (r) { var j = ok(r) || {}; props = { sale: j.sale || [], rent: j.rent || [] }; });
  }
  function loadTeam() {
    return sb.from('bizcat_members').select('*').eq('catalog_id', C.id).then(function (r) {
      team = (r.error ? [] : r.data || []).sort(function (a, b) { return ((b.role === 'manager') - (a.role === 'manager')) || bySort(a, b); });
    });
  }
  function memberOf(id) { for (var i = 0; i < team.length; i++) if (team[i].id === id) return team[i]; return null; }
  function joinUrl() { return 'https://shchuna.co.il/catalog/join/?c=' + encodeURIComponent(C.slug) + '&k=' + joinCode; }
  function loadJoinCode() { return sb.rpc('bizcat_join_code', { p_catalog_id: C.id }).then(function (r) { joinCode = ok(r) || ''; }); }
  function rotateJoin() {
    sb.rpc('bizcat_rotate_join_code', { p_catalog_id: C.id }).then(function (r) { joinCode = ok(r) || ''; state.arm = null; render(); toast('הקישור הוחלף. הקישור הקודם כבר לא פעיל.'); }).catch(fail);
  }
  function removeMember(id) {
    sb.rpc('bizcat_remove_member', { p_member_id: id }).then(function (r) {
      ok(r); state.arm = null;
      return Promise.all([loadTeam(), loadProps()]);
    }).then(function () { render(); toast('הסוכן הוסר מהצוות'); }).catch(fail);
  }
  function viewTeam() {
    var all = props.sale.concat(props.rent);
    var msg = 'הצטרפות לצוות של ' + C.title + ' בשכונה:\n' + joinUrl();
    return (state.err ? '<p class="ferr" role="alert">' + esc(state.err) + '</p>' : '') +
      '<div class="aform"><h2>צירוף סוכן למשרד</h2>' +
      '<p class="info" style="margin:0">שולחים לסוכן את הקישור. הוא נכנס עם החשבון שלו בשכונה, מאשר את השם שיוצג, ומצטרף. מאותו רגע הנכסים שהוא מפרסם בשכונה מופיעים בעמוד המשרד, עם השם והוואטסאפ שלו.</p>' +
      (joinCode ? '<label for="jLink">קישור הצטרפות</label><input id="jLink" readonly dir="ltr" value="' + esc(joinUrl()) + '">' +
        '<div class="atool"><button type="button" class="btn-sm primary" data-joincopy="1">העתקת הקישור</button>' +
        '<a class="btn-sm" href="https://wa.me/?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">שליחה בוואטסאפ</a>' +
        '<button type="button" class="btn-sm danger push" data-joinrotate="1">' + (state.arm === 'rotate' ? 'לחצו שוב כדי להחליף' : 'החלפת הקישור') + '</button></div>' +
        '<span class="hint">מי שמחזיק בקישור יכול להצטרף לצוות. אם הקישור הגיע למי שלא צריך, מחליפים אותו והקודם מפסיק לעבוד.</span>'
        : '<p class="aempty">לא הצלחנו לטעון את קישור ההצטרפות. נסו לרענן את העמוד.</p>') + '</div>' +
      '<div class="atable" style="margin-top:16px"><div class="arow ahd trow"><span>שם</span><span class="ct">תפקיד</span><span class="ct">נכסים</span><span></span></div>' +
      (team.map(function (m) {
        var n = all.filter(function (p) { return p.agent === m.id; }).length;
        return '<div class="arow trow"><span class="nm">' + esc(m.display_name) + '<br><small dir="ltr">' + esc(m.phone) + '</small></span>' +
          '<span class="ct">' + (m.role === 'manager' ? 'מנהל' : esc(m.title || 'סוכן')) + '</span><span class="ct">' + n + '</span>' +
          '<span>' + (m.role === 'agent' ? '<button type="button" class="btn-sm danger" data-memberdel="' + esc(m.id) + '">' + (state.arm === 'member:' + m.id ? 'לחצו שוב להסרה' : 'הסרה') + '</button>' : '') + '</span></div>';
      }).join('') || '<p class="aempty">עדיין אין חברי צוות. שלחו את קישור ההצטרפות לסוכנים של המשרד.</p>') + '</div>' +
      '<p class="info">הסרת סוכן מורידה את הנכסים שלו מעמוד המשרד. הנכסים עצמם נשארים אצלו בשכונה. מנהלים נקבעים על ידי שכונה: להוספה או להסרה של מנהל כתבו לנו, <a href="mailto:info@shchuna.co.il">info@shchuna.co.il</a></p>';
  }
  function openCatalog(c) {
    C = c;
    if (PROPS()) {
      /* השכונה של העסק — נדרשת לטופס הפרסום (השכונה של הנכס עצמו נקבעת לפי הרחוב) */
      return Promise.all([loadProps(), sb.from(C.entity_table === 'professionals' ? 'professionals' : 'businesses').select('community_id').eq('id', C.entity_id).maybeSingle(), loadTeam(), loadJoinCode().catch(function () { joinCode = ''; })]).then(function (rs) {
        propCid = (ok(rs[1]) || {}).community_id || '';
        $('gate').hidden = true; $('adminView').hidden = false; render();
      });
    }
    return Promise.all([
      sb.from('bizcat_categories').select('*').eq('catalog_id', C.id),
      sb.from('bizcat_items').select('*').eq('catalog_id', C.id),
      sb.from('bizcat_images').select('*').eq('catalog_id', C.id),
      ORD() ? sb.from('bizcat_orders').select('*').eq('catalog_id', C.id).order('event_date', { ascending: true }) : CORD() ? cartOrdersQ() : Promise.resolve({ data: [] }),
      loadMenus()
    ]).then(function (rs) {
      cats = ok(rs[0]).sort(bySort); items = ok(rs[1]); images = ok(rs[2]); orders = rs[3].error ? [] : rs[3].data || [];
      $('gate').hidden = true; $('adminView').hidden = false;
      render();
      if (/[?&]new=1/.test(location.search)) { toast('הקטלוג נפתח ✓ עדכנו מחירים ומחקו פריטים שלא מתאימים'); try { history.replaceState(null, '', location.pathname + '?c=' + encodeURIComponent(C.slug)); } catch (e) {} }
    });
  }

  /* ── מסלול ניהול הזמנות (קייטרינג): נקבע מהשרת ── */
  function ORD() { return !!(C && C.event_form && C.orders_managed); }
  /* ── ניהול הזמנות לקטלוג משקל / מוצרים (ירקן, קצב, חנות): טבלה bizcat_cart_orders. אותו מערך orders ואותה לשונית ── */
  function CORD() { return !!(C && C.orders_managed && !C.event_form && (KIND() === 'weight' || KIND() === 'products')); }
  function cartOrdersQ() { return sb.from('bizcat_cart_orders').select('*').eq('catalog_id', C.id).order('created_at', { ascending: false }).limit(300); }

  /* ── לשונית תפריטים (קייטרינג, event_form): תפריט = מחיר לסועד + קטגוריות עם מכסה ("כמה כלולים") + תוספות לסועד.
     תפריט שבת: שלוש סעודות; שם ריק = הסעודה לא מופיעה. הטבלאות bizcat_menus / _sections / _extras ── */
  var menus = [], msecs = [], mextras = [], MENUS_OK = false;
  var MEAL_DEF = ['ליל שבת', 'סעודה שנייה', 'סעודה שלישית'];
  // קייטרינג עם תפריטים: מחיר לסועד בתפריט, בלי מחיר למנה (אוכל מוכן לפי כמות — אפשרות נפרדת, בעתיד)
  function NOPRICE() { return MENUS_ON() && menus.length > 0; }
  function MENUS_ON() { return !!(C && C.event_form && MENUS_OK); }
  function loadMenus() {
    MENUS_OK = false; menus = []; msecs = []; mextras = [];
    if (!C.event_form) return Promise.resolve();
    return Promise.all([sb.from('bizcat_menus').select('*').eq('catalog_id', C.id), sb.from('bizcat_menu_sections').select('*').eq('catalog_id', C.id), sb.from('bizcat_menu_extras').select('*').eq('catalog_id', C.id)])
      .then(function (rs) {
        if (rs.some(function (r) { return r.error; })) return;   // לפני העדכון במסד — הלשונית לא מופיעה
        menus = rs[0].data.sort(bySort); msecs = rs[1].data; mextras = rs[2].data; MENUS_OK = true;
      }).catch(function () {});
  }
  function menuOf(id) { return menus.filter(function (m) { return m.id === id; })[0] || null; }
  function secsOf(m, meal) { return msecs.filter(function (x) { return x.menu_id === m.id && (meal == null || x.meal === meal); }).sort(bySort); }
  function extrasOf(m) { return mextras.filter(function (x) { return x.menu_id === m.id; }).sort(bySort); }
  function itemName(id) { var i = items.filter(function (x) { return x.id === id; })[0]; return i ? i.name : '(מנה שנמחקה)'; }
  function mealNames(m) { var a = Array.isArray(m.meal_names) ? m.meal_names : MEAL_DEF; return [0, 1, 2].map(function (i) { return a[i] == null ? MEAL_DEF[i] : String(a[i]); }); }
  function viewMenus() {
    if (state.menuEdit || state.menuEditNew) return viewMenu();
    return (state.err ? '<p class="ferr" role="alert">' + esc(state.err) + '</p>' : '') +
      '<div class="atool"><button type="button" class="btn-sm primary" data-mnew="event">+ תפריט אירוע</button><button type="button" class="btn-sm primary" data-mnew="shabbat">+ תפריט שבת</button></div>' +
      '<p class="info">לכל תפריט מחיר לסועד, ובו קובעים מאילו קטגוריות בוחרים וכמה מנות כלולות. הלקוח יכול לבחור יותר — הוא יקבל הערה, וזה יסומן לכם בהזמנה. ' +
      'המנות עצמן נשארות בלשונית "פריטים", ואותה מנה יכולה להופיע בכמה תפריטים.</p>' +
      '<div class="clist">' + (menus.length ? menus.map(function (m) {
        var sum = secsOf(m).filter(function (x) { return x.included; }).slice(0, 5).map(function (x) { var c = catOf(x.category_id); return x.included + ' ' + (c ? c.name : ''); }).join(' · ');
        return '<div class="crow mrow"><span class="cn"><b>' + esc(m.name) + '</b> <span class="mtag' + (m.kind === 'shabbat' ? ' sh' : '') + '">' + (m.kind === 'shabbat' ? 'שבת' : 'אירוע') + '</span>' +
          (m.is_hidden ? ' <span class="mtag off">מוסתר</span>' : '') + '<br><small>' + (m.price_per_guest != null ? money(m.price_per_guest) + ' לסועד' : 'בלי מחיר') + (sum ? ' · ' + esc(sum) : ' · עוד לא נבחרו קטגוריות') + '</small></span>' +
          '<span class="cacts"><button type="button" class="mini" data-medit="' + m.id + '">עריכה</button>' +
          '<button type="button" class="mini" data-mhide="' + m.id + '">' + (m.is_hidden ? 'הצגה' : 'הסתרה') + '</button>' +
          '<button type="button" class="mini danger" data-mdel="' + m.id + '">' + (state.arm === 'menu:' + m.id ? 'למחוק? לחצו שוב' : 'מחיקה') + '</button></span></div>';
      }).join('') : '<p class="aempty">עדיין אין תפריטים. בלי תפריטים, הלקוחות בוחרים מנות מהרשימה הרגילה.</p>') + '</div>';
  }
  /* עריכת תפריט: פרטים + טבלת קטגוריות (שורה לכל קטגוריה בקטלוג) — שמירה אחת לכל הטופס.
     אירוע: בתפריט / כמה כלולות / חלוקת מנות. שבת: עמודה לכל סעודה; ריק או 0 = לא בסעודה הזו */
  function gridMeals(kind, names) { return kind === 'shabbat' ? [1, 2, 3].filter(function (n) { return String(names[n - 1] || '').trim(); }) : [0]; }
  function readMenuForm() {   // מה שכתוב עכשיו בטופס — כדי לא לאבד שינויים כשהמסך מצויר מחדש
    if (!$('menuForm')) return null;
    var d = { name: $('mName').value, price: $('mPrice').value, min: $('mMin').value, desc: $('mDesc').value, meals: null, cells: {} };
    if ($('mMeal0')) d.meals = [0, 1, 2].map(function (i) { return $('mMeal' + i).value; });
    document.querySelectorAll('[data-gn]').forEach(function (el) {
      var k = el.dataset.gn, on = $('gin_' + k), sp = $('gs_' + k);
      d.cells[k] = { on: on ? on.checked : null, n: el.value, split: sp ? sp.checked : false };
    });
    return d;
  }
  function viewMenu() {
    var m = menuOf(state.menuEdit) || null, isNew = !m, kind = m ? m.kind : state.menuNewKind, dv = state.menuDraft;
    var names = dv && dv.meals ? dv.meals : m ? mealNames(m) : MEAL_DEF;
    function val(k, fb) { return dv ? dv[k] : fb; }
    var h = (state.err ? '<p class="ferr" role="alert">' + esc(state.err) + '</p>' : '') +
      '<div class="atool"><button type="button" class="btn-sm" data-mback="1">→ כל התפריטים</button></div>' +
      '<form class="aform" id="menuForm" novalidate><h2>' + (isNew ? (kind === 'shabbat' ? 'תפריט שבת חדש' : 'תפריט אירוע חדש') : esc(m.name)) + '</h2>' +
      '<label for="mName">שם התפריט *</label><input id="mName" maxlength="60" required value="' + esc(val('name', m ? m.name : '')) + '" placeholder="' + (kind === 'shabbat' ? 'למשל: תפריט שבת' : 'למשל: מנה עיקרית') + '">' +
      '<div class="orow2"><div><label for="mPrice">מחיר לסועד (₪)</label><input id="mPrice" inputmode="decimal" dir="ltr" value="' + esc(val('price', m && m.price_per_guest != null ? m.price_per_guest : '')) + '"></div>' +
      '<div><label for="mMin">מינימום סועדים</label><input id="mMin" inputmode="numeric" dir="ltr" value="' + esc(val('min', m && m.min_guests != null ? m.min_guests : '')) + '" placeholder="לא חובה"></div></div>' +
      '<label for="mDesc">מה כולל</label><textarea id="mDesc" rows="2" maxlength="500" placeholder="למשל: סלטים, מנה עיקרית ותוספות. כולל לחמניות.">' + esc(val('desc', m && m.description || '')) + '</textarea>' +
      (kind === 'shabbat' ? '<span class="flabel">שמות הסעודות</span><p class="hint">סעודה עם שם ריק לא תופיע בתפריט. אחרי שינוי שם לחצו שמירה.</p><div class="mmeals">' + [0, 1, 2].map(function (i) {
        return '<label class="sr" for="mMeal' + i + '">שם סעודה ' + (i + 1) + '</label><input id="mMeal' + i + '" maxlength="40" value="' + esc(names[i]) + '" placeholder="סעודה ' + (i + 1) + ' (כבויה)">';
      }).join('') + '</div>' : '');
    // טבלת הקטגוריות
    var meals = gridMeals(kind, names), secs = m ? secsOf(m) : [];
    function sec(meal, cid) { return secs.filter(function (x) { return x.meal === meal && x.category_id === cid; })[0]; }
    h += '<h3 class="gridh" id="gridH">' + (kind === 'shabbat' ? 'מה בכל סעודה' : 'קטגוריות בתפריט') + '</h3>' +
      '<p class="hint">' + (kind === 'shabbat' ? 'בכל סעודה: כמה מנות כלולות מכל קטגוריה. ריק = לא בסעודה הזו.' : 'סמנו את הקטגוריות שבתפריט, וכמה מנות כלולות מכל אחת.') +
      ' "חלוקת מנות" מתאימה לראשונות ולעיקריות: הלקוח כותב כמה מנות מכל סוג, לפי מספר הסועדים.</p>';
    if (!cats.length) h += '<p class="aempty">אין עדיין קטגוריות. מוסיפים אותן בלשונית "קטגוריות".</p>';
    else if (!meals.length) h += '<p class="aempty">כל הסעודות כבויות. כתבו שם לפחות לסעודה אחת.</p>';
    else {
      h += '<div class="gwrap"><table class="mgrid' + (kind === 'shabbat' ? ' sh' : '') + '" aria-labelledby="gridH"><thead><tr><th scope="col">קטגוריה</th>' +
        (kind === 'shabbat' ? meals.map(function (n) { return '<th scope="col">' + esc(names[n - 1]) + '</th>'; }).join('')
          : '<th scope="col">בתפריט</th><th scope="col">כמה כלולות</th><th scope="col">חלוקת מנות</th>') + '</tr></thead><tbody>' +
        cats.map(function (c) {
          var row = '<tr><th scope="row">' + esc(c.name) + '</th>';
          meals.forEach(function (meal) {
            var k = meal + '_' + c.id, s = sec(meal, c.id), d = dv && dv.cells[k];
            var n = d ? d.n : s ? String(s.included) : '', sp = d ? d.split : s ? s.split : false, on = d && d.on != null ? d.on : !!s;
            var lbl = esc(c.name) + (meal ? ', ' + esc(names[meal - 1]) : '');
            if (kind === 'shabbat') {
              row += '<td data-l="' + esc(names[meal - 1]) + '"><div class="gcell"><input id="g_' + k + '" data-gn="' + k + '" type="number" inputmode="numeric" min="0" max="50" value="' + esc(n) + '" placeholder="–" aria-label="כמה מנות כלולות: ' + lbl + '">' +
                '<label class="chk gsp"><input type="checkbox" id="gs_' + k + '"' + (sp ? ' checked' : '') + '> <span>חלוקה<span class="sr">: ' + lbl + '</span></span></label></div></td>';
            } else {
              row += '<td data-l="בתפריט"><input type="checkbox" class="gon" id="gin_' + k + '" data-gon="' + k + '"' + (on ? ' checked' : '') + ' aria-label="בתפריט: ' + lbl + '"></td>' +
                '<td data-l="כמה כלולות"><input id="g_' + k + '" data-gn="' + k + '" type="number" inputmode="numeric" min="0" max="50" value="' + esc(n) + '" placeholder="–" aria-label="כמה כלולות: ' + lbl + '"></td>' +
                '<td data-l="חלוקת מנות"><input type="checkbox" id="gs_' + k + '"' + (sp ? ' checked' : '') + ' aria-label="חלוקת מנות: ' + lbl + '"></td>';
            }
          });
          return row + '</tr>';
        }).join('') + '</tbody></table></div>';
    }
    h += '<div class="atool"><button type="submit" class="btn-sm primary"' + (state.busy ? ' disabled' : '') + '>' + (state.busy ? 'שומרים…' : isNew ? 'יצירת התפריט' : 'שמירת התפריט') + '</button>' +
      (state.saved ? '<span class="saved" role="status">' + esc(state.saved) + '</span>' : '') + '</div></form>';
    var ex = isNew ? (state.newExtras || []) : extrasOf(m);   // בתפריט חדש — נשמרות יחד עם התפריט
    h += '<section class="aform"><h2>תוספות בתשלום</h2><p class="hint">תוספת לכל סועד (כלים, מלצרים), או שדרוג של מנה מסוימת — מחושב לפי מספר המנות שהלקוח בחר ממנה.</p>' +
      (ex.length ? '<ul class="oitems">' + ex.map(function (x) {
        return '<li><span>' + esc(x.name) + (x.item_id ? ' <small>· שדרוג: ' + esc(itemName(x.item_id)) + '</small>' : '') + '</span><small>' + money(x.price_per_guest) + (x.item_id ? ' למנה' : ' לסועד') + '</small>' +
          '<button type="button" class="mini danger" data-xdel="' + x.id + '" aria-label="מחיקה: ' + esc(x.name) + '">מחיקה</button></li>';
      }).join('') + '</ul>' : '') +
      '<form class="cadd" id="extraForm"><label for="xName">תוספת חדשה</label><input id="xName" maxlength="60" placeholder="למשל: מלצרים">' +
      '<label for="xPrice" class="sr">מחיר (₪)</label><input id="xPrice" inputmode="decimal" dir="ltr" placeholder="₪" aria-label="מחיר בשקלים">' +
      '<label for="xItem" class="sr">על מה</label><select id="xItem"><option value="">לכל סועד</option>' + items.map(function (i) { return '<option value="' + i.id + '">שדרוג: ' + esc(i.name) + '</option>'; }).join('') + '</select>' +
      '<button type="submit" class="btn-sm primary">הוספה</button></form>' +
      (isNew && ex.length ? '<p class="hint">התוספות יישמרו כשלוחצים "יצירת התפריט".</p>' : '') + '</section>';
    return h;
  }
  function menuErr(e) { state.busy = false; state.err = 'השמירה לא הצליחה. נסו שוב.'; render(); }
  function saveMenu() {
    var d = readMenuForm(), m = menuOf(state.menuEdit), kind = m ? m.kind : state.menuNewKind;
    state.menuDraft = d;
    var name = d.name.trim(), price = num(d.price), min = num(d.min);
    function bad(msg, focus) { state.err = msg; render(); var f = $(focus); if (f) f.focus(); }
    if (name.length < 2) return bad('שם התפריט: לפחות 2 תווים', 'mName');
    if (d.price.trim() && price == null) return bad('מחיר לסועד: מספר בלבד', 'mPrice');
    if (d.min.trim() && (min == null || min < 1 || Math.round(min) !== min)) return bad('מינימום סועדים: מספר שלם', 'mMin');
    // הטבלה → רשימת קטגוריות רצויה
    var want = [], badKey = null, meals = gridMeals(kind, d.meals || (m ? mealNames(m) : MEAL_DEF));
    Object.keys(d.cells).forEach(function (k) {
      var c = d.cells[k], meal = +k.split('_')[0], cid = k.slice(k.indexOf('_') + 1), raw = String(c.n).trim(), n = raw === '' ? null : num(raw);
      if (meals.indexOf(meal) < 0) return;
      if (raw !== '' && (n == null || n > 50 || Math.round(n) !== n)) { badKey = badKey || k; return; }
      var on = kind === 'shabbat' ? n != null && n > 0 : c.on;
      if (!on) return;
      var cat = catOf(cid);
      want.push({ meal: meal, category_id: cid, included: n == null ? 1 : n, split: !!c.split, sort_order: cat ? cat.sort_order || 0 : 0 });
    });
    if (badKey) return bad('כמה כלולות: מספר שלם בין 0 ל-50', 'g_' + badKey);
    var row = { name: name, price_per_guest: price, min_guests: min, description: d.desc.trim() || null, updated_at: new Date().toISOString() };
    if (kind === 'shabbat' && d.meals) row.meal_names = d.meals.map(function (s) { return s.trim(); });
    state.err = ''; state.busy = true; render();
    var q = m ? sb.from('bizcat_menus').update(row).eq('id', m.id).select('*').single()
      : sb.from('bizcat_menus').insert(Object.assign(row, { catalog_id: C.id, kind: kind, sort_order: nextOrder(menus) })).select('*').single();
    q.then(function (r) {
      var saved = ok(r); menus = menus.filter(function (x) { return x.id !== saved.id; }).concat([saved]).sort(bySort);
      var have = msecs.filter(function (x) { return x.menu_id === saved.id; }), ops = [];
      have.forEach(function (s) {   // מה שהוסר מהטבלה (או בסעודה שכובתה) — נמחק
        var w = want.filter(function (x) { return x.meal === s.meal && x.category_id === s.category_id; })[0];
        if (!w) ops.push(sb.from('bizcat_menu_sections').delete().eq('id', s.id).then(function (r2) { ok(r2); msecs = msecs.filter(function (x) { return x.id !== s.id; }); }));
        else if (w.included !== s.included || w.split !== s.split || w.sort_order !== s.sort_order) {
          var patch = { included: w.included, split: w.split, sort_order: w.sort_order };
          ops.push(sb.from('bizcat_menu_sections').update(patch).eq('id', s.id).then(function (r2) { ok(r2); Object.assign(s, patch); }));
        }
      });
      want.forEach(function (w) {
        if (have.some(function (s) { return s.meal === w.meal && s.category_id === w.category_id; })) return;
        ops.push(sb.from('bizcat_menu_sections').insert(Object.assign({ catalog_id: C.id, menu_id: saved.id }, w)).select('*').single().then(function (r2) { msecs.push(ok(r2)); }));
      });
      if (!m) (state.newExtras || []).forEach(function (x, n) {
        ops.push(sb.from('bizcat_menu_extras').insert({ catalog_id: C.id, menu_id: saved.id, name: x.name, price_per_guest: x.price_per_guest, item_id: x.item_id, sort_order: (n + 1) * 10 }).select('*').single().then(function (r2) { mextras.push(ok(r2)); }));
      });
      return Promise.all(ops).then(function () {
        state.newExtras = []; state.busy = false; state.menuDraft = null; state.menuEdit = saved.id; state.menuEditNew = false; state.saved = 'נשמר ✓'; render();
      });
    }).catch(menuErr);
  }
  function addExtra() {
    var m = menuOf(state.menuEdit), name = $('xName').value.trim(), price = num($('xPrice').value), item = $('xItem').value || null;
    state.menuDraft = readMenuForm();
    if (name.length < 2) { state.err = 'שם התוספת: לפחות 2 תווים'; render(); return $('xName').focus(); }
    if (price == null) { state.err = 'מחיר התוספת: מספר בלבד'; render(); return $('xPrice').focus(); }
    if (!m) {   // תפריט שעוד לא נוצר
      state.newExtras = (state.newExtras || []).concat([{ id: 'new' + Date.now(), name: name, price_per_guest: price, item_id: item }]);
      state.err = ''; render(); return $('xName').focus();
    }
    sb.from('bizcat_menu_extras').insert({ catalog_id: C.id, menu_id: m.id, name: name, price_per_guest: price, item_id: item, sort_order: nextOrder(extrasOf(m)) }).select('*').single()
      .then(function (r) { mextras.push(ok(r)); state.err = ''; render(); $('xName').focus(); }).catch(menuErr);
  }
  function menuClick(d) {
    if (d.mnew) { state.menuDraft = null; state.newExtras = []; state.menuEdit = null; state.menuNewKind = d.mnew; state.menuEditNew = true; state.err = ''; state.saved = ''; render(); $('mName').focus(); return true; }
    if (d.medit) { state.menuDraft = null; state.newExtras = []; state.menuEdit = d.medit; state.menuEditNew = false; state.err = ''; state.saved = ''; render(); window.scrollTo(0, 0); return true; }
    if (d.mback) { state.menuDraft = null; state.newExtras = []; state.menuEdit = null; state.menuEditNew = false; state.err = ''; state.saved = ''; render(); return true; }
    if (d.mhide) { var mh = menuOf(d.mhide); sb.from('bizcat_menus').update({ is_hidden: !mh.is_hidden }).eq('id', mh.id).then(function (r) { ok(r); mh.is_hidden = !mh.is_hidden; render(); }).catch(menuErr); return true; }
    if (d.mdel) { arm('menu:' + d.mdel, function () { sb.from('bizcat_menus').delete().eq('id', d.mdel).then(function (r) { ok(r); menus = menus.filter(function (x) { return x.id !== d.mdel; }); msecs = msecs.filter(function (x) { return x.menu_id !== d.mdel; }); mextras = mextras.filter(function (x) { return x.menu_id !== d.mdel; }); state.arm = null; render(); toast('התפריט נמחק'); }).catch(menuErr); }); return true; }
    if (d.xdel && /^new/.test(d.xdel)) { state.menuDraft = readMenuForm(); state.newExtras = state.newExtras.filter(function (x) { return x.id !== d.xdel; }); render(); return true; }
    if (d.xdel) { state.menuDraft = readMenuForm(); sb.from('bizcat_menu_extras').delete().eq('id', d.xdel).then(function (r) { ok(r); mextras = mextras.filter(function (x) { return x.id !== d.xdel; }); render(); }).catch(menuErr); return true; }
    return false;
  }

  /* ── הזמנה לפי תפריט: מה הלקוח בחר, חריגות וחלוקה ── */
  function orderMenuHtml(o) {
    var m = o.menu; if (!m) return '';
    var lastMeal = -1, h = '<h3>תפריט: ' + esc(m.name) + (m.price_per_guest != null ? ' · ' + money(m.price_per_guest) + ' לסועד' : '') + '</h3>';
    if (m.min_guests && o.guests < m.min_guests) h += '<p class="owarn">⚠ ' + o.guests + ' סועדים — פחות מהמינימום (' + m.min_guests + ')</p>';
    (m.sections || []).forEach(function (s) {
      var nCh = (s.chosen || []).length;
      if (!nCh && !s.included) return;
      if (s.meal && s.meal !== lastMeal) { lastMeal = s.meal; h += '<h4 class="omeal">' + esc(s.meal_name || '') + '</h4>'; }
      h += '<div class="osec"><b>' + esc(s.category) + '</b> <small>' + s.chosen.length + (s.included ? ' מתוך ' + s.included : '') + '</small>' +
        (s.over ? ' <span class="owarn">⚠ ' + s.over + ' מעבר למכסה</span>' : '') +
        (nCh < s.included ? ' <span class="owarn">⚠ ' + (nCh ? 'חסרות ' + (s.included - nCh) : 'לא נבחר') + '</span>' : '') +
        (s.split && s.split_total !== o.guests ? ' <span class="owarn">⚠ חולקו ' + s.split_total + ' מתוך ' + o.guests + '</span>' : '') +
        (nCh ? '<ul class="oitems">' : '') + (s.chosen || []).map(function (i) { return '<li><span>' + esc(i.name) + '</span>' + (s.split ? '<small>' + (i.portions || 0) + ' מנות</small>' : '') + '</li>'; }).join('') + (nCh ? '</ul>' : '') + '</div>';
    });
    if (m.extras && m.extras.length) h += '<p class="osmall">תוספות: ' + m.extras.map(function (x) { return esc(x.name) + ' (' + money(x.price) + ' לסועד)'; }).join(', ') + '</p>';
    if (m.upgrades && m.upgrades.length) h += '<p class="osmall">שדרוגים: ' + m.upgrades.map(function (x) { return esc(x.name) + ' – ' + x.qty + ' × ' + money(x.price); }).join(', ') + '</p>';
    if (m.estimate) h += '<p class="osmall">סה"כ משוער שהלקוח ראה: <b>' + money(m.estimate) + '</b></p>';
    return h;
  }

  /* ── לשונית הזמנות (קייטרינג, event_form): הזמנות של לקוחות מחוברים עם טלפון מאומת ──
     בעל העסק כותב מחיר למנה; מספר המנות מגיע מהלקוח (אפשר לעדכן); תוספות מיוחדות מוסיף בעל העסק.
     סה"כ = מחיר למנה × מנות + תוספות; יתרה = סה"כ − שולם. החישוב כאן, בזמן ההקלדה. */
  var ST = { new: 'חדשה', done: 'טופלה', cancelled: 'בוטלה' };
  var DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  function todayYmd() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dmy(ymd) { var p = String(ymd).split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }
  function dayName(ymd) { var p = String(ymd).split('-'); return DAYS[new Date(+p[0], +p[1] - 1, +p[2]).getDay()]; }
  function money(n) { return Number(n || 0).toLocaleString('he-IL', { maximumFractionDigits: 2 }) + ' ₪'; }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[^\d.]/g, '')); return isFinite(n) ? n : null; }
  function waPhone(p) { var d = String(p || '').replace(/\D/g, ''); return d.indexOf('0') === 0 ? '972' + d.slice(1) : d; }
  function orderTotals(o) {
    var ex = (o.extras || []).reduce(function (s, x) { return s + (num(x.amount) || 0); }, 0);
    var hasPrice = num(o.price_per_portion) != null;
    var total = hasPrice ? num(o.price_per_portion) * (num(o.portions) || 0) + ex : (ex || null);
    return { extras: ex, total: total, balance: total == null ? null : total - (num(o.paid) || 0) };
  }
  function newOrders() { return orders.filter(function (o) { return o.status === 'new'; }).length; }
  function loadOrders() { if (CORD()) return cartOrdersQ().then(function (r) { orders = ok(r) || []; }); return sb.from('bizcat_orders').select('*').eq('catalog_id', C.id).order('event_date', { ascending: true }).then(function (r) { orders = ok(r) || []; }); }
  function viewOrders() {
    if (CORD()) return state.ord ? viewCartOrder() : viewCartOrders();
    if (state.ord) return viewOrder();
    var today = todayYmd(), all = state.ordAll;
    var list = orders.filter(function (o) { return all || (o.event_date >= today && o.status !== 'cancelled'); });
    return '<div class="atool"><div class="seg" role="group" aria-label="סינון הזמנות">' +
      '<button type="button" class="btn-sm' + (all ? '' : ' primary') + '" data-ordall="0">קרובות</button><button type="button" class="btn-sm' + (all ? ' primary' : '') + '" data-ordall="1">הכל</button></div>' +
      '<button type="button" class="btn-sm push" data-ordreload="1">רענון</button></div>' +
      '<p class="info">הזמנות של לקוחות שמחוברים לשכונה עם טלפון מאומת. הזמנה של לקוח לא מחובר מגיעה רק בוואטסאפ.</p>' +
      '<div class="atable">' + (list.length ? list.map(function (o) {
        var t = orderTotals(o);
        return '<button type="button" class="orow' + (o.status === 'new' ? ' isnew' : '') + '" data-ord="' + esc(o.id) + '">' +
          '<span class="odate"><b>' + dmy(o.event_date) + '</b><small>יום ' + dayName(o.event_date) + (o.event_time ? ', ' + esc(o.event_time) : '') + '</small></span>' +
          '<span class="owho"><b>' + esc(o.customer_name || 'ללא שם') + '</b><small>' + esc([o.event_type, o.guests + ' מנות', o.delivery].filter(Boolean).join(' · ')) + '</small></span>' +
          '<span class="osum">' + (t.total != null ? money(t.total) : '<small>לא תומחר</small>') + '</span>' +
          '<span class="ost st-' + o.status + '">' + ST[o.status] + '</span><span class="ono">#' + o.order_no + '</span></button>';
      }).join('') : '<p class="aempty">' + (all ? 'עדיין אין הזמנות.' : 'אין הזמנות קרובות. "הכל" מציג גם הזמנות שעברו ובוטלו.') + '</p>') + '</div>';
  }
  function viewOrder() {
    var o = orders.filter(function (x) { return x.id === state.ord; })[0];
    if (!o) { state.ord = null; return viewOrders(); }
    var d = state.ordDraft || (state.ordDraft = { status: o.status, price_per_portion: o.price_per_portion, portions: o.portions || o.guests, extras: (o.extras || []).slice(), paid: o.paid, owner_notes: o.owner_notes || '' });
    var t = orderTotals(d), ph = o.customer_phone;
    return (state.err ? '<p class="ferr" role="alert">' + esc(state.err) + '</p>' : '') +
      '<div class="atool"><button type="button" class="btn-sm" data-ordback="1">→ כל ההזמנות</button><span class="ono push">הזמנה #' + o.order_no + '</span></div>' +
      '<div class="ogrid"><section class="aform"><h2>' + esc(o.customer_name || 'ללא שם') + '</h2>' +
      '<div class="oacts"><a class="btn-sm" href="tel:' + esc(ph) + '" dir="ltr">' + esc(ph) + '</a><a class="btn-sm wa" href="https://wa.me/' + esc(waPhone(ph)) + '" target="_blank" rel="noopener">וואטסאפ</a></div>' +
      '<dl class="odl"><dt>תאריך</dt><dd>' + dmy(o.event_date) + ', יום ' + dayName(o.event_date) + (o.event_time ? ', ' + esc(o.event_time) : '') + '</dd>' +
      (o.event_type ? '<dt>סוג האירוע</dt><dd>' + esc(o.event_type) + '</dd>' : '') +
      '<dt>' + (o.menu ? 'סועדים' : 'מנות שהלקוח ביקש') + '</dt><dd>' + o.guests + '</dd><dt>' + esc(o.delivery) + '</dt><dd>' + esc(o.address || '—') + '</dd>' +
      '<dt>נשלחה</dt><dd>' + new Date(o.created_at).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) + '</dd></dl>' +
      (o.menu ? orderMenuHtml(o) : '<h3>המנות שנבחרו</h3><ul class="oitems">' + (o.items || []).map(function (i) { return '<li><span>' + esc(i.name) + '</span><small>' + (i.price == null ? 'לפי פנייה' : 'בסיס ' + money(i.price)) + '</small></li>'; }).join('') + '</ul>' ) +
      (o.customer_notes ? '<h3>הערות הלקוח</h3><p class="onote">' + esc(o.customer_notes) + '</p>' : '') + '</section>' +
      '<section class="aform"><h2>טיפול ותשלום</h2>' +
      '<label for="oSt">מצב</label><select id="oSt">' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (d.status === k ? ' selected' : '') + '>' + ST[k] + '</option>'; }).join('') + '</select>' +
      '<div class="orow2"><div><label for="oPrice">' + (o.menu ? 'מחיר לסועד' : 'מחיר למנה') + ' (₪)</label><input id="oPrice" inputmode="decimal" dir="ltr" value="' + esc(d.price_per_portion == null ? '' : d.price_per_portion) + '"></div>' +
      '<div><label for="oPort">' + (o.menu ? 'מספר סועדים' : 'מספר מנות') + '</label><input id="oPort" inputmode="numeric" dir="ltr" value="' + esc(d.portions == null ? '' : d.portions) + '"></div></div>' +
      '<span class="flabel">תוספות מיוחדות</span><div class="oextras">' + d.extras.map(function (x, i) {
        return '<div class="oex"><input data-exl="' + i + '" maxlength="60" placeholder="למשל: מלצרים" value="' + esc(x.label || '') + '"><input data-exa="' + i + '" inputmode="decimal" dir="ltr" placeholder="₪" value="' + esc(x.amount == null ? '' : x.amount) + '"><button type="button" class="btn-sm danger" data-exdel="' + i + '" aria-label="הסרת תוספת">×</button></div>';
      }).join('') + '</div>' + (d.extras.length < 20 ? '<button type="button" class="btn-sm" data-exadd="1">+ תוספת</button>' : '') +
      '<div class="otot"><div><span>סה"כ לתשלום</span><b id="oTotal">' + (t.total == null ? '—' : money(t.total)) + '</b></div>' +
      '<label for="oPaid">שולם (₪)</label><input id="oPaid" inputmode="decimal" dir="ltr" value="' + esc(d.paid == null ? '' : d.paid) + '">' +
      '<div><span>יתרה</span><b id="oBal">' + (t.balance == null ? '—' : money(t.balance)) + '</b></div></div>' +
      '<label for="oNotes">הערות שלי</label><textarea id="oNotes" rows="3" maxlength="1000">' + esc(d.owner_notes) + '</textarea>' +
      '<div class="atool"><button type="button" class="btn-sm primary" data-ordsave="1"' + (state.busy ? ' disabled' : '') + '>' + (state.busy ? 'שומרים…' : 'שמירה') + '</button>' + (state.saved ? '<span class="saved">' + esc(state.saved) + '</span>' : '') + '</div>' +
      '</section></div>';
  }
  function ordInput(e) {
    if (CORD()) return cartOrdInput(e);
    var d = state.ordDraft, id = e.target.id, ds = e.target.dataset;
    if (!d) return false;
    if (id === 'oPrice') d.price_per_portion = e.target.value; else if (id === 'oPort') d.portions = e.target.value; else if (id === 'oPaid') d.paid = e.target.value;
    else if (id === 'oNotes') d.owner_notes = e.target.value; else if (id === 'oSt') d.status = e.target.value;
    else if (ds.exl != null) d.extras[+ds.exl].label = e.target.value; else if (ds.exa != null) d.extras[+ds.exa].amount = e.target.value;
    else return false;
    var t = orderTotals(d);
    if ($('oTotal')) $('oTotal').textContent = t.total == null ? '—' : money(t.total);
    if ($('oBal')) $('oBal').textContent = t.balance == null ? '—' : money(t.balance);
    state.saved = '';
    return true;
  }
  function saveOrder(after) {
    if (CORD()) return saveCartOrder(after);
    var d = state.ordDraft, price = num(d.price_per_portion), port = num(d.portions), paid = num(d.paid);
    if (String(d.price_per_portion || '').trim() && price == null) { state.err = 'מחיר למנה: מספר בלבד'; if (after) after(false); return render(); }
    if (port != null && (port < 1 || port > 5000 || Math.round(port) !== port)) { state.err = 'מספר מנות: מספר שלם בין 1 ל-5000'; if (after) after(false); return render(); }
    var ex = d.extras.filter(function (x) { return String(x.label || '').trim() || String(x.amount || '').trim(); }).map(function (x) { return { label: String(x.label || '').trim().slice(0, 60), amount: num(x.amount) || 0 }; });
    state.err = ''; state.busy = true; render();
    sb.from('bizcat_orders').update({ status: d.status, price_per_portion: price, portions: port, extras: ex, paid: paid, owner_notes: String(d.owner_notes || '').trim() || null, updated_at: new Date().toISOString() })
      .eq('id', state.ord).select('*').single().then(function (r) {
        var row = ok(r); orders = orders.map(function (o) { return o.id === row.id ? row : o; });
        state.busy = false; state.ordDraft = null; state.saved = 'נשמר ✓'; render(); if (after) after(true);
      }).catch(function (e) { state.busy = false; if (after) after(false); fail(e); });
  }

  var CST = { new: 'חדשה', ready: 'מוכנה', done: 'נשלחה / נאספה', cancelled: 'בוטלה' };
  var CUNIT = { kg: 'ק"ג', '100g': '×100 גרם', unit: 'יח׳', pack: 'מארז' };
  function when(ts) { return new Date(ts).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function qtyLabel(l) { var q = Number(l.qty); return (q % 1 ? q.toLocaleString('he-IL', { maximumFractionDigits: 3 }) : q) + ' ' + (CUNIT[l.unit] || ''); }
  function cartTotals(o) {   // לתשלום: המחיר הסופי שבעל העסק כתב, ובלעדיו המשוער
    var fin = num(o.final_price), base = fin != null ? fin : num(o.est_total);
    return { pay: base, isFinal: fin != null, balance: base == null ? null : Math.round((base - (num(o.paid) || 0)) * 100) / 100 };
  }
  function viewCartOrders() {
    var all = state.ordAll;
    var list = orders.filter(function (o) { return all || o.status === 'new' || o.status === 'ready'; });
    return '<div class="atool"><div class="seg" role="group" aria-label="סינון הזמנות">' +
      '<button type="button" class="btn-sm' + (all ? '' : ' primary') + '" data-ordall="0">פתוחות</button><button type="button" class="btn-sm' + (all ? ' primary' : '') + '" data-ordall="1">הכל</button></div>' +
      '<button type="button" class="btn-sm push" data-ordreload="1">רענון</button></div>' +
      '<p class="info">הזמנות של לקוחות שמחוברים לשכונה עם טלפון מאומת. הזמנה של לקוח לא מחובר מגיעה רק בוואטסאפ.</p>' +
      '<div class="atable">' + (list.length ? list.map(function (o) {
        var t = cartTotals(o), n = (o.lines || []).length;
        return '<button type="button" class="orow' + (o.status === 'new' ? ' isnew' : '') + '" data-ord="' + esc(o.id) + '">' +
          '<span class="odate"><b>' + when(o.created_at) + '</b><small>' + (o.how === 'delivery' ? 'משלוח' : 'איסוף עצמי') + (o.when_text ? ' · ' + esc(o.when_text) : '') + '</small></span>' +
          '<span class="owho"><b>' + esc(o.customer_name || 'ללא שם') + '</b><small>' + n + (n === 1 ? ' מוצר' : ' מוצרים') + (o.address ? ' · ' + esc(o.address) : '') + '</small></span>' +
          '<span class="osum">' + (t.pay != null ? (t.isFinal ? '' : 'כ־') + money(t.pay) : '—') + '</span>' +
          '<span class="ost st-' + o.status + '">' + CST[o.status] + '</span><span class="ono">#' + o.order_no + '</span></button>';
      }).join('') : '<p class="aempty">' + (all ? 'עדיין אין הזמנות.' : 'אין הזמנות פתוחות. "הכל" מציג גם הזמנות שנשלחו ובוטלו.') + '</p>') + '</div>';
  }
  function viewCartOrder() {
    var o = orders.filter(function (x) { return x.id === state.ord; })[0];
    if (!o) { state.ord = null; return viewCartOrders(); }
    var d = state.ordDraft || (state.ordDraft = { status: o.status, final_price: o.final_price, paid: o.paid, owner_notes: o.owner_notes || '' });
    var t = cartTotals({ final_price: d.final_price, est_total: o.est_total, paid: d.paid }), ph = o.customer_phone, W8 = KIND() === 'weight';
    return (state.err ? '<p class="ferr" role="alert">' + esc(state.err) + '</p>' : '') +
      '<div class="atool"><button type="button" class="btn-sm" data-ordback="1">→ כל ההזמנות</button><span class="ono push">הזמנה #' + o.order_no + '</span></div>' +
      '<div class="ogrid"><section class="aform"><h2>' + esc(o.customer_name || 'ללא שם') + '</h2>' +
      '<div class="oacts"><a class="btn-sm" href="tel:' + esc(ph) + '" dir="ltr">' + esc(ph) + '</a><a class="btn-sm wa" href="https://wa.me/' + esc(waPhone(ph)) + '" target="_blank" rel="noopener">וואטסאפ</a></div>' +
      '<dl class="odl"><dt>אופן קבלה</dt><dd>' + (o.how === 'delivery' ? 'משלוח' : 'איסוף עצמי') + '</dd>' +
      (o.how === 'delivery' ? '<dt>כתובת</dt><dd>' + esc(o.address || '—') + '</dd>' : '') +
      (o.when_text ? '<dt>מתי נוח</dt><dd>' + esc(o.when_text) + '</dd>' : '') +
      '<dt>נשלחה</dt><dd>' + when(o.created_at) + '</dd></dl>' +
      '<h3>המוצרים</h3><div class="clines" role="table" aria-label="המוצרים בהזמנה"><div class="cl hd" role="row"><span role="columnheader">מוצר</span><span role="columnheader">כמות</span><span role="columnheader">מחיר</span><span role="columnheader">סה"כ' + (W8 ? ' משוער' : '') + '</span></div>' +
      (o.lines || []).map(function (l) {
        return '<div class="cl" role="row"><span role="cell"><b>' + esc(l.name) + '</b>' + (l.note ? '<small>' + esc(l.note) + '</small>' : '') + '</span>' +
          '<span role="cell">' + esc(qtyLabel(l)) + '</span><span role="cell">' + (l.price == null ? 'לפי פנייה' : money(l.price)) + '</span>' +
          '<span role="cell">' + (l.total == null ? '—' : money(l.total)) + '</span></div>';
      }).join('') + '</div>' +
      '<dl class="odl osums"><dt>מוצרים</dt><dd>' + money(o.subtotal) + '</dd>' + (o.how === 'delivery' ? '<dt>משלוח</dt><dd>' + (num(o.delivery_fee) ? money(o.delivery_fee) : 'חינם') + '</dd>' : '') +
      '<dt>סה"כ' + (W8 ? ' משוער' : '') + '</dt><dd><b>' + money(o.est_total) + '</b></dd></dl>' +
      (o.customer_notes ? '<h3>הערות הלקוח</h3><p class="onote">' + esc(o.customer_notes) + '</p>' : '') + '</section>' +
      '<section class="aform"><h2>טיפול ותשלום</h2>' +
      '<p class="lbl" id="oStL">מצב</p><div class="cstb" role="group" aria-labelledby="oStL">' + Object.keys(CST).map(function (k) { return '<button type="button" class="cst st-' + k + (d.status === k ? ' on' : '') + '" data-cst="' + k + '" aria-pressed="' + (d.status === k) + '">' + CST[k] + '</button>'; }).join('') + '</div>' +
      '<label for="oFinal">מחיר סופי (₪)' + (W8 ? ' <small>אחרי שקילה</small>' : '') + '</label><input id="oFinal" inputmode="decimal" dir="ltr" placeholder="' + esc(String(o.est_total)) + '" value="' + esc(d.final_price == null ? '' : d.final_price) + '">' +
      '<div class="otot"><div><span>לתשלום</span><b id="oTotal">' + (t.pay == null ? '—' : money(t.pay)) + '</b></div>' +
      '<label for="oPaid">שולם (₪)</label><input id="oPaid" inputmode="decimal" dir="ltr" value="' + esc(d.paid == null ? '' : d.paid) + '">' +
      '<div><span>יתרה</span><b id="oBal">' + (t.balance == null ? '—' : money(t.balance)) + '</b></div></div>' +
      '<label for="oNotes">הערות שלי</label><textarea id="oNotes" rows="3" maxlength="1000">' + esc(d.owner_notes) + '</textarea>' +
      '<div class="atool"><button type="button" class="btn-sm primary" data-ordsave="1"' + (state.busy ? ' disabled' : '') + '>' + (state.busy ? 'שומרים…' : 'שמירה') + '</button>' + (state.saved ? '<span class="saved" role="status">' + esc(state.saved) + '</span>' : '') + '</div>' +
      '</section></div>';
  }
  function cartOrdInput(e) {
    var d = state.ordDraft, id = e.target.id;
    if (!d) return false;
    if (id === 'oFinal') d.final_price = e.target.value; else if (id === 'oPaid') d.paid = e.target.value;
    else if (id === 'oNotes') d.owner_notes = e.target.value; else if (id === 'oSt') d.status = e.target.value;
    else return false;
    var o = orders.filter(function (x) { return x.id === state.ord; })[0], t = cartTotals({ final_price: d.final_price, est_total: o && o.est_total, paid: d.paid });
    if ($('oTotal')) $('oTotal').textContent = t.pay == null ? '—' : money(t.pay);
    if ($('oBal')) $('oBal').textContent = t.balance == null ? '—' : money(t.balance);
    state.saved = '';
    return true;
  }
  function saveCartOrder(after) {
    var d = state.ordDraft, fin = num(d.final_price), paid = num(d.paid);
    if (String(d.final_price || '').trim() && fin == null) { state.err = 'מחיר סופי: מספר בלבד'; if (after) after(false); return render(); }
    if (String(d.paid || '').trim() && paid == null) { state.err = 'שולם: מספר בלבד'; if (after) after(false); return render(); }
    state.err = ''; state.busy = true; render();
    sb.from('bizcat_cart_orders').update({ status: d.status, final_price: fin, paid: paid, owner_notes: String(d.owner_notes || '').trim() || null, updated_at: new Date().toISOString() })
      .eq('id', state.ord).select('*').single().then(function (r) {
        var row = ok(r); orders = orders.map(function (o) { return o.id === row.id ? row : o; });
        state.busy = false; state.ordDraft = null; state.saved = 'נשמר ✓'; render(); if (after) after(true);
      }).catch(function (e) { state.busy = false; if (after) after(false); fail(e); });
  }

  /* ── הודעה ללקוח כשמשנים מצב הזמנה ──
     לחיצה על "מוכנה", "נשלחה / נאספה" או "בוטלה" (באירועים: "טופלה" או "בוטלה") פותחת חלון עם נוסח שאפשר לערוך.
     "לשלוח בוואטסאפ" שומר ופותח וואטסאפ אל הלקוח עם ההודעה; "לא לשלוח" רק שומר; "ביטול" מחזיר את המצב הקודם. */
  var MSG_ST = { ready: 1, done: 1, cancelled: 1 }, msgDlg = null;
  function firstName(n) {   // "משפחת לוי", "ר' יוסי": שתי מילים; אחרת השם הפרטי
    var w = String(n || '').trim().split(/\s+/);
    return (w.length > 1 && (/^משפ/.test(w[0]) || /['׳"״]$/.test(w[0]) || w[0].length < 2) ? w.slice(0, 2).join(' ') : w[0]) || '';
  }
  function custMsg(o, d, st) {
    var fn = firstName(o.customer_name), hi = 'שלום' + (fn ? ' ' + fn : '') + ', ', no = 'ההזמנה מספר ' + o.order_no, biz = C.title;
    if (st === 'cancelled') return hi + 'לצערנו לא נוכל לספק את ' + no + ' מ' + biz + '. מוזמנים לפנות אלינו בוואטסאפ.';
    if (CORD()) {
      var t = cartTotals({ final_price: d.final_price, est_total: o.est_total, paid: d.paid }), dl = o.how === 'delivery';
      var pay = t.pay == null ? '' : '\nסה"כ לתשלום' + (dl ? ' כולל משלוח' : '') + ': ' + (t.isFinal ? '' : 'כ־') + money(t.pay) + '.';
      if (st === 'ready') return hi + no + ' מ' + biz + (dl ? ' מוכנה ותצא אליכם בקרוב.' : ' מוכנה לאיסוף.') + pay + (dl ? '' : '\nמחכים לכם!');
      return hi + 'תודה שהזמנתם מ' + biz + '! נשמח לראות אתכם שוב.';
    }
    var tt = orderTotals(d), paid = num(d.paid);
    return hi + no + ' מ' + biz + ' מאושרת.\nתאריך: ' + dmy(o.event_date) + (o.event_time ? ', ' + o.event_time : '') +
      '\n' + (o.menu ? 'סועדים: ' : 'מנות: ') + (num(d.portions) || o.guests) +
      (tt.total != null ? '\nסה"כ: ' + money(tt.total) + (paid ? '\nשולם: ' + money(paid) + ', יתרה: ' + money(tt.balance) : '') : '') + '\nתודה!';
  }
  function setStatusUI(st) {
    document.querySelectorAll('[data-cst]').forEach(function (x) { var on = x.dataset.cst === st; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    var sel = $('oSt'); if (sel) sel.value = st;
  }
  function askMsg(st) {
    var o = orders.filter(function (x) { return x.id === state.ord; })[0], d = state.ordDraft;
    if (!o || !d) return;
    d.status = st; state.saved = ''; setStatusUI(st);
    if (!MSG_ST[st] || st === o.status || !o.customer_phone || typeof HTMLDialogElement === 'undefined') return;   // בלי חלון: נשמר בכפתור "שמירה" כמו קודם
    if (!msgDlg) { msgDlg = document.createElement('dialog'); msgDlg.className = 'msgdlg'; msgDlg.setAttribute('aria-labelledby', 'mdT'); document.body.appendChild(msgDlg); }
    var label = (CORD() ? CST : ST)[st];
    msgDlg.innerHTML = '<h2 id="mdT">לשלוח הודעה ל' + esc(o.customer_name || 'לקוח') + '?</h2>' +
      '<p class="mdsub">ההזמנה תסומן "' + esc(label) + '". אפשר לערוך את ההודעה לפני השליחה.</p>' +
      '<label for="mdTxt" class="sr">נוסח ההודעה</label><textarea id="mdTxt" rows="7" maxlength="1000" dir="rtl"></textarea>' +
      '<div class="mdacts"><button type="button" class="btn-sm primary" id="mdSend">לשלוח בוואטסאפ</button><button type="button" class="btn-sm" id="mdSkip">לא לשלוח</button><button type="button" class="btn-sm lnk" id="mdBack">ביטול</button></div>';
    $('mdTxt').value = custMsg(o, d, st);
    var done = false;
    var back = function () { if (done) return; done = true; d.status = o.status; setStatusUI(o.status); if (msgDlg.open) msgDlg.close(); };
    msgDlg.oncancel = function (e) { e.preventDefault(); back(); };
    $('mdBack').onclick = back;
    $('mdSkip').onclick = function () { done = true; msgDlg.close(); saveOrder(); };
    $('mdSend').onclick = function () {
      var txt = $('mdTxt').value.trim(), url = 'https://wa.me/' + waPhone(o.customer_phone) + (txt ? '?text=' + encodeURIComponent(txt) : '');
      done = true; msgDlg.close();
      /* החלון נפתח עכשיו, בתוך הלחיצה (אחרת חוסם החלונות עוצר אותו), והכתובת נקבעת אחרי השמירה */
      var w = null; try { w = window.open('about:blank', '_blank'); if (w) w.opener = null; } catch (er) {}
      saveOrder(function (okd) {
        if (!okd) { if (w) w.close(); return; }
        if (w) w.location.href = url; else location.href = url;
      });
    };
    msgDlg.showModal(); $('mdTxt').focus();
  }

  /* ── לשונית פריטים ── */
  function sortedItems() {
    return items.slice().sort(function (a, b) {
      var ca = catOf(a.category_id), cb = catOf(b.category_id);
      return a.category_id === b.category_id ? bySort(a, b) : bySort(ca || { sort_order: 1e9 }, cb || { sort_order: 1e9 });
    });
  }
  function viewProps() {
    var all = props.sale.map(function (p) { return { p: p, rent: false }; }).concat(props.rent.map(function (p) { return { p: p, rent: true }; }));
    var post = function (k, label) { return '<button class="btn-sm' + (k === 'broker' ? ' primary' : '') + '" type="button" data-post="' + k + '" data-c="' + esc(propCid) + '">' + label + '</button>'; };
    return '<div class="atool">' + (propCid ? post('broker', 'פרסום מהיר מטקסט') + post('sale', '+ נכס למכירה') + post('rent', '+ נכס להשכרה') : '') +
      '<button class="btn-sm push" type="button" data-reload="1">רענון הרשימה</button></div>' +
      (state.err ? '<p class="ferr" role="alert">' + esc(state.err) + '</p>' : '') +
      '<p class="info">' + (team.length ? 'הנכסים כאן הם של המשרד ושל חברי הצוות. כל אחד מפרסם עם החשבון שלו בשכונה, והנכס מופיע מיד בעמוד המשרד ובאפליקציה. עריכה והסרה של נכס: באפליקציה, בחשבון של מי שפרסם אותו.' : 'הנכסים כאן הם הנכסים שפרסמתם בשכונה עם החשבון הזה. נכס חדש מופיע מיד בעמוד שלכם ובאפליקציה. עריכה והסרה של נכס: באפליקציה, עם אותו חשבון.') + '</p>' +
      '<div class="atable"><div class="arow ahd prow"><span>תמונה</span><span>נכס</span><span class="ct">סוג</span><span>מחיר</span></div>' +
      (all.map(function (x) {
        var p = x.p, im = Array.isArray(p.images) && p.images[0];
        return '<div class="arow prow"><span class="th">' + (im ? '<img src="' + esc(im) + '" alt="" loading="lazy">' : '') + '</span>' +
          '<span class="nm">' + esc((PTYPES[p.type] || 'נכס') + (p.rooms ? ', ' + p.rooms + ' חדרים' : '')) + '<br><small>' + esc([p.address, p.hood].filter(Boolean).join(', ')) + (memberOf(p.agent) ? ' · ' + esc(memberOf(p.agent).display_name) : '') + '</small></span>' +
          '<span class="ct">' + (x.rent ? 'השכרה' : 'מכירה') + '</span>' +
          '<span class="pr">' + (p.price ? fmt(p.price) + (x.rent ? ' לחודש' : '') : 'לא צוין') + '</span></div>';
      }).join('') || '<p class="aempty">עדיין אין נכסים בחשבון הזה. לחצו "פרסום מהיר מטקסט" כדי לפרסם את הראשון.</p>') + '</div>';
  }
  /* ── עדכון מחירים בקול (מכירה במשקל ומוצרים): מקליטים → Gemini מתאים לפריטים → טבלת אישור. שום מחיר לא נשמר בלי "אישור" ── */
  var VOICE_URL = 'https://mebomrqnfnbqijiuawdh.supabase.co/functions/v1/voice-prices';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1lYm9tcnFuZm5icWlqaXVhd2RoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzkxOTc3MDEsImV4cCI6MjA1NDc3MzcwMX0.OSpzG4pnsgIiOEefWK0Z29ZHOo12bIhp0QXTdk2Hsg4';
  var VMAX = 60, vRec = null, vChunks = [], vTimer = null;
  function VOICE_ON() { return WEIGHT() || KIND() === 'products'; }
  function viewVoice() {
    var v = state.voice, h = '<section class="aform voice" aria-labelledby="vH"><h2 id="vH">עדכון מחירים בקול</h2>';
    if (v.stage !== 'result') {
      h += '<p class="hint">לוחצים על המיקרופון ואומרים שם ומחיר, למשל: "עגבניות חמש תשעים, מלפפונים שלוש תשעים, אבטיח שלוש וחצי". עד דקה. אחרי זה בודקים ומאשרים — שום מחיר לא משתנה בלי אישור.</p>' +
        recBarHTML(v) +
        '<label for="vText">או כותבים (גם הכתבה מהמקלדת עובדת)</label><textarea id="vText" rows="2" placeholder="עגבניות 5.90, מלפפונים 3.90">' + esc(v.text || '') + '</textarea>' +
        '<div class="atool"><button type="button" class="btn-sm" data-voice="text"' + (v.stage === 'busy' || v.stage === 'rec' ? ' disabled' : '') + '>זיהוי מהטקסט</button><button type="button" class="btn-sm" data-voice="close">סגירה</button></div>';
    } else {
      var r = v.res, rows = r.updates || [];
      if (r.transcript) h += '<p class="hint">נשמע: "' + esc(r.transcript) + '"</p>';
      if (!rows.length) h += '<p class="info">לא זוהו מוצרים מהקטלוג. אפשר לנסות שוב, לאט יותר ועם שמות המוצרים כמו שהם בקטלוג.</p>';
      else h += '<div class="vtable" role="table" aria-label="המחירים שזוהו"><div class="vtr hd" role="row"><span role="columnheader"><span class="sr">לעדכן</span></span><span role="columnheader">מוצר</span><span role="columnheader">מחיר נוכחי</span><span role="columnheader">מחיר חדש</span></div>' +
        rows.map(function (u, n) {
          var same = u.old_price != null && Number(u.old_price) === Number(u.price);
          return '<div class="vtr" role="row"><span role="cell"><input type="checkbox" id="vc' + n + '" data-vchk="' + n + '"' + (same || u.skip ? '' : ' checked') + ' aria-label="לעדכן: ' + esc(u.name) + '"></span>' +
            '<span role="cell"><label for="vc' + n + '"><b>' + esc(u.name) + '</b></label>' + (u.heard && u.heard !== u.name ? '<small> · נשמע: ' + esc(u.heard) + '</small>' : '') + '</span>' +
            '<span role="cell">' + (u.old_price == null ? 'לפי פנייה' : fmt(u.old_price)) + '</span>' +
            '<span role="cell"><input type="text" inputmode="decimal" dir="ltr" data-vprice="' + n + '" value="' + esc(u.price) + '" aria-label="מחיר חדש: ' + esc(u.name) + '"> ₪' + (WEIGHT() ? ' <small>' + (W_PER[u.unit] || 'ליחידה') + '</small>' : '') + (same ? ' <small>(ללא שינוי)</small>' : '') + '</span></div>';
        }).join('') + '</div>';
      if ((r.unmatched || []).length) h += '<p class="ferr" style="margin:0">לא נמצאו בקטלוג: ' + r.unmatched.map(function (x) { return esc(x.heard) + ' (' + fmt(x.price) + ')'; }).join(', ') + '. אפשר לעדכן אותם ידנית ברשימה.</p>';
      h += '<div class="atool">' + (rows.length ? '<button type="button" class="btn-sm primary" data-voice="apply"' + (v.saving ? ' disabled' : '') + '>' + (v.saving ? 'מעדכנים…' : 'אישור ועדכון המחירים המסומנים') + '</button>' : '') +
        '<button type="button" class="btn-sm" data-voice="again">הקלטה חדשה</button><button type="button" class="btn-sm" data-voice="close">סגירה</button></div>';
    }
    if (v.err) h += '<p class="ferr" role="alert" style="margin:0">' + esc(v.err) + '</p>';
    return h + '</section>';
  }
  var MIC_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 1 0-7 0v6A3.5 3.5 0 0 0 12 15Zm6.25-3.5a.75.75 0 0 0-1.5 0 4.75 4.75 0 0 1-9.5 0 .75.75 0 0 0-1.5 0 6.26 6.26 0 0 0 5.5 6.2V20H9a.75.75 0 0 0 0 1.5h6a.75.75 0 0 0 0-1.5h-2.25v-2.3a6.26 6.26 0 0 0 5.5-6.2Z"/></svg>';
  var SEND_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3.4 20.4 21 12 3.4 3.6l-.01 6.53L15 12 3.39 13.87z" transform="matrix(-1 0 0 1 24 0)"/></svg>';
  var TRASH_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Zm4 2v8h1.5v-8H10Zm3.5 0v8H15v-8h-1.5Z"/></svg>';
  function mmss(n) { return Math.floor(n / 60) + ':' + ('0' + (n % 60)).slice(-2); }
  /* כמו הודעה קולית בוואטסאפ: כפתור מיקרופון עגול → פס הקלטה (נקודה אדומה, זמן, מד קול, מחיקה, שליחה) */
  function recBarHTML(v) {
    if (v.stage === 'rec') {
      var bars = ''; for (var i = 0; i < 28; i++) bars += '<i></i>';
      return '<div class="vbar rec" role="group" aria-label="הקלטה">' +
        '<button type="button" class="vico vdel" data-voice="cancel" aria-label="מחיקת ההקלטה">' + TRASH_SVG + '</button>' +
        '<span class="vdot" aria-hidden="true"></span><span class="vtime" role="timer" aria-live="off">' + mmss(v.secs) + '</span>' +
        '<span class="vwave" aria-hidden="true">' + bars + '</span>' +
        '<span class="sr vstat" role="status">מקליטים</span>' +
        '<button type="button" class="vico vsend" data-voice="stop" aria-label="סיום ושליחה לזיהוי">' + SEND_SVG + '</button></div>';
    }
    if (v.stage === 'busy') return '<div class="vbar busy"><span class="vspin" aria-hidden="true"></span><span class="vstat" role="status">מזהים את המחירים…</span></div>';
    return '<div class="vmic"><button type="button" class="vico vgo" data-voice="rec" aria-describedby="vMicHint">' + MIC_SVG + '<span class="sr">הקלטה</span></button>' +
      '<span id="vMicHint" class="vhint">לוחצים ומדברים — עד דקה</span><span class="vstat sr" role="status"></span></div>';
  }
  var vMeter = null;
  function startMeter(stream) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), an = ac.createAnalyser(), buf;
      an.fftSize = 256; ac.createMediaStreamSource(stream).connect(an); buf = new Uint8Array(an.fftSize);
      var hist = [], raf;
      (function tick() {
        an.getByteTimeDomainData(buf); var m = 0;
        for (var i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i] - 128));
        hist.push(Math.min(1, m / 60)); if (hist.length > 28) hist.shift();
        var el = document.querySelectorAll('.vwave i');
        for (var k = 0; k < el.length; k++) { var h = hist[hist.length - el.length + k]; el[k].style.transform = 'scaleY(' + (0.15 + 0.85 * (h || 0)) + ')'; }
        raf = requestAnimationFrame(tick);
      })();
      vMeter = function () { cancelAnimationFrame(raf); try { ac.close(); } catch (e) {} vMeter = null; };
    } catch (e) {}
  }
  function voiceToken() {
    if (!IS_DEMO && sb && sb.auth && sb.auth.getSession) return sb.auth.getSession().then(function (r) { return r && r.data && r.data.session ? r.data.session.access_token : null; });
    var KEY = 'sb-mebomrqnfnbqijiuawdh-auth-token', t = null;
    try { t = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!t || !t.access_token) return Promise.resolve(null);
    if (!t.expires_at || t.expires_at * 1000 > Date.now() + 60000) return Promise.resolve(t.access_token);
    if (!t.refresh_token) return Promise.resolve(null);
    // החיבור פג — מחדשים כמו שהכניסה הרגילה עושה, ושומרים בחזרה
    return fetch('https://mebomrqnfnbqijiuawdh.supabase.co/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: ANON }, body: JSON.stringify({ refresh_token: t.refresh_token }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (n) {
        if (!n || !n.access_token) return null;
        try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, t, n, { expires_at: n.expires_at || Math.floor(Date.now() / 1000) + (n.expires_in || 3600) }))); } catch (e) {}
        return n.access_token;
      }, function () { return null; });
  }
  function voiceSend(body) {
    state.voice.stage = 'busy'; state.voice.err = ''; render();
    voiceToken().then(function (tok) {
      if (!tok) throw { msg: IS_DEMO ? 'כדי לנסות בהדגמה צריך להתחבר לשכונה (בחשבון מנהל) ואז לחזור לעמוד הזה.' : 'צריך להתחבר מחדש.' };
      body.catalog_id = C.id;
      return fetch(VOICE_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + tok }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw { code: j.error || r.status }; return j; }); });
    }).then(function (j) {
      state.voice.stage = 'result'; state.voice.res = j; render();
      var f = document.querySelector('[data-voice="apply"]') || $('vH'); if (f) f.focus();
    }).catch(function (e) {
      var m = e && e.msg || ({ forbidden: 'אין הרשאה לעדכן את הקטלוג הזה.', unauthorized: 'צריך להתחבר מחדש.', too_long: 'ההקלטה ארוכה מדי. עד דקה.', empty: 'לא נשמע כלום. נסו שוב.', timeout: 'הזיהוי לקח יותר מדי זמן. נסו הקלטה קצרה יותר.' }[e && e.code]) || 'הזיהוי לא הצליח. נסו שוב, או כתבו בתיבה.';
      state.voice.stage = 'idle'; state.voice.err = m; render();
    });
  }
  function voiceRec() {
    if (!navigator.mediaDevices || !window.MediaRecorder) { state.voice.err = 'הדפדפן לא תומך בהקלטה. אפשר לכתוב בתיבה.'; return render(); }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      vChunks = []; vRec = new MediaRecorder(stream);
      vRec.ondataavailable = function (e) { if (e.data && e.data.size) vChunks.push(e.data); };
      vRec.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); }); clearInterval(vTimer); if (vMeter) vMeter();
        if (vRec.cancelled) { state.voice.stage = 'idle'; render(); var g = document.querySelector('[data-voice="rec"]'); if (g) g.focus(); return; }
        var blob = new Blob(vChunks, { type: vRec.mimeType || 'audio/webm' });
        toWav(blob).then(function (b64) { voiceSend({ audio_base64: b64, mime: 'audio/wav' }); })
          .catch(function () { state.voice.stage = 'idle'; state.voice.err = 'לא הצלחנו לקרוא את ההקלטה. נסו שוב, או כתבו בתיבה.'; render(); });
      };
      vRec.start(); state.voice.stage = 'rec'; state.voice.secs = 0; state.voice.err = ''; render(); startMeter(stream);
      var b = document.querySelector('[data-voice="stop"]'); if (b) b.focus();
      vTimer = setInterval(function () { state.voice.secs++; if (state.voice.secs >= VMAX) vRec.stop(); else { var st = document.querySelector('.vtime'); if (st) st.textContent = mmss(state.voice.secs); } }, 1000);
    }).catch(function () { state.voice.err = 'אין גישה למיקרופון. צריך לאשר בדפדפן, או לכתוב בתיבה.'; render(); });
  }
  /* ממירים את ההקלטה ל־WAV ‏16kHz מונו (פורמט שכל שירותי הזיהוי מקבלים) */
  function toWav(blob) {
    return blob.arrayBuffer().then(function (buf) {
      var AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
      return new Promise(function (ok, bad) { ac.decodeAudioData(buf, ok, bad); }).then(function (au) {
        ac.close && ac.close();
        var rate = 16000, len = Math.ceil(au.duration * rate), off = new OfflineAudioContext(1, len, rate), src = off.createBufferSource();
        src.buffer = au; src.connect(off.destination); src.start();
        return off.startRendering();
      });
    }).then(function (r) {
      var d = r.getChannelData(0), n = d.length, out = new DataView(new ArrayBuffer(44 + n * 2));
      function w(o, s) { for (var i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); }
      w(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
      out.setUint32(24, 16000, true); out.setUint32(28, 32000, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * 2, true);
      for (var i = 0; i < n; i++) { var x = Math.max(-1, Math.min(1, d[i])); out.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7FFF, true); }
      var bytes = new Uint8Array(out.buffer), bin = '', CH = 0x8000;
      for (var j = 0; j < bytes.length; j += CH) bin += String.fromCharCode.apply(null, bytes.subarray(j, j + CH));
      return btoa(bin);
    });
  }
  function voiceApply() {
    var v = state.voice, rows = v.res.updates || [], todo = [];
    rows.forEach(function (u, n) {
      var chk = document.querySelector('[data-vchk="' + n + '"]'), inp = document.querySelector('[data-vprice="' + n + '"]');
      if (!chk || !chk.checked) return;
      var p = Number(String(inp.value).trim().replace(',', '.')), it = itemOf(u.item_id);
      if (!(p > 0 && p < 100000) || !it) return;
      if (it.sale_price != null && !(it.sale_price < p)) return;   // מחיר מבצע — מעדכנים בכרטיס
      todo.push({ it: it, price: Math.round(p * 100) / 100 });
    });
    if (!todo.length) { v.err = 'לא סומן אף מחיר לעדכון.'; return render(); }
    v.saving = true; v.err = ''; render();
    Promise.all(todo.map(function (t) {
      return sb.from('bizcat_items').update({ price: t.price, updated_at: now() }).eq('id', t.it.id).then(function (r) { ok(r); t.it.price = t.price; });
    })).then(function () { state.voice = null; render(); toast('עודכנו ' + todo.length + ' מחירים ✓'); },
      function () { v.saving = false; v.err = 'חלק מהעדכונים לא נשמרו. נסו שוב.'; render(); });
  }
  function voiceClick(d) {
    if (d === 'open') { state.voice = state.voice ? null : { stage: 'idle', secs: 0 }; render(); var b = document.querySelector('[data-voice="rec"]'); if (b) b.focus(); return; }
    if (!state.voice) return;
    if (d === 'rec') voiceRec();
    else if (d === 'stop') { if (vRec && vRec.state === 'recording') vRec.stop(); }
    else if (d === 'cancel') { if (vRec && vRec.state === 'recording') { vRec.cancelled = true; vRec.stop(); } }
    else if (d === 'text') { var t = ($('vText').value || '').trim(); state.voice.text = t; if (!t) { state.voice.err = 'כותבים מוצרים ומחירים, למשל: עגבניות 5.90'; return render(); } voiceSend({ text: t }); }
    else if (d === 'again') { state.voice = { stage: 'idle', secs: 0, text: state.voice.text }; render(); }
    else if (d === 'apply') voiceApply();
    else if (d === 'close') { if (vRec && vRec.state === 'recording') { vRec.onstop = null; vRec.stream && vRec.stream.getTracks().forEach(function (t) { t.stop(); }); vRec.stop(); clearInterval(vTimer); if (vMeter) vMeter(); } state.voice = null; render(); var o = document.querySelector('[data-voice="open"]'); if (o) o.focus(); }
  }
  function viewItems() {
    if (state.edit) return itemForm();
    if (!cats.length) return '<p class="aempty">קודם מוסיפים קטגוריה אחת לפחות (בלשונית "קטגוריות"), ואז אפשר להוסיף פריטים.</p>';
    var q = state.q.trim().toLowerCase();
    var rows = sortedItems().filter(function (i) { return (!state.cat || i.category_id === state.cat) && (!q || i.name.toLowerCase().indexOf(q) >= 0); });
    return '<div class="atool">' +
      '<label class="sr" for="aq">חיפוש פריט</label><input id="aq" type="search" placeholder="חיפוש פריט…" value="' + esc(state.q) + '" autocomplete="off">' +
      '<label for="acat" class="sr">קטגוריה</label><select id="acat"><option value="">כל הקטגוריות</option>' + cats.map(function (c) { return '<option value="' + c.id + '"' + (c.id === state.cat ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>' +
      (VOICE_ON() ? '<button class="btn-sm" type="button" data-voice="open" aria-expanded="' + !!state.voice + '">עדכון מחירים בקול</button>' : '') +
      '<button class="btn-sm primary push" type="button" data-new="1">+ פריט חדש</button></div>' + (state.voice ? viewVoice() : '') +
      (state.err ? '<p class="ferr" role="alert">' + esc(state.err) + '</p>' : '') +
      '<div class="atable"><div class="arow ahd"><span>תמונה</span><span>שם</span><span class="ct">קטגוריה</span><span>מחיר</span><span>מוצג</span><span></span></div>' +
      (rows.map(function (i) {
        var im = imagesOf(i.id)[0], c = catOf(i.category_id), sib = siblings(i), at = sib.indexOf(i);
        return '<div class="arow">' +
          '<span class="th" style="background:' + tintOf(i.category_id) + '">' + (im ? '<img src="' + esc(im.thumb_url) + '" alt="" loading="lazy">' : '') + '</span>' +
          '<span class="nm">' + esc(i.name) + (i.is_featured && PLUS() ? ' <span class="star">★ מבוקש</span>' : '') + (im ? '' : ' <span class="fhid">· בלי תמונה</span>') + '</span>' +
          '<span class="ct">' + esc(c ? c.name : '') + '</span>' +
          (NOPRICE() ? '<span class="pr"></span>' :
            /* עריכת מחיר ישירות ברשימה: כותבים ומאשרים ב־Enter או ביציאה מהשדה */
            '<span class="pr pin"><input id="ip_' + i.id + '" data-iprice="' + i.id + '" type="text" inputmode="decimal" dir="ltr" value="' + (i.price == null ? '' : esc(i.price)) + '" placeholder="לפי פנייה" aria-label="מחיר: ' + esc(i.name) + (WEIGHT() ? ' ' + (W_PER[i.unit] || 'ליחידה') : '') + '"><span aria-hidden="true">₪</span>' +
            (WEIGHT() ? '<small>' + (W_PER[i.unit] || 'ליחידה') + '</small>' : '') + (SALES_ON && i.deal_qty != null && i.deal_price != null ? '<span class="saleb">מבצע ' + esc(dealLbl(i)) + '</span>' : SALES_ON && i.sale_price != null ? '<span class="saleb">מבצע ' + fmt(i.sale_price) + '</span>' : '') + '</span>') +
          '<button type="button" class="sw" role="switch" aria-checked="' + !i.is_hidden + '" aria-label="' + (i.is_hidden ? 'מוסתר' : 'מוצג') + ': ' + esc(i.name) + '" data-flip="' + i.id + '"><i></i></button>' +
          '<span class="racts">' + (q ? '' :
            '<button type="button" class="mini" data-itemup="' + i.id + '" aria-label="הזזה למעלה: ' + esc(i.name) + '"' + (at === 0 ? ' disabled' : '') + '>▲</button>' +
            '<button type="button" class="mini" data-itemdown="' + i.id + '" aria-label="הזזה למטה: ' + esc(i.name) + '"' + (at === sib.length - 1 ? ' disabled' : '') + '>▼</button>') +
          '<button type="button" class="lnk" data-edit="' + i.id + '">עריכה</button></span></div>';
      }).join('') || '<p class="aempty">' + (items.length ? 'אין פריטים שמתאימים לחיפוש.' : 'עדיין אין פריטים. לחצו "+ פריט חדש" כדי להתחיל.') + '</p>') + '</div>' +
      (rows.length > 1 && !q ? '<p class="hint">החיצים מזיזים פריט בתוך הקטגוריה שלו. את סדר הקטגוריות משנים בלשונית "קטגוריות".</p>' : '');
  }
  /* הפריטים של אותה קטגוריה, לפי הסדר שבו הם מוצגים */
  function siblings(it) { return items.filter(function (x) { return x.category_id === it.category_id; }).sort(bySort); }
  function moveItem(id, dir) {
    var it = itemOf(id); if (!it) return;
    var sib = siblings(it), i = sib.indexOf(it), j = i + dir;
    if (j < 0 || j >= sib.length) return;
    sib[i] = sib[j]; sib[j] = it;
    /* מספור מחדש של הקטגוריה כולה — הסדר נשמר גם אם היו מספרים זהים */
    var base = sib.reduce(function (m, x) { return Math.min(m, x.sort_order || 0); }, Infinity), ups = [], t = now();
    sib.forEach(function (x, n) { var so = base + n * 10; if (x.sort_order !== so) { x.sort_order = so; ups.push(sb.from('bizcat_items').update({ sort_order: so, updated_at: t }).eq('id', x.id)); } });
    state.err = ''; render();
    Promise.all(ups).then(function (rs) { rs.forEach(ok); }).catch(fail);
  }
  function itemForm() {
    var isNew = state.edit === 'new';
    var it = isNew ? { id: null, name: '', category_id: state.cat || cats[0].id, price: null, description: '', is_hidden: false, is_featured: false } : itemOf(state.edit);
    var ims = isNew ? [] : imagesOf(it.id), U = C.price_unit ? ' ' + C.price_unit : '';
    return '<form class="aform" id="itemForm" novalidate><h2>' + (isNew ? 'פריט חדש' : 'עריכת פריט') + '</h2>' +
      (state.err ? '<p class="ferr" role="alert">' + esc(state.err) + '</p>' : '') +
      '<div class="fgrid"><div class="fcol">' +
      '<label for="fName">שם הפריט *</label><input id="fName" maxlength="80" value="' + esc(it.name) + '">' +
      '<div class="two"><div><label for="fCat">קטגוריה *</label><select id="fCat">' + cats.map(function (c) { return '<option value="' + c.id + '"' + (c.id === it.category_id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></div>' +
      (NOPRICE() ? '' : '<div><label for="fPrice">מחיר' + (WEIGHT() ? '' : esc(U)) + ' (₪)</label><input id="fPrice" type="number" min="0" step="any" inputmode="decimal" value="' + (it.price == null ? '' : esc(it.price)) + '"></div>') + '</div>' +
      (NOPRICE() ? '<span class="hint">המחיר נקבע לסועד, בלשונית "תפריטים".</span>' : !hasSale() ? '' : '<label for="fSale">מחיר מבצע (₪) — לא חובה</label><input id="fSale" type="number" min="0" step="any" inputmode="decimal" value="' + (it.sale_price == null ? '' : esc(it.sale_price)) + '">' +
      '<span class="hint">כשממלאים, הפריט מסומן "מבצע": המחיר הרגיל מוצג מחוק ולידו מחיר המבצע. כדי לסיים את המבצע מוחקים את השדה.</span>' +
      (hasDeal() ? '<fieldset class="dealf"><legend>או מבצע כמות (לא חובה)</legend><div class="two">' +
        '<div><label for="fDealQ">כמות' + (WEIGHT() ? ' <small>ביחידות המחיר</small>' : '') + '</label><input id="fDealQ" type="number" min="0" step="any" inputmode="decimal" value="' + (it.deal_qty == null ? '' : esc(it.deal_qty)) + '" placeholder="2"></div>' +
        '<div><label for="fDealP">במחיר (₪)</label><input id="fDealP" type="number" min="0" step="any" inputmode="decimal" value="' + (it.deal_price == null ? '' : esc(it.deal_price)) + '" placeholder="70"></div></div>' +
        '<span class="hint">למשל 2 ב־70 ₪, או 3 ק"ג ב־20 ₪ (במחיר לק"ג כותבים 3). המחיר הרגיל נשאר בכרטיס, ומתחתיו תגית המבצע. הסל מחשב לבד. כדי לסיים מוחקים את שני השדות.</span></fieldset>' : '')) +
      (NOPRICE() ? '' : '<span class="hint">אם משאירים את המחיר ריק, בעמוד יופיע "מחיר לפי פנייה".</span>') +
      (WEIGHT() ? '<div class="two"><div><label for="fUnit">המחיר הוא…</label><select id="fUnit">' + W_UNITS.map(function (u) { return '<option value="' + u[0] + '"' + ((it.unit || 'kg') === u[0] ? ' selected' : '') + '>' + W_PER[u[0]] + '</option>'; }).join('') + '</select></div>' +
        '<div><label for="fStep">מדרגת כמות (לא חובה)</label><input id="fStep" type="number" min="0" step="any" inputmode="decimal" value="' + (it.step == null ? '' : esc(it.step)) + '" placeholder="למשל 0.5"></div></div>' +
        '<span class="hint">הלקוח מוסיף ומוריד לפי המדרגה. בק"ג: ברירת המחדל היא חצי קילו. ביחידה, מארז ו־100 גרם: אחד.</span>' : '') +
      '<label for="fDesc">תיאור</label><textarea id="fDesc" rows="6">' + esc(it.description) + '</textarea>' +
      '<span class="hint">כל שורה מופיעה כשורה נפרדת בעמוד הפריט. בכרטיס מוצגת השורה הראשונה.</span>' +
      '<label class="chk"><input type="checkbox" id="fShow"' + (it.is_hidden ? '' : ' checked') + '> מוצג בקטלוג</label>' +
      (PLUS() ? '<label class="chk"><input type="checkbox" id="fFeat"' + (it.is_featured ? ' checked' : '') + '> להציג גם ב"הכי מבוקשים" בראש העמוד</label>' : '') +
      '</div><div class="fcol"><span class="flabel">תמונות (עד ' + lim().images + ')</span>' +
      (isNew ? '<p class="info" style="margin:0">קודם שומרים את הפריט, ואז אפשר להוסיף לו תמונות.</p>'
        : '<div class="aimgs">' + ims.map(function (m, n) {
            return '<span class="aimg"><img src="' + esc(m.thumb_url) + '" alt="תמונה ' + (n + 1) + '">' + (n === 0 ? '<span class="first">ראשית</span>' : '') +
              '<span class="ib">' + (n > 0 ? '<button type="button" data-imgfirst="' + m.id + '">ראשית</button>' : '') +
              '<button type="button" class="del" data-imgdel="' + m.id + '">' + (state.arm === 'img:' + m.id ? 'למחוק?' : 'מחיקה') + '</button></span></span>';
          }).join('') +
          (ims.length < lim().images ? '<label class="aimg add">+ הוספת תמונה<small>אפשר לבחור כמה</small><input type="file" id="fImgs" accept="image/*" multiple' + (state.busy ? ' disabled' : '') + '></label>' : '') + '</div>' +
          '<span class="upmsg" role="status">' + esc(state.up) + '</span>' +
          '<p class="imgnote">מעלים רק תמונות של הציוד, בלי אנשים. תמונה שמופיעים בה אנשים תוסר.</p>') +
      '</div></div><div class="facts">' +
      '<button type="submit" class="btn-sm primary"' + (state.busy ? ' disabled' : '') + '>' + (isNew ? 'שמירה והמשך לתמונות' : 'שמירה') + '</button>' +
      '<button type="button" class="btn-sm" data-cancel="1">' + (isNew ? 'ביטול' : 'חזרה לרשימה') + '</button>' +
      (isNew ? '' : '<button type="button" class="btn-sm danger push" data-del="' + it.id + '">' + (state.arm === 'item:' + it.id ? 'לחצו שוב כדי למחוק' : 'מחיקת הפריט') + '</button>') +
      '</div></form>';
  }
  function saveItem() {
    var name = $('fName').value.trim(), raw = NOPRICE() ? '' : $('fPrice').value.trim(), price = raw === '' ? null : Number(raw);
    if (!name) { state.err = 'צריך לכתוב שם לפריט.'; return render(); }
    if (price !== null && !(price >= 0)) { state.err = 'המחיר צריך להיות מספר, למשל 250. אפשר גם להשאיר ריק.'; return render(); }
    var rawS = hasSale() && !NOPRICE() ? $('fSale').value.trim() : '', sale = rawS === '' ? null : Number(rawS);
    if (sale !== null && price === null) { state.err = 'כדי להגדיר מחיר מבצע צריך למלא גם את המחיר הרגיל.'; return render(); }
    if (sale !== null && !(sale >= 0 && sale < price)) { state.err = 'מחיר המבצע צריך להיות נמוך מהמחיר הרגיל.'; return render(); }
    var dq = null, dp = null;
    if (hasDeal() && !NOPRICE()) {
      var rq = $('fDealQ').value.trim(), rp = $('fDealP').value.trim();
      dq = rq === '' ? null : Number(rq); dp = rp === '' ? null : Number(rp);
      if ((dq === null) !== (dp === null)) { state.err = 'במבצע כמות צריך למלא גם כמות וגם מחיר, או להשאיר את שניהם ריקים.'; return render(); }
      if (dq !== null) {
        if (price === null) { state.err = 'כדי להגדיר מבצע כמות צריך למלא גם את המחיר הרגיל.'; return render(); }
        if (sale !== null) { state.err = 'לפריט יכול להיות מבצע אחד: הורדת מחיר או מבצע כמות.'; return render(); }
        if (!(dq > 0 && dq <= 999) || !(dp > 0)) { state.err = 'במבצע כמות: כמות ומחיר גדולים מאפס.'; return render(); }
        if (!(dp < dq * price)) { state.err = 'מחיר המבצע צריך להיות נמוך מ־' + fmt(Math.round(dq * price * 100) / 100) + ' (המחיר הרגיל לכמות הזו).'; return render(); }
      }
    }
    var f = { name: name, price: price, category_id: $('fCat').value, description: $('fDesc').value.trim(), is_hidden: !$('fShow').checked, is_featured: PLUS() ? $('fFeat').checked : !!(itemOf(state.edit) || {}).is_featured, updated_at: now() };
    if (hasSale() && !NOPRICE()) f.sale_price = sale;
    if (hasDeal() && !NOPRICE()) { f.deal_qty = dq; f.deal_price = dp; }
    if (WEIGHT()) {
      var rawSt = $('fStep').value.trim(), st = rawSt === '' ? null : Number(rawSt);
      if (st !== null && !(st > 0 && st <= 100)) { state.err = 'מדרגת הכמות צריכה להיות מספר גדול מאפס, למשל 0.5. אפשר להשאיר ריק.'; state.busy = false; return render(); }
      f.unit = $('fUnit').value; f.step = st;
    }
    if (NOPRICE()) delete f.price;   // לא נוגעים במחיר קיים
    state.err = ''; state.busy = true; render();
    var isNew = state.edit === 'new', p;
    if (isNew) {
      f.catalog_id = C.id; f.sort_order = nextOrder(items);
      p = sb.from('bizcat_items').insert(f).select().single().then(function (r) { var row = ok(r); items.push(row); state.edit = row.id; toast('הפריט נשמר. עכשיו אפשר להוסיף תמונות'); });
    } else {
      var id = state.edit;
      p = sb.from('bizcat_items').update(f).eq('id', id).select().single().then(function (r) { var row = ok(r); items[items.indexOf(itemOf(id))] = row; state.edit = null; toast('נשמר ✓'); });
    }
    p.then(function () { state.busy = false; render(); }, fail);
  }
  function flipItem(id) {
    var it = itemOf(id), v = !it.is_hidden;
    it.is_hidden = v; render();
    sb.from('bizcat_items').update({ is_hidden: v, updated_at: now() }).eq('id', id).then(function (r) { if (r.error) { it.is_hidden = !v; fail(r.error); } });
  }
  function removeFiles(list) {
    var paths = [];
    list.forEach(function (m) { [m.image_url, m.thumb_url].forEach(function (u) { var p = pathOf(u); if (p && paths.indexOf(p) < 0) paths.push(p); }); });
    return paths.length ? sb.storage.from(BUCKET).remove(paths).then(function () {}, function () {}) : Promise.resolve();
  }
  function deleteItem(id) {
    state.busy = true; render();
    var ims = imagesOf(id);
    sb.from('bizcat_items').delete().eq('id', id).then(function (r) {
      ok(r);
      items = items.filter(function (i) { return i.id !== id; }); images = images.filter(function (m) { return m.item_id !== id; });
      state.edit = null; state.arm = null; state.busy = false; toast('הפריט נמחק'); render();
      return removeFiles(ims);
    }).catch(fail);
  }

  /* ── תמונות ── */
  function scale(file, max, q) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('blob')); }, 'image/jpeg', q);
      };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('img')); };
      im.src = url;
    });
  }
  function uploadOne(itemId, file, order) {
    var base = C.id + '/' + itemId + '/' + uuid(), bucket = sb.storage.from(BUCKET);
    return Promise.all([scale(file, 1080, 0.75), scale(file, 520, 0.75)]).then(function (bl) {
      return Promise.all([
        bucket.upload(base + '.jpg', bl[0], { contentType: 'image/jpeg', upsert: false }),
        bucket.upload(base + '_t.jpg', bl[1], { contentType: 'image/jpeg', upsert: false })
      ]);
    }).then(function (rs) {
      ok(rs[0]); ok(rs[1]);
      return sb.from('bizcat_images').insert({
        catalog_id: C.id, item_id: itemId, sort_order: order,
        image_url: bucket.getPublicUrl(base + '.jpg').data.publicUrl, thumb_url: bucket.getPublicUrl(base + '_t.jpg').data.publicUrl
      }).select().single();
    }).then(function (r) { images.push(ok(r)); });
  }
  function addImages(fileList) {
    var id = state.edit, have = imagesOf(id), room = lim().images - have.length;
    var files = Array.prototype.filter.call(fileList, function (f) { return /^image\//.test(f.type); });
    if (!files.length) { state.err = 'נא לבחור קובצי תמונה.'; return render(); }
    var skipped = Math.max(0, files.length - room); files = files.slice(0, room);
    state.err = ''; state.busy = true; var order = nextOrder(have), done = 0, failed = 0;
    function step() {
      if (done + failed >= files.length) {
        state.busy = false;
        state.up = failed ? 'חלק מהתמונות לא עלו (' + failed + '). נסו שוב.' : '';
        if (!failed) toast(files.length === 1 ? 'התמונה נוספה ✓' : files.length + ' תמונות נוספו ✓');
        if (skipped) state.err = 'אפשר עד ' + lim().images + ' תמונות לפריט. ' + (skipped === 1 ? 'תמונה אחת לא נוספה.' : skipped + ' תמונות לא נוספו.');
        return render();
      }
      state.up = 'מעלים תמונה ' + (done + failed + 1) + ' מתוך ' + files.length + '…'; render();
      uploadOne(id, files[done + failed], order + (done + failed) * 10).then(function () { done++; }, function () { failed++; }).then(step);
    }
    step();
  }
  function deleteImage(imgId) {
    var m = images.filter(function (x) { return x.id === imgId; })[0]; if (!m) return;
    state.arm = null;
    sb.from('bizcat_images').delete().eq('id', imgId).then(function (r) {
      ok(r); images = images.filter(function (x) { return x.id !== imgId; }); render();
      return removeFiles([m]);
    }).catch(fail);
  }
  function makeFirst(imgId) {
    var m = images.filter(function (x) { return x.id === imgId; })[0]; if (!m) return;
    var min = imagesOf(m.item_id)[0].sort_order - 10;
    sb.from('bizcat_images').update({ sort_order: min }).eq('id', imgId).then(function (r) { ok(r); m.sort_order = min; render(); }).catch(fail);
  }

  /* ── לשונית קטגוריות ── */
  function viewCats() {
    return (state.err ? '<p class="ferr" role="alert">' + esc(state.err) + '</p>' : '') +
      '<div class="clist">' + (cats.map(function (c, n) {
        var cnt = items.filter(function (i) { return i.category_id === c.id; }).length;
        if (state.catEdit === c.id) {
          return '<form class="crow" id="catRename"><span class="cdot" style="background:' + TINTS[n % TINTS.length] + '"></span>' +
            '<label class="sr" for="catName">שם הקטגוריה</label><input id="catName" maxlength="40" value="' + esc(c.name) + '">' +
            '<span class="cacts"><button type="submit" class="mini">שמירה</button><button type="button" class="mini" data-catcancel="1">ביטול</button></span></form>';
        }
        return '<div class="crow"><span class="cdot" style="background:' + TINTS[n % TINTS.length] + '"></span><span class="cn">' + esc(c.name) + '</span>' +
          '<span class="cc">' + (cnt === 1 ? 'פריט אחד' : cnt + ' פריטים') + '</span><span class="cacts">' +
          '<button type="button" class="mini" data-catup="' + c.id + '" aria-label="הזזה למעלה: ' + esc(c.name) + '"' + (n === 0 ? ' disabled' : '') + '>▲</button>' +
          '<button type="button" class="mini" data-catdown="' + c.id + '" aria-label="הזזה למטה: ' + esc(c.name) + '"' + (n === cats.length - 1 ? ' disabled' : '') + '>▼</button>' +
          '<button type="button" class="mini" data-catedit="' + c.id + '">שינוי שם</button>' +
          (cnt === 0 ? '<button type="button" class="mini danger" data-catdel="' + c.id + '">' + (state.arm === 'cat:' + c.id ? 'למחוק?' : 'מחיקה') + '</button>' : '') +
          '</span></div>';
      }).join('') || '<p class="aempty">עדיין אין קטגוריות.</p>') + '</div>' +
      '<form class="cadd" id="catForm"><label for="newCat">קטגוריה חדשה</label><input id="newCat" maxlength="40" placeholder="למשל: ' + (KIND() === 'weight' ? (/בשר|קצב|עוף/.test(C.title || '') || C.item_notes ? 'על האש' : 'פירות יבשים') : KIND() === 'products' ? 'מוצרים חדשים' : KIND() === 'catering' ? 'סלטים' : 'עמדות צילום') + '" autocomplete="off"><button class="btn-sm primary" type="submit">הוספה</button></form>' +
      '<p class="hint">סדר הקטגוריות כאן הוא הסדר שבו הן מופיעות בעמוד. קטגוריה אפשר למחוק רק כשאין בה פריטים.</p>';
  }
  function catNameError(name, exceptId) {
    if (!name) return 'צריך לכתוב שם לקטגוריה.';
    if (cats.some(function (c) { return c.id !== exceptId && c.name === name; })) return 'כבר יש קטגוריה בשם הזה.';
    return '';
  }
  function addCat() {
    var name = $('newCat').value.trim(); state.err = catNameError(name, null);
    if (state.err) return render();
    sb.from('bizcat_categories').insert({ catalog_id: C.id, name: name, sort_order: nextOrder(cats) }).select().single().then(function (r) { cats.push(ok(r)); render(); $('newCat').focus(); }).catch(fail);
  }
  function renameCat() {
    var id = state.catEdit, name = $('catName').value.trim(); state.err = catNameError(name, id);
    if (state.err) return render();
    sb.from('bizcat_categories').update({ name: name }).eq('id', id).then(function (r) { ok(r); catOf(id).name = name; state.catEdit = null; render(); }).catch(fail);
  }
  function moveCat(id, dir) {
    var i = cats.findIndex(function (c) { return c.id === id; }), j = i + dir;
    if (i < 0 || j < 0 || j >= cats.length) return;
    var a = cats[i], b = cats[j];
    cats[i] = b; cats[j] = a;
    /* מספור מחדש של כל הרשימה — כך הסדר נשמר גם אם היו מספרים זהים */
    var ups = [];
    cats.forEach(function (c, n) { var so = (n + 1) * 10; if (c.sort_order !== so) { c.sort_order = so; ups.push(sb.from('bizcat_categories').update({ sort_order: so }).eq('id', c.id)); } });
    render();
    Promise.all(ups).then(function (rs) { rs.forEach(ok); }).catch(fail);
  }
  function deleteCat(id) {
    state.arm = null;
    sb.from('bizcat_categories').delete().eq('id', id).then(function (r) { ok(r); cats = cats.filter(function (c) { return c.id !== id; }); if (state.cat === id) state.cat = ''; render(); }).catch(fail);
  }

  /* ── לשונית הגדרות ── */
  function waLocal(w) { return w && w.indexOf('972') === 0 ? '0' + w.slice(3) : (w || ''); }
  function waIntl(v) { var d = String(v).replace(/[^0-9]/g, ''); if (d.indexOf('0') === 0) d = '972' + d.slice(1); return d; }
  /* משלוח (מכירה במשקל ומוצרים): האפשרות נקבעת בהקמה; המחירים והאזורים — בעל העסק */
  function delivSettings() {
    if (KIND() !== 'weight' && KIND() !== 'products') return '';
    var m = C.delivery_mode, d = C.delivery || {};
    if (!m) return '<span class="flabel">משלוח</span><p class="info" style="margin:0">משלוחים לא הוגדרו, וההזמנות הן באיסוף עצמי. כדי להוסיף משלוחים, פנו אלינו.</p>';
    if (m === 'pickup') return '<span class="flabel">משלוח</span><p class="info" style="margin:0">ההזמנות הן באיסוף עצמי בלבד. כדי להוסיף משלוחים, פנו אלינו.</p>';
    function v(k) { return d[k] == null ? '' : esc(d[k]); }
    return '<fieldset class="dset"><legend class="flabel">משלוח — ' + (m === 'both' ? 'הלקוח בוחר איסוף עצמי או משלוח' : 'משלוח בלבד') + '</legend>' +
      '<div class="two"><div><label for="dFee">דמי משלוח (₪)</label><input id="dFee" type="number" min="0" step="any" inputmode="decimal" value="' + v('fee') + '" placeholder="0 = ללא תשלום"></div>' +
      '<div><label for="dFree">משלוח חינם מעל (₪) — לא חובה</label><input id="dFree" type="number" min="0" step="any" inputmode="decimal" value="' + v('free_from') + '"></div></div>' +
      '<div class="two"><div><label for="dMin">מינימום הזמנה למשלוח (₪) — לא חובה</label><input id="dMin" type="number" min="0" step="any" inputmode="decimal" value="' + v('min') + '"></div>' +
      '<div><label for="dAreas">אזורי משלוח</label><input id="dAreas" maxlength="120" value="' + v('areas') + '" placeholder="למשל: הר חומה, גילה וארנונה"></div></div></fieldset>';
  }
  function readDeliv() {
    if (!$('dFee')) return null;
    function n(id) { var t = $(id).value.trim(); return t === '' ? null : Number(t); }
    var o = { fee: n('dFee'), free_from: n('dFree'), min: n('dMin'), areas: $('dAreas').value.trim() };
    if ([o.fee, o.free_from, o.min].some(function (x) { return x !== null && !(x >= 0 && x <= 100000); })) return 'bad';
    return o;
  }
  function viewSettings() {
    var url = 'shchuna.co.il/catalog/' + C.slug + '/';
    return '<form class="aform" id="setForm" novalidate><h2>הגדרות העמוד</h2>' +
      (state.err ? '<p class="ferr" role="alert">' + esc(state.err) + '</p>' : '') +
      '<p class="info" style="margin:0">סוג הקטלוג: <b>' + esc(KIND_NAME[KIND()] || KIND()) + '</b>. הסוג נקבע בהקמה.</p>' +
      '<span class="flabel">כתובת העמוד</span><div class="addr"><span dir="ltr">' + esc(url) + '</span><button type="button" class="btn-sm" data-copyaddr="1">העתקה</button></div><span class="hint">הכתובת נקבעת בהקמה.</span>' +
      '<label for="sTitle">שם העסק בעמוד *</label><input id="sTitle" maxlength="60" value="' + esc(C.title) + '">' +
      (!PLUS() ? '' : '<span class="flabel">לוגו (לא חובה)</span><div class="logo-row"><span class="logo-pv">' + (C.header_image_url ? '<img src="' + esc(C.header_image_url) + '" alt="">' : '') + '</span>' +
      '<label class="btn-sm filebtn">' + (C.header_image_url ? 'החלפת לוגו' : 'העלאת לוגו') + '<input type="file" id="sLogo" accept="image/*"></label>' +
      (C.header_image_url ? '<button type="button" class="btn-sm" data-logodel="1">הסרה</button>' : '') + '</div><span class="hint">' + (PROPS() ? 'בלי לוגו מוצג ציור של בית.' : 'בלי לוגו מוצג ציור של הקטגוריה הראשונה.') + '</span>') +
      '<label for="sHead">כותרת ראשית</label><input id="sHead" maxlength="80" value="' + esc(C.headline) + '" placeholder="' + (PROPS() ? 'למשל: הנכסים שלנו, בשכונה שלכם' : 'למשל: כל הציוד לאירוע שלכם, במקום אחד!') + '"><span class="hint">מה שכתוב אחרי הפסיק האחרון מודגש בצבע.</span>' +
      '<label for="sDesc">תיאור קצר</label><input id="sDesc" maxlength="160" value="' + esc(C.description) + '">' +
      '<label for="sArea">אזור שירות</label><input id="sArea" maxlength="120" value="' + esc(C.service_area) + '" placeholder="למשל: ירושלים, מבשרת, מעלה אדומים וגוש עציון"><span class="hint">טקסט חופשי. אם ריק, לא מוצג בעמוד.</span>' +
      '<div class="two"><div><label for="sWa">' + (PROPS() ? 'וואטסאפ לפניות' : 'וואטסאפ להזמנות') + ' *</label><input id="sWa" dir="ltr" inputmode="tel" value="' + esc(waLocal(C.whatsapp)) + '"></div>' +
      '<div><label for="sPhone">טלפון</label><input id="sPhone" dir="ltr" inputmode="tel" value="' + esc(C.phone) + '"></div></div>' +
      '<label class="chk"><input type="checkbox" id="sShow"' + (C.show_phone ? ' checked' : '') + '> להציג את מספר הטלפון בעמוד (אם לא מסומן, מופיע רק כפתור "חיוג")</label>' +
      (PROPS() ? '<label for="sLic">מספר רישיון תיווך (לא חובה)</label><input id="sLic" maxlength="20" dir="ltr" inputmode="numeric" value="' + esc(C.license_no) + '"><span class="hint">אם ממלאים, המספר מוצג בראש העמוד.</span>' : '') +
      (PROPS() ? '' : '<div class="two">' + (WEIGHT() || KIND() === 'catering' ? '' : '<div><label for="sUnit">המחירים הם…</label><input id="sUnit" maxlength="20" value="' + esc(C.price_unit) + '" placeholder="למשל: ליום"></div>') +
      '<div><label for="sWord">איך קוראים לפריטים</label><input id="sWord" maxlength="20" value="' + esc(C.items_word) + '" placeholder="פריטים / ציוד / מוצרים"></div></div>') +
      delivSettings() +
      (PLUS() && !PROPS() && 'template' in C ? '<span class="flabel" id="tplL">תבנית העמוד</span><input type="hidden" id="sTpl" value="' + esc(C.template || 'classic') + '">' +
        '<div class="pals tpls" role="radiogroup" aria-labelledby="tplL">' + TEMPLATES.map(function (p) { return tplCard(p, p.id === (C.template || 'classic'), !!C.event_form); }).join('') + '</div>' +
        '<span class="hint">הבחירה נשמרת מיד. בתבניות (חוץ מקלאסי) הפתיחה נבנית לבד מהקטגוריות והתמונות שלכם, והצבעים מתואמים מראש. <a id="tplPeek" href="/catalog/' + esc(C.slug) + '/?tpl=' + esc(C.template || 'classic') + '" target="_blank" rel="noopener">הצצה בעמוד בתבנית שנבחרה</a></span>' +
        ('design' in C ? '<div class="dsgn"><span class="flabel" id="shpL">צורת התמונות בפתיחה</span><div class="seg" role="radiogroup" aria-labelledby="shpL">' +
          [['', 'לפי התבנית'], ['round', 'עיגול'], ['square', 'מרובע']].map(function (o) { var cur = ((C.design && C.design.shape) || '') === o[0]; return '<button type="button" class="segb" role="radio" aria-checked="' + cur + '" data-shape="' + o[0] + '">' + o[1] + '</button>'; }).join('') +
          '</div><input type="hidden" id="sShape" value="' + esc((C.design && C.design.shape) || '') + '">' +
          (C.event_form ? '<label class="chk"><input type="checkbox" id="sMenuTxt"' + (C.design && C.design.menu_images === false ? ' checked' : '') + '> בבחירת המנות בתפריט: רק שם ותיאור, בלי תמונות (התמונות יופיעו רק בפתיחה)</label>' : '') + '</div>' : '') : '') +
      (!PLUS() ? '<input type="hidden" id="sPal" value="' + esc(C.palette) + '"><p class="info" style="margin:0">' + esc(UPSELL) + '</p>' : '<span class="flabel" id="palL">סגנון וצבעי העמוד</span><input type="hidden" id="sPal" value="' + esc(C.palette) + '">' +
      '<div class="pals" id="palBox" role="radiogroup" aria-labelledby="palL"' + ('template' in C && C.template && C.template !== 'classic' ? ' hidden' : '') + '>' + PALETTES.map(function (p) { return paletteCard(p, p.id === C.palette); }).join('') + '</div>' +
      '<span class="hint">הבחירה נשמרת בלחיצה על "שמירה". <a id="palPeek" href="/catalog/' + esc(C.slug) + '/?palette=' + esc(C.palette) + '" target="_blank" rel="noopener">הצצה בעמוד בסגנון שנבחר</a></span>') +
      (PLUS() && 'hero_image_url' in C ? '<span class="flabel">תמונת פתיחה (לא חובה)</span><div class="logo-row"><span class="hero-pv">' + (C.hero_image_url ? '<img src="' + esc(C.hero_image_url) + '" alt="">' : '') + '</span>' +
        '<label class="btn-sm filebtn">' + (C.hero_image_url ? 'החלפת תמונה' : 'העלאת תמונה') + '<input type="file" id="sHero" accept="image/*"></label>' +
        (C.hero_image_url ? '<button type="button" class="btn-sm" data-herodel="1">הסרה</button>' : '') + '</div><span class="hint">' + (PROPS() ? 'תמונה רחבה, למשל של השכונה או של נכס, בלי אנשים.' : 'תמונה רחבה של הציוד, בלי אנשים.') + ' מוצגת ברקע של ראש העמוד, מאחורי הכותרת.</span>' : '') +
      (PLUS() && 'faq' in C ? '<span class="flabel">שאלות נפוצות (לא חובה)</span><div id="faqRows">' + (Array.isArray(C.faq) ? C.faq : []).map(faqRow).join('') + '</div>' +
        '<div><button type="button" class="btn-sm" data-faqadd="1">+ הוספת שאלה</button></div><span class="hint">' + (PROPS() ? 'למשל: באילו שכונות אתם פועלים? כמה דמי התיווך? איך מתאמים ביקור בנכס?' : 'למשל: האם יש משלוח? מה כולל המחיר? צריך פיקדון?') + ' מופיע בעמוד רק אם יש לפחות שאלה אחת עם תשובה.</span>' : '') +
      '<div class="facts"><button type="submit" class="btn-sm primary"' + (state.busy ? ' disabled' : '') + '>שמירה</button><span class="saved" role="status">' + esc(state.saved) + '</span></div></form>';
  }
  function faqRow(f) {
    return '<div class="faqrow"><input class="fq" maxlength="120" placeholder="השאלה" aria-label="שאלה" value="' + esc(f && f.q) + '">' +
      '<textarea class="fa" rows="2" maxlength="600" placeholder="התשובה" aria-label="תשובה">' + esc(f && f.a) + '</textarea>' +
      '<button type="button" class="mini danger" data-faqdel="1" aria-label="הסרת השאלה">הסרה</button></div>';
  }
  function readFaq() {
    return Array.prototype.map.call(document.querySelectorAll('#faqRows .faqrow'), function (r) {
      return { q: r.querySelector('.fq').value.trim(), a: r.querySelector('.fa').value.trim() };
    }).filter(function (f) { return f.q && f.a; });
  }
  function saveSettings() {
    var title = $('sTitle').value.trim(), wa = waIntl($('sWa').value);
    if (!title) { state.err = 'צריך לכתוב את שם העסק.'; return render(); }
    if (!/^[0-9]{9,15}$/.test(wa)) { state.err = 'צריך מספר וואטסאפ תקין, למשל 052-1234567.'; return render(); }
    var f = { title: title, headline: $('sHead').value.trim(), description: $('sDesc').value.trim(), service_area: $('sArea').value.trim(), whatsapp: wa, phone: $('sPhone').value.trim(),
      show_phone: $('sShow').checked, palette: $('sPal').value, updated_at: now() };
    if (PROPS()) f.license_no = $('sLic').value.trim() || null;
    else { if ($('sUnit')) f.price_unit = $('sUnit').value.trim(); f.items_word = $('sWord').value.trim() || 'פריטים'; }
    if (PLUS() && 'faq' in C) f.faq = readFaq();
    var dl = readDeliv();
    if (dl === 'bad') { state.err = 'במשלוח: המחירים צריכים להיות מספרים, למשל 20. אפשר להשאיר ריק.'; return render(); }
    if (dl) f.delivery = dl;
    if ($('sTpl')) f.template = $('sTpl').value;
    if ($('sShape')) { f.design = Object.assign({}, C.design || {}, { shape: $('sShape').value || null }); if ($('sMenuTxt')) f.design.menu_images = !$('sMenuTxt').checked; }
    state.err = ''; state.saved = ''; state.busy = true; render();
    sb.from('bizcat_catalogs').update(f).eq('id', C.id).then(function (r) { ok(r); Object.assign(C, f); state.busy = false; state.saved = 'נשמר. השינוי מופיע בעמוד.'; render(); }).catch(fail);
  }
  /* תבנית וצורה נשמרות מיד בלחיצה (בלי "שמירה"), כדי שהשינוי יופיע בעמוד מיד */
  var IS_DEMO = /[?&]demo=/.test(location.search);   // מסך ניהול להדגמה: לא נשמר כלום, ולכן "צפייה בעמוד" מעביר את הבחירות בכתובת
  function designQS() {
    if (!IS_DEMO || !C) return '';
    var q = [], ds = C.design || {};
    if (C.template) q.push('tpl=' + C.template);
    if (ds.shape) q.push('shape=' + ds.shape);
    if (ds.menu_images === false) q.push('menuimg=0');
    return q.length ? '?' + q.join('&') : '';
  }
  function saveDesign(patch, msg) {
    patch.updated_at = now();
    return sb.from('bizcat_catalogs').update(patch).eq('id', C.id).then(function (r) {
      ok(r); Object.assign(C, patch);
      var vp = $('viewPage'); if (vp) vp.href = '/catalog/' + C.slug + '/' + designQS();
      toast(IS_DEMO ? 'נבחר ✓ לחצו "צפייה בעמוד" כדי לראות' : msg);
    }).catch(fail);
  }
  function setLogo(url, old) {
    return sb.from('bizcat_catalogs').update({ header_image_url: url, updated_at: now() }).eq('id', C.id).then(function (r) {
      ok(r); C.header_image_url = url; render();
      var p = old && pathOf(old); if (p) sb.storage.from(BUCKET).remove([p]).then(function () {}, function () {});
    });
  }
  function uploadLogo(file) {
    if (!/^image\//.test(file.type)) { state.err = 'נא לבחור קובץ תמונה.'; return render(); }
    var path = C.id + '/_logo/' + uuid() + '.jpg', bucket = sb.storage.from(BUCKET), old = C.header_image_url;
    state.err = ''; toast('מעלים את הלוגו…');
    scale(file, 400, 0.85).then(function (b) { return bucket.upload(path, b, { contentType: 'image/jpeg', upsert: false }); })
      .then(function (r) { ok(r); return setLogo(bucket.getPublicUrl(path).data.publicUrl, old); }).then(function () { toast('הלוגו עודכן ✓'); }).catch(fail);
  }

  function setHero(url, old) {
    return sb.from('bizcat_catalogs').update({ hero_image_url: url, updated_at: now() }).eq('id', C.id).then(function (r) {
      ok(r); C.hero_image_url = url;
      var pv = document.querySelector('.hero-pv');   // בלי ציור מחדש — כדי לא לאבד שדות שעוד לא נשמרו
      if (pv) { pv.innerHTML = url ? '<img src="' + esc(url) + '" alt="">' : ''; }
      var p = old && pathOf(old); if (p) sb.storage.from(BUCKET).remove([p]).then(function () {}, function () {});
    });
  }
  function uploadHero(file) {
    if (!/^image\//.test(file.type)) { toast('נא לבחור קובץ תמונה'); return; }
    var path = C.id + '/_hero/' + uuid() + '.jpg', bucket = sb.storage.from(BUCKET), old = C.hero_image_url;
    toast('מעלים את התמונה…');
    scale(file, 1080, 0.75).then(function (b) { return bucket.upload(path, b, { contentType: 'image/jpeg', upsert: false }); })
      .then(function (r) { ok(r); return setHero(bucket.getPublicUrl(path).data.publicUrl, old); }).then(function () { toast('תמונת הפתיחה עודכנה ✓'); })
      .catch(function () { toast('ההעלאה נכשלה. נסו שוב.'); });
  }

  /* ── בקשת פרסום (קטלוג שנפתח כטיוטה) ── */
  function pubBox() {
    var el = $('pubBox'); if (!el) return;
    if (C.is_demo) { el.innerHTML = ''; return; }
    if (C.is_published) {
      var fu = C.free_until && !C.paid_until ? C.free_until.split('-').reverse().join('.') : '';
      el.innerHTML = fu ? '<div class="pubreq"><p>החודש הראשון בחינם, עד ' + esc(fu) + '.</p></div>' : '';
      return;
    }
    el.innerHTML = C.publish_requested_at
      ? '<div class="pubreq"><p>בקשת הפרסום נשלחה. נבדוק את העמוד ונעדכן אתכם. בינתיים אפשר להמשיך לעדכן.</p></div>'
      : '<div class="pubreq"><p>העמוד עוד לא מפורסם. כשסיימתם לעדכן פריטים, מחירים ותמונות, שלחו בקשת פרסום.</p><button type="button" class="btn-sm primary" id="reqPub">בקשת פרסום</button></div>';
  }
  function requestPublish() {
    sb.rpc('bizcat_request_publish', { p_catalog_id: C.id }).then(function (r) {
      var d = ok(r) || {};
      if (d.status === 'published') C.is_published = true; else C.publish_requested_at = new Date().toISOString();
      render(); toast('הבקשה נשלחה ✓');
    }).catch(fail);
  }

  /* ── ציור ── */
  function render() {
    var act = document.activeElement, keep = act && act.id, pos = null;
    try { pos = act && act.selectionStart; } catch (e) {}
    $('aTitle').textContent = C.title;
    $('aStatus').textContent = C.is_published ? 'מפורסם' : 'טיוטה — עוד לא פורסם';
    $('aStatus').className = 'badge' + (C.is_published ? '' : ' draft');
    $('aPlan').hidden = PLUS(); $('aPlan').textContent = 'מסלול בסיסי';   // כרגע מסלול אחיד — התווית מופיעה רק אם קטלוג הוגדר בסיסי
    $('viewPage').href = '/catalog/' + C.slug + '/' + designQS();
    $('viewPage').textContent = C.is_published ? 'צפייה בעמוד' : 'תצוגה מקדימה';
    pubBox();
    document.querySelectorAll('.atabs [data-tab]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.tab === state.tab); });
    var tabItems = document.querySelector('.atabs [data-tab="items"]'), tabCats = document.querySelector('.atabs [data-tab="cats"]');
    tabCats.hidden = PROPS(); tabItems.firstChild.nodeValue = PROPS() ? 'נכסים ' : 'פריטים ';
    if (PROPS() && state.tab === 'cats') state.tab = 'items';
    var tabTeam = document.querySelector('.atabs [data-tab="team"]'); tabTeam.hidden = !PROPS(); if (!PROPS() && state.tab === 'team') state.tab = 'items';
    var tabOrd = document.querySelector('.atabs [data-tab="orders"]'); tabOrd.hidden = !(ORD() || CORD()); if (!(ORD() || CORD()) && state.tab === 'orders') state.tab = 'items';
    var tabMenus = document.querySelector('.atabs [data-tab="menus"]'); tabMenus.hidden = !MENUS_ON(); if (!MENUS_ON() && state.tab === 'menus') state.tab = 'items';
    if (MENUS_ON()) $('tMenus').textContent = '(' + menus.length + ')';
    $('tOrd').textContent = newOrders() ? '(' + newOrders() + ' חדשות)' : '(' + orders.length + ')';
    $('tTeam').textContent = '(' + team.length + ')';
    $('tItems').textContent = '(' + (PROPS() ? props.sale.length + props.rent.length : items.length) + ')'; $('tCats').textContent = '(' + cats.length + ')';
    $('abody').innerHTML = state.tab === 'items' ? (PROPS() ? viewProps() : viewItems()) : state.tab === 'cats' ? viewCats() : state.tab === 'team' ? viewTeam() : state.tab === 'orders' ? viewOrders() : state.tab === 'menus' ? viewMenus() : viewSettings();
    if (keep && $(keep) && $(keep).type !== 'file') { $(keep).focus(); try { if (pos != null) $(keep).setSelectionRange(pos, pos); } catch (e) {} }
  }
  function arm(key, fn) { if (state.arm !== key) { state.arm = key; render(); } else fn(); }

  document.addEventListener('click', function (e) {
    if (!C) return;
    if (e.target.closest('#reqPub')) return requestPublish();
    var t = e.target.closest('[data-voice],[data-shape],[data-tpl],[data-mnew],[data-medit],[data-mback],[data-mhide],[data-mdel],[data-xdel],[data-tab],[data-ord],[data-ordback],[data-ordall],[data-ordreload],[data-ordsave],[data-cst],[data-exadd],[data-exdel],[data-new],[data-edit],[data-flip],[data-itemup],[data-itemdown],[data-cancel],[data-del],[data-imgdel],[data-imgfirst],[data-catup],[data-catdown],[data-catedit],[data-catcancel],[data-catdel],[data-copyaddr],[data-logodel],[data-herodel],[data-faqadd],[data-faqdel],[data-pal],[data-reload],[data-joincopy],[data-joinrotate],[data-memberdel]');
    if (!t || t.disabled) return;
    var d = t.dataset;
    if (d.voice) return voiceClick(d.voice);
    if (state.tab === 'menus' && menuClick(d)) return;
    if (d.reload) { state.err = ''; loadProps().then(function () { render(); toast('הרשימה עודכנה'); }).catch(fail); return; }
    if (d.joincopy) { try { navigator.clipboard.writeText(joinUrl()).then(function () { t.textContent = 'הועתק ✓'; }, function () { $('jLink').select(); }); } catch (err) { $('jLink').select(); } return; }
    if (d.joinrotate) { arm('rotate', rotateJoin); return; }
    if (d.memberdel) { arm('member:' + d.memberdel, function () { removeMember(d.memberdel); }); return; }
    if (d.ord) { state.ord = d.ord; state.ordDraft = null; state.err = ''; state.saved = ''; render(); window.scrollTo(0, 0); return; }
    if (d.ordback) { state.ord = null; state.ordDraft = null; state.err = ''; state.saved = ''; render(); return; }
    if (d.ordall) { state.ordAll = d.ordall === '1'; render(); return; }
    if (d.ordreload) { loadOrders().then(function () { render(); toast('ההזמנות עודכנו'); }).catch(fail); return; }
    if (d.ordsave) { saveOrder(); return; }
    if (d.cst) {   // מצב הזמנה: כפתורים במקום רשימה נפתחת
      askMsg(d.cst);
      var sv = document.querySelector('#abody .saved'); if (sv) sv.textContent = '';
      return;
    }
    if (d.exadd) { state.ordDraft.extras.push({ label: '', amount: '' }); render(); var l = document.querySelectorAll('[data-exl]'); if (l.length) l[l.length - 1].focus(); return; }
    if (d.exdel) { state.ordDraft.extras.splice(+d.exdel, 1); render(); return; }
    if (d.tab) { if (state.voice) voiceClick('close'); state.menuDraft = null; state.newExtras = []; state.menuEdit = null; state.menuEditNew = false; state.ord = null; state.ordDraft = null; state.tab = d.tab; state.edit = null; state.err = ''; state.saved = ''; state.arm = null; state.catEdit = null; state.up = ''; render(); }
    else if (d.new && items.length >= lim().items) { state.err = 'המסלול הבסיסי כולל עד ' + lim().items + ' פריטים. ' + UPSELL; render(); }
    else if (d.new) { state.edit = 'new'; state.err = ''; state.up = ''; render(); $('fName').focus(); window.scrollTo(0, 0); }
    else if (d.edit) { state.edit = d.edit; state.err = ''; state.arm = null; state.up = ''; render(); window.scrollTo(0, 0); }
    else if (d.flip) flipItem(d.flip);
    else if (d.itemup) moveItem(d.itemup, -1);
    else if (d.itemdown) moveItem(d.itemdown, 1);
    else if (d.cancel) { state.edit = null; state.err = ''; state.arm = null; render(); }
    else if (d.del) arm('item:' + d.del, function () { deleteItem(d.del); });
    else if (d.imgdel) arm('img:' + d.imgdel, function () { deleteImage(d.imgdel); });
    else if (d.imgfirst) makeFirst(d.imgfirst);
    else if (d.catup) moveCat(d.catup, -1);
    else if (d.catdown) moveCat(d.catdown, 1);
    else if (d.catedit) { state.catEdit = d.catedit; state.err = ''; render(); $('catName').focus(); }
    else if (d.catcancel) { state.catEdit = null; state.err = ''; render(); }
    else if (d.catdel) arm('cat:' + d.catdel, function () { deleteCat(d.catdel); });
    else if (d.logodel) setLogo(null, C.header_image_url).catch(fail);
    else if (d.herodel) setHero(null, C.hero_image_url).then(function () { toast('התמונה הוסרה. לחצו שמירה אם שיניתם עוד דברים.'); }).catch(fail);
    else if (d.faqadd) { $('faqRows').insertAdjacentHTML('beforeend', faqRow(null)); var rows = document.querySelectorAll('#faqRows .fq'); rows[rows.length - 1].focus(); }
    else if (d.faqdel) t.closest('.faqrow').remove();
    else if (d.shape !== undefined && t.classList.contains('segb')) {
      $('sShape').value = d.shape;
      document.querySelectorAll('.seg .segb').forEach(function (b) { b.setAttribute('aria-checked', b === t); });
      var pk = $('tplPeek'); if (pk) pk.href = '/catalog/' + C.slug + '/?tpl=' + $('sTpl').value + (d.shape ? '&shape=' + d.shape : '');
      saveDesign({ design: Object.assign({}, C.design || {}, { shape: d.shape || null }) }, 'צורת התמונות נשמרה ✓');
    }
    else if (d.tpl) {   // בחירת תבנית: מסמנים בלי לצייר מחדש
      $('sTpl').value = d.tpl;
      document.querySelectorAll('.tpls .tpl').forEach(function (b) { b.setAttribute('aria-checked', b === t); });
      $('tplPeek').href = '/catalog/' + C.slug + '/?tpl=' + d.tpl;
      var pb = $('palBox'); if (pb) pb.hidden = d.tpl !== 'classic';
      if ('template' in C) saveDesign({ template: d.tpl }, 'התבנית נשמרה ✓ השינוי כבר מופיע בעמוד');
    }
    else if (d.pal) {   // בחירת פלטה: מסמנים בלי לצייר מחדש, כדי לא לאבד שדות שעוד לא נשמרו
      $('sPal').value = d.pal;
      document.querySelectorAll('.pals .pal').forEach(function (b) { b.setAttribute('aria-checked', b === t); });
      $('palPeek').href = '/catalog/' + C.slug + '/?palette=' + d.pal;
    }
    else if (d.copyaddr) { try { navigator.clipboard.writeText('https://shchuna.co.il/catalog/' + C.slug + '/').then(function () { t.textContent = 'הועתק ✓'; }, function () {}); } catch (err) {} }
  });
  document.addEventListener('submit', function (e) {
    if (!C) return;
    var id = e.target.id;
    if (id === 'itemForm') { e.preventDefault(); if (!state.busy) saveItem(); }
    else if (id === 'catForm') { e.preventDefault(); addCat(); }
    else if (id === 'catRename') { e.preventDefault(); renameCat(); }
    else if (id === 'menuForm') { e.preventDefault(); if (!state.busy) saveMenu(); }
    else if (id === 'extraForm') { e.preventDefault(); addExtra(); }
    else if (id === 'setForm') { e.preventDefault(); if (!state.busy) saveSettings(); }
  });
  document.addEventListener('input', function (e) { if (!C) return; if (e.target.dataset && e.target.dataset.gn) { var gi = $('gin_' + e.target.dataset.gn); if (gi && e.target.value !== '') gi.checked = true; return; } if (state.tab === 'orders' && ordInput(e)) return; if (e.target.id === 'aq') { state.q = e.target.value; render(); } });
  function saveInlinePrice(el) {
    var id = el.dataset.iprice, it = itemOf(id); if (!it) return;
    var raw = el.value.trim().replace(',', '.').replace(/[₪\s]/g, ''), price = raw === '' ? null : Number(raw);
    if ((price === null && it.price == null) || price === Number(it.price)) { el.value = it.price == null ? '' : it.price; return; }
    if (price !== null && !(price >= 0 && price <= 1000000)) { toast('המחיר צריך להיות מספר, למשל 12.90'); el.value = it.price == null ? '' : it.price; el.focus(); return; }
    if (price !== null && it.sale_price != null && !(it.sale_price < price)) { toast('המחיר צריך להיות גבוה ממחיר המבצע (' + fmt(it.sale_price) + ')'); el.value = it.price; return; }
    if (it.deal_qty != null && it.deal_price != null && (price === null || !(Number(it.deal_price) < Number(it.deal_qty) * price))) { toast('יש לפריט מבצע כמות (' + dealLbl(it) + ') — המחיר הזה לא מתאים לו. משנים בכרטיס הפריט'); el.value = it.price == null ? '' : it.price; return; }
    if (price === null && it.sale_price != null) { toast('יש לפריט מחיר מבצע — קודם מוחקים את המבצע בכרטיס הפריט'); el.value = it.price; return; }
    el.classList.remove('ok'); el.classList.add('busy');
    sb.from('bizcat_items').update({ price: price, updated_at: now() }).eq('id', id).then(function (r) {
      ok(r); it.price = price; el.classList.remove('busy'); el.classList.add('ok'); el.value = price == null ? '' : price;
      toast('המחיר של ' + it.name + ' עודכן: ' + (price == null ? 'לפי פנייה' : fmt(price)));
      setTimeout(function () { el.classList.remove('ok'); }, 1600);
    }, function () { el.classList.remove('busy'); el.value = it.price == null ? '' : it.price; toast('העדכון לא הצליח. נסו שוב.'); });
  }
  document.addEventListener('keydown', function (e) {
    if (!e.target.dataset || !e.target.dataset.iprice) return;
    if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); }   // השמירה ב־change
    else if (e.key === 'Escape') { var it = itemOf(e.target.dataset.iprice); e.target.value = it && it.price != null ? it.price : ''; e.target.blur(); }
  });
  document.addEventListener('change', function (e) {
    if (C && e.target.dataset && e.target.dataset.iprice) { saveInlinePrice(e.target); return; }
    if (C && e.target.id === 'sMenuTxt') { saveDesign({ design: Object.assign({}, C.design || {}, { menu_images: !e.target.checked }) }, 'נשמר ✓'); return; }
    if (!C) return;
    var md = e.target.dataset || {};
    if (md.gon) { var gn = $('g_' + md.gon); if (e.target.checked && gn && !gn.value) gn.value = '1'; return; }
    if (e.target.id === 'oSt') { askMsg(e.target.value); return; }
    if (e.target.id === 'acat') { state.cat = e.target.value; render(); }
    else if (e.target.id === 'fImgs' && e.target.files.length) addImages(e.target.files);
    else if (e.target.id === 'sLogo' && e.target.files.length) uploadLogo(e.target.files[0]);
    else if (e.target.id === 'sHero' && e.target.files.length) uploadHero(e.target.files[0]);
  });
  document.addEventListener('shchuna:auth', function (e) {
    var u = e.detail && e.detail.user;
    if (u && !user) boot();
    else if (!u && user) { user = null; C = null; boot(); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
