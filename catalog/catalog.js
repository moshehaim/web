/* קטלוג בשכונה — העמוד הציבורי.
 * כתובת: /catalog/<slug>/ (או /catalog/?c=<slug>). הנתונים מטבלאות bizcat_* (נפרדות מהאפליקציה), קריאה אחת דרך REST.
 * אורח רואה רק קטלוג שפורסם ופריטים גלויים (RLS). בעל העסק המחובר רואה גם קטלוג שעוד לא פורסם — כתצוגה מקדימה.
 */
(function () {
  'use strict';
  var SB_URL = 'https://mebomrqnfnbqijiuawdh.supabase.co';
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1lYm9tcnFuZm5icWlqaXVhd2RoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzkxOTc3MDEsImV4cCI6MjA1NDc3MzcwMX0.OSpzG4pnsgIiOEefWK0Z29ZHOo12bIhp0QXTdk2Hsg4';
  var SK = 'sb-mebomrqnfnbqijiuawdh-auth-token';

  var ICONS = {
    'הכל': '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    'מתנפחים': '<path d="M3 20V11l2.5-2.5L8 11V8.5l2-2 2 2 2-2 2 2V11l2.5-2.5L21 11v9z"/><path d="M10 20v-4a2 2 0 0 1 4 0v4"/><path d="M6.5 14h1M16.5 14h1"/>',
    'מתנפחים רטובים': '<path d="M12 3c-3 4.2-6 7.2-6 11a6 6 0 0 0 12 0c0-3.8-3-6.8-6-11z"/><path d="M9 14.5a3 3 0 0 0 3 3"/>',
    'אטרקציות': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    'דוכני מזון': '<path d="M7.5 10a4.5 4.5 0 0 1 9 0z"/><path d="M7.5 10L12 21l4.5-11"/><path d="M9.5 13.5l5 0M10.6 16.5h2.8"/>',
    'ציוד מטבח': '<path d="M4 10h16"/><path d="M5 10v7a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7"/><path d="M9 10V8.5a3 3 0 0 1 6 0V10"/><path d="M2 12h2M20 12h2"/>',
    'חימום': '<path d="M12 3c1 4 5.5 5.5 5.5 10.5a5.5 5.5 0 0 1-11 0c0-3 2-4.5 2.5-7 1.8 1.2 2.7 3 2.7 5"/>',
    'איוורור וקירור': '<circle cx="12" cy="11" r="1.6"/><path d="M12 9.4C11.6 5.6 13.4 3.8 15.3 4.6s1.2 3.8-2.1 5.6"/><path d="M13.5 12C16.8 14 17.7 16.4 16 17.6s-3.6-.6-4.1-4.2"/><path d="M10.4 11.6C6.8 13 4.5 12.3 4.4 10.3s2.6-2.6 5.9-1"/><path d="M12 13v5M8.5 21h7"/>',
    'הגברה': '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><circle cx="12" cy="14.5" r="3.5"/><circle cx="12" cy="7" r="1.3"/>',
    'תאורה': '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c1 1 1 2.2 1 3.5h6c0-1.3 0-2.5 1-3.5A6 6 0 0 0 12 3z"/>',
    'ריהוט': '<path d="M4.5 11V8a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v3"/><path d="M2 13.5a2 2 0 0 1 4 0V15h12v-1.5a2 2 0 0 1 4 0V18H2z"/><path d="M5 18v2.5M19 18v2.5"/>',
    'שולחנות בר': '<ellipse cx="12" cy="6" rx="8" ry="2.5"/><path d="M12 8.5V19"/><path d="M8 21h8"/>',
    'הצללה ואוהלים': '<path d="M2.5 12A9.5 9.5 0 0 1 21.5 12z"/><path d="M12 2.5V21"/><path d="M9 21h6"/><path d="M7 12c0-4 2-7.5 5-9.5M17 12c0-4-2-7.5-5-9.5"/>',
    'שונות': '<rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M2.5 9h19V6.5H2.5z"/><path d="M12 6.5v14"/><path d="M12 6.5C10 3 7 3.5 7.5 5.3S11 6.5 12 6.5c1 0 4-.2 4.5-1.2S14 3 12 6.5z"/>'
  };
  /* קטגוריה שאין לה ציור משלה מקבלת תיבה כללית */
  var ICON_DEFAULT = '<path d="M3.5 8L12 3.5 20.5 8v8L12 20.5 3.5 16z"/><path d="M3.5 8L12 12.5 20.5 8M12 12.5v8"/>';
  /* בפלטת קרם־זהב הקטגוריות מקבלות גוונים חמים ושקטים במקום צבעי הפסטל */
  var TINTS_WARM = ['#F3E3C3', '#EAD9BC', '#F5E9D2', '#E6D3B1', '#F0DFC6', '#EBDCC4', '#F7ECD9', '#E3D2B4'];
  var TINTS_COOL = ['#E3E8EF', '#D6DDE7', '#ECEFF4', '#DCE2EA', '#E8ECF1', '#D0D8E2', '#F0F2F6', '#DFE5EC'];
  /* פלטות שהפתיחה שלהן כהה וממורכזת */
  var DARK_HERO = { gold: 1, slate: 1 };
  var TINTS = ['#FFE08A', '#A8E0F5', '#D9C8FF', '#FFC2AE', '#F6D9C4', '#FFD1A8', '#B5EBD9', '#D4DCF2', '#C9D6FF', '#F1E3C8', '#E9E1D2', '#CFEBC9', '#E3E6EC'];
  var ALL = '__all', SALE = '__sale';
  /* מבצעים: הורדת מחיר (sale_price) ומבצע כמות (deal_qty + deal_price). המתג גם ב-manage.js */
  var SALES_ON = true;
  var ICON_SALE = '<path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/>';
  function ico(inner) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>'; }
  function icon(name) { return ico(ICONS[name] || ICON_DEFAULT); }
  var SVG_PLUS = ico('<path d="M12 5v14M5 12h14"/>'), SVG_CHECK = ico('<path d="M5 12.5l4.5 4.5L19 7.5"/>');
  var SVG_PREV = ico('<path d="M9 6l6 6-6 6"/>'), SVG_NEXT = ico('<path d="M15 6l-6 6 6 6"/>');

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n) { n = Number(n); return n.toLocaleString('he-IL', n % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {}) + ' ₪'; }   // 21.9 → 21.90
  function bySort(a, b) { return (a.sort_order - b.sort_order) || (a.created_at < b.created_at ? -1 : 1); }

  var C = null, cats = [], items = [], catById = {}, itemById = {};
  var state = { cat: ALL, q: '', picked: [], qty: {}, note: {}, del: { how: '', addr: '', when: '' }, open: null, img: 0 };
  var LIST_KEY = '', PLAN = 'plus';
  /* מה כלול בכל מסלול (אותם מספרים גם ב-manage.js) */
  var LIMITS = { basic: { items: 40, images: 3 }, plus: { items: 100000, images: 6 } };

  /* ── כתובת ── */
  function meta(name) { var m = document.querySelector('meta[name="' + name + '"]'); return m ? m.getAttribute('content') || '' : ''; }
  function slugFromUrl() {
    var fixed = meta('bizcat-slug'); if (fixed) return fixed.toLowerCase();   // עמוד הדגמה: הכתובת אינה ה-slug
    var q = new URLSearchParams(location.search).get('c');
    if (q) return q.toLowerCase();
    var parts = location.pathname.split('/').filter(Boolean);
    var i = parts.indexOf('catalog');
    var s = i >= 0 ? parts[i + 1] : '';
    return s && s !== 'index.html' && s !== 'manage' ? s.toLowerCase() : '';
  }

  /* ── נתונים ── */
  /* כפתור "ניהול" לבעל העסק ולצוות בלבד: מופיע רק כשמחוברים לשכונה באותו מכשיר והחשבון יכול לערוך את הקטלוג.
     לקוחות לא רואים אותו. בתצוגה מקדימה ובהדגמה כבר יש קישור למסך הניהול בפס העליון. */
  function ownerBtn() {
    if (C.is_demo || C.is_published === false || document.getElementById('ownBtn')) return;
    var tok = sessionToken(); if (!tok) return;
    fetch(SB_URL + '/rest/v1/rpc/bizcat_can_edit', { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_catalog_id: C.id }) })
      .then(function (r) { return r.ok ? r.json() : false; }).then(function (can) {
        if (can !== true) return;
        var a = document.createElement('a'); a.id = 'ownBtn'; a.className = 'ownbtn'; a.href = '/catalog/manage/';
        a.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>ניהול';
        a.setAttribute('aria-label', 'מסך הניהול של העמוד (רק אתם רואים את הכפתור)');
        document.body.appendChild(a);
      }).catch(function () {});
  }
  function sessionToken() {
    try {
      var raw = localStorage.getItem(SK) || localStorage.getItem('flutter.' + SK); if (!raw) return null;
      var s = JSON.parse(raw); if (typeof s === 'string') s = JSON.parse(s);
      if (!s || !s.access_token) return null;
      var exp = s.expires_at;
      if (!exp) { try { exp = JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp; } catch (e) { exp = 0; } }
      return exp && exp * 1000 > Date.now() + 30000 ? s.access_token : null;
    } catch (e) { return null; }
  }
  function fetchCatalog(slug, token) {
    /* '*' ולא רשימת עמודות: כך עמודה חדשה בקטלוג (שאלות נפוצות, תמונת פתיחה) לא שוברת את העמוד לפני/אחרי העדכון */
    var sel = '*,' +
      'bizcat_categories(id,name,sort_order,created_at),' +
      'bizcat_items(*,bizcat_images(image_url,thumb_url,sort_order,created_at))';
    return fetch(SB_URL + '/rest/v1/bizcat_catalogs?slug=eq.' + encodeURIComponent(slug) + '&select=' + encodeURIComponent(sel), {
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + (token || SB_KEY) }
    }).then(function (r) {
      if (r.status === 401 && token) return fetchCatalog(slug, null);   // סשן שפג — ממשיכים כאורח
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (rows) {
      if (rows && rows.length) return rows[0];
      if (token) return fetchCatalog(slug, null);
      return null;
    });
  }

  function showState(title, text, withLink) {
    $('siteView').hidden = true;
    $('state').hidden = false;
    var sl = (C && C.slug) || slugFromUrl();
    $('stateMsg').innerHTML = '<h1>' + esc(title) + '</h1><p>' + esc(text) + '</p>' + (withLink ? '<a class="btn btn-blue" href="https://shchuna.co.il">לאתר שכונה</a>' : '') +
      '<p class="stfoot"><a href="/catalog/accessibility/' + (/^[a-z0-9-]{2,40}$/.test(sl || '') ? '?c=' + sl : '') + '">הצהרת נגישות</a></p>';
  }

  /* ── הכנת הנתונים ── */
  function prepare(row) {
    C = row;
    cats = (row.bizcat_categories || []).slice().sort(bySort);
    /* מסלול: basic / plus. קטלוג בלי העמודה (לפני העדכון במסד) נחשב מורחב. כרגע כל הקטלוגים במסלול אחיד (plus); הענף הבסיסי נשאר לשימוש עתידי. */
    PLAN = row.plan === 'basic' ? 'basic' : 'plus';
    var pv = new URLSearchParams(location.search).get('palette');   // ?palette=gold — הצצה בפלטה אחרת בלי לשמור
    if (pv && /^[a-z]{2,12}$/.test(pv)) row.palette = pv;
    if (PLAN === 'basic') { row.palette = 'blue'; row.hero_image_url = null; row.header_image_url = null; row.faq = []; }   // הבסיסי: סגנון אחד, בלי לוגו/תמונת פתיחה/שאלות
    var tints = row.palette === 'gold' ? TINTS_WARM : row.palette === 'slate' ? TINTS_COOL : TINTS;
    cats.forEach(function (c, i) { c.tint = tints[i % tints.length]; catById[c.id] = c; });
    items = (row.bizcat_items || []).filter(function (i) { return !i.is_hidden && catById[i.category_id]; });
    items.forEach(function (i) {
      i.cat = catById[i.category_id];
      i.images = (i.bizcat_images || []).slice().sort(bySort).slice(0, LIMITS[PLAN].images);
      if (PLAN === 'basic') i.is_featured = false;
      i.desc = i.description || '';
      /* מבצע: מחיר מבצע נמוך מהמחיר הרגיל. eff = המחיר שמשלמים בפועל */
      /* מבצע כמות (ירקן / קצב / חנות): deal_qty יחידות־מחיר ב־deal_price, למשל 2 מארזים ב־70 או 3 ק"ג ב־20. גובר על הורדת מחיר */
      i.deal = SALES_ON && QTY() && i.price != null && Number(i.deal_qty) > 0 && Number(i.deal_price) > 0 && Number(i.deal_price) < Number(i.deal_qty) * Number(i.price) - 0.001;
      i.sale = !i.deal && SALES_ON && i.price != null && i.sale_price != null && Number(i.sale_price) < Number(i.price);
      i.promo = i.sale || i.deal;
      i.eff = i.sale ? Number(i.sale_price) : i.price;
      itemById[i.id] = i;
    });
    /* סדר התצוגה: לפי סדר הקטגוריות, ובתוך קטגוריה לפי סדר הפריטים */
    items.sort(function (a, b) { return a.cat === b.cat ? bySort(a, b) : bySort(a.cat, b.cat); });
    items = items.slice(0, LIMITS[PLAN].items);
    itemById = {}; items.forEach(function (i) { itemById[i.id] = i; });
    cats = cats.filter(function (c) { return items.some(function (i) { return i.category_id === c.id; }); });
    LIST_KEY = 'bizcat-list-' + row.slug;
    try { var s = JSON.parse(localStorage.getItem(LIST_KEY) || 'null'); if (Array.isArray(s)) state.picked = s.filter(function (id) { return itemById[id]; }); } catch (e) {}
    try { var sq = JSON.parse(localStorage.getItem(LIST_KEY + '-q') || 'null'); if (sq) { state.qty = sq.q || {}; state.note = sq.n || {}; if (sq.d) state.del = Object.assign(state.del, sq.d); } } catch (e) {}
  }
  function savePicks() { try { localStorage.setItem(LIST_KEY, JSON.stringify(state.picked)); localStorage.setItem(LIST_KEY + '-q', JSON.stringify({ q: state.qty, n: state.note, d: state.del })); } catch (e) {} }

  /* ── סוג הקטלוג קובע את ההתנהגות: properties / catering / events / products / weight ──
     מוצרים ומכירה במשקל: כמות לכל פריט (במשקל — לפי יחידת הפריט: ק"ג / 100 גרם / יחידה / מארז), והערה לכל פריט במשקל */
  function KIND() { return C.kind || (C.event_form ? 'catering' : 'products'); }
  function QTY() { return KIND() === 'weight' || KIND() === 'products'; }
  /* עגלה: במחשב טור קבוע בצד שמאל ("ההזמנה שלי"), בטלפון פס תחתון עם "הצג הזמנה" */
  function CART() { return QTY() || KIND() === 'catering'; }
  var UNIT_TXT = { kg: 'ק"ג', '100g': '100 גרם', unit: 'יחידה', pack: 'מארז' }, UNIT_PER = { kg: 'לק"ג', '100g': 'ל־100 גרם', unit: 'ליחידה', pack: 'למארז' };
  var UNIT_STEP = { kg: 0.5, '100g': 1, unit: 1, pack: 1 };
  function unitOf(it) { return KIND() === 'weight' ? (UNIT_TXT[it.unit] ? it.unit : 'unit') : 'unit'; }
  function stepOf(it) { var st = Number(it.step); return st > 0 ? st : UNIT_STEP[unitOf(it)]; }
  function firstQty(it) { return unitOf(it) === 'kg' ? Math.max(1, stepOf(it)) : stepOf(it); }
  function qtyOf(it) { var q = Number(state.qty[it.id]); return q > 0 ? q : firstQty(it); }
  function num(n) { return String(Math.round(n * 1000) / 1000).replace(/\.0+$/, ''); }
  function qtyTxt(it, q) {
    if (KIND() !== 'weight') return q === 1 ? 'יחידה אחת' : num(q) + ' יחידות';
    var u = unitOf(it);
    if (u === 'kg') return q === 0.5 ? 'חצי ק"ג' : num(q) + ' ק"ג';
    if (u === '100g') return q * 100 >= 1000 ? num(q / 10) + ' ק"ג' : num(q * 100) + ' גרם';
    if (u === 'pack') return q === 1 ? 'מארז אחד' : num(q) + ' מארזים';
    return q === 1 ? 'יחידה אחת' : num(q) + ' יחידות';
  }
  function unitPer(it) { return KIND() === 'weight' ? UNIT_PER[unitOf(it)] : (C.price_unit || ''); }
  /* משלוח (מכירה במשקל ומוצרים): delivery_mode נקבע בהקמה (pickup / both / delivery); המחיר, משלוח חינם, מינימום ואזורים — בעל העסק */
  function DMODE() { return QTY() && ['pickup', 'both', 'delivery'].indexOf(C.delivery_mode) >= 0 ? C.delivery_mode : null; }
  function DCONF() { var d = C.delivery || {}; return { fee: Number(d.fee) || 0, free: Number(d.free_from) || 0, min: Number(d.min) || 0, areas: String(d.areas || '').trim() }; }
  function howNow() { var m = DMODE(); return m === 'both' ? (state.del.how === 'delivery' ? 'delivery' : 'pickup') : m; }
  function dFee(sub) { var c = DCONF(); return howNow() !== 'delivery' ? 0 : c.free && sub >= c.free ? 0 : c.fee; }
  function dealN(it, q) { return it.deal ? Math.floor(q / Number(it.deal_qty) + 1e-9) : 0; }
  function lineTotal(it) {
    if (it.price == null) return null;
    var q = QTY() ? qtyOf(it) : 1, n = dealN(it, q);
    return n ? n * Number(it.deal_price) + (q - n * Number(it.deal_qty)) * Number(it.price) : Number(it.eff) * q;
  }
  function dealTxt(it) {   // "2 ב־70 ₪" / "3 ק"ג ב־20 ₪" / "500 גרם ב־20 ₪"
    var u = unitOf(it), dq = Number(it.deal_qty);
    return (u === 'kg' || u === '100g' ? qtyTxt(it, dq) : num(dq)) + ' ב־' + fmt(Number(it.deal_price));
  }
  function dealNudge(it) {   // בסל: כמה חסר למבצע הבא
    if (!it.deal) return '';
    var q = qtyOf(it), dq = Number(it.deal_qty), r = Math.round((q - dealN(it, q) * dq) * 1000) / 1000;
    if (r <= 0) return '<span class="dnudge on">מבצע ' + esc(dealTxt(it)) + ' ✓</span>';
    var u = unitOf(it), miss = Math.round((dq - r) * 1000) / 1000;
    var more = esc(u === 'kg' || u === '100g' ? qtyTxt(it, miss) : num(miss));
    return dealN(it, q) ? '<span class="dnudge on">מבצע ' + esc(dealTxt(it)) + ' ✓ · עוד ' + more + ' למבצע נוסף</span>'
      : '<span class="dnudge">עוד ' + more + ' ותקבלו מבצע ' + esc(dealTxt(it)) + '</span>';
  }
  function setQty(id, dir) {
    var it = itemById[id]; if (!it) return;
    if (state.picked.indexOf(id) < 0) { if (dir > 0) toggle(id); return; }   // מ־0: הפלוס מוסיף
    var st = stepOf(it), q = Math.round((qtyOf(it) + dir * st) * 1000) / 1000;
    if (q < st - 1e-9) return toggle(id);   // מתחת לכמות המינימלית — יוצא מהרשימה
    if (q > 999) return;
    state.qty[id] = q; savePicks();
    keepFocus(function () { renderGrid(); renderBar(); });
    announce(it.name + ': ' + qtyTxt(it, q));
  }

  /* ── מסגרת העמוד (פעם אחת) ── */
  /* ── נגישות: הכרזות לקורא מסך, שמירת פוקוס אחרי ציור מחדש, פוקוס כלוא בחלון, גלילה לפי העדפת התנועה ── */
  var SMOOTH = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'auto' : 'smooth';
  var liveT = null;
  function announce(msg) {
    var l = $('live');
    if (!l) { l = document.createElement('div'); l.id = 'live'; l.className = 'sr'; l.setAttribute('role', 'status'); l.setAttribute('aria-live', 'polite'); document.body.appendChild(l); }
    clearTimeout(liveT); l.textContent = '';
    liveT = setTimeout(function () { l.textContent = msg; }, 60);
  }
  var FOCUS_KEYS = ['data-qplus', 'data-qminus', 'data-note', 'data-mtog', 'data-mpick', 'data-add', 'data-cat', 'data-open', 'data-remove', 'data-img', 'data-pimg', 'data-popen', 'data-ptab', 'data-pf', 'data-pclear', 'data-pagent'];
  /* מריץ fn (שמצייר מחדש חלק מהעמוד) ומחזיר את הפוקוס לאותו כפתור בציור החדש. fallback: אלמנט לפוקוס אם הכפתור נעלם */
  function keepFocus(fn, fallback) {
    var a = document.activeElement, sel = null;
    if (a && a !== document.body) {
      for (var i = 0; i < FOCUS_KEYS.length; i++) if (a.hasAttribute(FOCUS_KEYS[i])) { sel = '[' + FOCUS_KEYS[i] + '="' + String(a.getAttribute(FOCUS_KEYS[i])).replace(/["\\]/g, '') + '"]'; break; }
      var box = a.closest('[id]'); if (sel && box && box !== a) sel = '#' + box.id + ' ' + sel;
    }
    fn();
    if (!sel || (document.activeElement && document.activeElement !== document.body && document.contains(document.activeElement))) return;
    var t = document.querySelector(sel);
    if (!t || t.hidden || t.offsetParent === null) t = typeof fallback === 'function' ? fallback() : fallback;
    if (t && t.focus) t.focus({ preventScroll: true });
  }
  function trapTab(e, box) {
    if (e.key !== 'Tab' || !box) return;
    var f = [].filter.call(box.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex="0"]'), function (x) { return !x.hidden && x.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (!box.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  /* מעבר לאזור בעמוד: גלילה ופוקוס, כדי שהמקלדת תמשיך משם */
  function goTo(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: SMOOTH, block: 'start' });
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
  function countTxt(n) { return n ? (n === 1 ? 'נמצא פריט אחד' : 'נמצאו ' + n + ' פריטים') : 'לא נמצאו פריטים'; }
  function waUrl(text) { return 'https://wa.me/' + C.whatsapp + (text ? '?text=' + encodeURIComponent(text) : ''); }
  function renderFrame() {
    var W = C.items_word || 'פריטים', U = C.price_unit || '';
    $('wrap').setAttribute('data-palette', C.palette || 'blue');
    document.title = C.title + ' | קטלוג בשכונה';
    var md = document.querySelector('meta[name=description]'); if (md) md.setAttribute('content', (C.description || C.title) + ' — קטלוג בשכונה');
    $('bizName').textContent = C.title; $('bizName2').textContent = C.title;
    var mark = C.header_image_url ? '<img src="' + esc(C.header_image_url) + '" alt="">' : icon(cats[0] ? cats[0].name : '');
    $('logoMark').innerHTML = mark; $('logoMark2').innerHTML = mark;
    /* כותרת: החלק שאחרי הפסיק האחרון מודגש בצבע, עם קו מתחתיו */
    var hl = C.headline || C.title, cut = hl.lastIndexOf(', ');
    $('headline').innerHTML = cut > 0
      ? esc(hl.slice(0, cut + 2)) + '<span>' + esc(hl.slice(cut + 2)) + '<svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true"><path d="M4 10C60 2 140 2 196 7" fill="none" stroke="#FFC93C" stroke-width="5" stroke-linecap="round"/></svg></span>'
      : esc(hl);
    $('heroDesc').textContent = C.description || ''; $('heroDesc').hidden = !C.description;
    $('heroArea').textContent = C.service_area ? 'אזור שירות: ' + C.service_area : ''; $('heroArea').hidden = !(C.service_area || '').trim();
    /* פתיחה קומפקטית: התיאור ואזור השירות בשורה אחת, והבאנר מעל כפתורי הניווט (מיד אחרי שם העסק) */
    if (C.description && (C.service_area || '').trim()) { $('heroDesc').textContent = C.description + ' · אזור שירות: ' + C.service_area; $('heroArea').hidden = true; }
    var nav = document.querySelector('.nav'), ban = document.querySelector('.banner');
    if (nav && ban && ban.nextSibling !== nav) ban.parentNode.insertBefore(nav, ban.nextSibling);
    document.querySelectorAll('[data-w]').forEach(function (el) { el.textContent = el.getAttribute('data-w').replace('{W}', W); });
    $('q').setAttribute('placeholder', 'חיפוש ' + W + '…');
    $('perkCats').textContent = cats.length + ' קטגוריות';
    $('perkPrice').textContent = 'מחירים שקופים' + (U ? ' ' + U : '');
    $('note').textContent = (U ? 'המחירים ' + U + '. ' : '') + 'בוחרים כמה פריטים, שולחים את הרשימה בוואטסאפ, וסוגרים ישירות מול העסק.';
    $('dUnit').textContent = U;
    var hasWa = !!C.whatsapp;
    document.querySelectorAll('[data-wa]').forEach(function (a) { a.hidden = !hasWa; if (hasWa) a.href = waUrl('שלום, הגעתי מהקטלוג שלכם ב"שכונה".'); });
    var hwa = document.querySelector('.headcontact [data-wa]'); if (hwa) hwa.setAttribute('aria-label', 'שלחו לנו בוואטסאפ – ' + C.title + ' (נפתח בחלון חדש)');
    document.querySelectorAll('[data-a11y]').forEach(function (a) { a.href = '/catalog/accessibility/?c=' + encodeURIComponent(C.slug); });
    var tel = String(C.phone || '').replace(/[^0-9+]/g, '');
    document.querySelectorAll('[data-phone]').forEach(function (a) { a.hidden = !tel; a.href = 'tel:' + tel; a.setAttribute('aria-label', 'חיוג לעסק'); });
    document.querySelectorAll('[data-phone-txt]').forEach(function (s) { s.textContent = C.show_phone ? C.phone : 'חיוג'; });
    document.querySelectorAll('[data-phone-wrap]').forEach(function (s) { s.hidden = !tel || !hasWa; });
    $('send').hidden = !hasWa;
    var cs = $('circles').children;
    for (var i = 0; i < cs.length; i++) { var c = cats[i]; cs[i].hidden = !c; if (c) { cs[i].style.background = c.tint; cs[i].innerHTML = icon(c.name); } }
    $('preview').hidden = C.is_published !== false;
    ownerBtn();
    /* פס הדגמה: רק בקטלוג ההדגמה, עם מעבר בין שני המסלולים */
    if (C.is_demo || C.slug === 'demo') { $('demoBar').hidden = false; $('demoBar').innerHTML = 'זו <b>הדגמה</b> של קטלוג בשכונה. העסק והפריטים לדוגמה בלבד.' +
      (C.event_form ? ' מסלול: <b>' + (C.orders_managed ? 'עם ניהול הזמנות' : 'וואטסאפ') + '</b>.' : '') +
      (C.kind === 'properties' ? '' : '<a href="/catalog/manage/?demo=' + encodeURIComponent(C.slug) + '">לראות את מסך הניהול ←</a>'); }
    /* פתיחה כהה וממורכזת: בפלטת קרם־זהב, או כשהעסק העלה תמונת פתיחה */
    var hero = document.querySelector('.banner'), img = C.hero_image_url || '';
    hero.classList.toggle('hero-dark', !!DARK_HERO[C.palette] || !!img);
    hero.style.backgroundImage = img ? 'linear-gradient(rgba(22,17,12,.7), rgba(22,17,12,.8)), url("' + String(img).replace(/["\\\n]/g, '') + '")' : '';
    /* איך זה עובד */
    $('howSteps').innerHTML = (KIND() === 'weight' ? [
      ['בוחרים כמות', 'מוסיפים מה שצריך ובוחרים כמה: חצי קילו, קילו, או יחידות.' + (C.item_notes ? ' אפשר להוסיף הערה לכל מוצר.' : '')],
      ['שולחים בוואטסאפ', 'ההזמנה נשלחת אלינו מסודרת, עם המשקלים והמחיר המשוער.'],
      ['מקבלים מוכן', 'המחיר הסופי לפי שקילה. מתאמים איתנו איסוף או משלוח.']
    ] : KIND() === 'products' ? [
      ['בוחרים מוצרים', 'מוסיפים לרשימה ובוחרים כמות לכל מוצר.'],
      ['שולחים בוואטסאפ', 'הרשימה נשלחת אלינו בהודעה מסודרת, עם הכמויות והמחירים.'],
      ['מתאמים איסוף או משלוח', 'חוזרים אליכם לאישור, וסוגרים ישירות איתנו. בלי תשלום דרך האתר.']
    ] : [
      ['בוחרים מהקטלוג', 'עוברים על ה' + W + ', ומסמנים "הוספה לרשימה" בכל מה שמתאים לכם.'],
      ['שולחים בוואטסאפ', 'בלחיצה אחת הרשימה נשלחת אלינו בהודעה מסודרת, עם המחירים.'],
      ['סוגרים ישירות איתנו', 'חוזרים אליכם, מתאמים תאריך ופרטים, וסוגרים. בלי תשלום דרך האתר.']
    ]).map(function (s, i) { return '<li><span class="num">' + (i + 1) + '</span><div><b>' + esc(s[0]) + '</b><p>' + esc(s[1]) + '</p></div></li>'; }).join('');
    /* שאלות נפוצות — רק אם העסק מילא */
    var faq = Array.isArray(C.faq) ? C.faq.filter(function (f) { return f && f.q && f.a; }) : [];
    $('faq').hidden = !faq.length;
    document.querySelectorAll('[data-go="faq"]').forEach(function (b) { b.hidden = !faq.length; });
    $('faqList').innerHTML = faq.map(function (f) { return '<details><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>'; }).join('');
  }

  /* ── רשימות ── */
  function renderCats() {
    var html = '<button type="button" class="tile" data-cat="' + ALL + '" aria-pressed="' + (state.cat === ALL) + '"><span class="disc" style="background:var(--soft)">' + icon('הכל') + '</span>הכל</button>';
    if (items.some(function (i) { return i.promo; })) html += '<button type="button" class="tile sale" data-cat="' + SALE + '" aria-pressed="' + (state.cat === SALE) + '"><span class="disc">' + ico(ICON_SALE) + '</span>מבצעים</button>';
    else if (state.cat === SALE) state.cat = ALL;
    html += cats.filter(function (c) { return items.some(function (i) { return i.category_id === c.id; }); }).map(function (c) {
      /* תמונת הקטגוריה: התמונה הראשית של הפריט הראשון בקטגוריה שיש לו תמונה. אין כזה: אייקון */
      var first = items.filter(function (i) { return i.category_id === c.id && i.images.length; })[0], im = first && first.images[0];
      return '<button type="button" class="tile" data-cat="' + c.id + '" aria-pressed="' + (c.id === state.cat) + '"><span class="disc' + (im ? ' photo' : '') + '" style="background:' + c.tint + '">' +
        (im ? '<img src="' + esc(im.thumb_url || im.image_url) + '" alt="" loading="lazy" decoding="async">' : icon(c.name)) + '</span>' + esc(c.name) + '</button>';
    }).join('');
    $('cats').innerHTML = html;
  }
  function priceHTML(it, U) {
    return it.price == null ? '<div class="cprice ask"><b>מחיר לפי פנייה</b></div>'
      : '<div class="cprice' + (it.sale ? ' sale' : '') + '"><b>' + fmt(it.eff) + '</b>' + (it.sale ? '<s><span class="sr">במקום </span>' + fmt(it.price) + '</s>' : '') + (U ? '<span>' + esc(U) + '</span>' : '') + '</div>' +
        (it.deal ? '<div class="dealpill"><span aria-hidden="true">🎉</span> מבצע: ' + esc(dealTxt(it)) + '</div>' : '');
  }
  function cardHTML(it) {
    var on = state.picked.indexOf(it.id) >= 0, im = it.images[0];
    var pic = im ? '<img src="' + esc(im.thumb_url || im.image_url) + '" alt="" loading="lazy" decoding="async">' + (it.images.length > 1 ? '<span class="more">' + it.images.length + ' תמונות</span>' : '') : icon(it.cat.name);
    return '<article class="card">' +
      '<div class="open">' +
      '<div class="pic" style="background:' + it.cat.tint + '">' + pic + (it.promo ? '<span class="saletag">מבצע</span>' : '') + (MH(it) ? '<span class="mhtag">מהדרין</span>' : '') + '</div>' +
      '<div class="cbody"><h3><button type="button" class="olink" data-open="' + it.id + '">' + esc(it.name) + '</button></h3><p>' + esc(it.desc.split('\n')[0]) + '</p></div>' + priceHTML(it, unitPer(it)) +
      '</div>' +
      '<div class="cfoot">' + (QTY() ? stepperHTML(it) : '<button type="button" class="add" data-add="' + it.id + '" aria-pressed="' + on + '">' + (on ? SVG_CHECK + 'נבחר' : SVG_PLUS + 'הוספה לרשימה') + '</button>') + '</div>' +
      '</article>';
  }
  /* במשקל ובמוצרים: הבורר תמיד מופיע, ומתחיל מ־0 (לא ברשימה) */
  function zeroTxt(it) { var u = unitOf(it); return u === 'kg' ? '0 ק"ג' : u === '100g' ? '0 גרם' : '0'; }
  function stepperHTML(it, small) {
    var on = state.picked.indexOf(it.id) >= 0, q = on ? qtyOf(it) : 0, st = stepOf(it), out = false;
    return '<div class="qty' + (small ? ' sm' : '') + (on ? '' : ' zero') + '" role="group" aria-label="כמות: ' + esc(it.name) + '">' +
      '<button type="button" data-qminus="' + it.id + '"' + (on ? '' : ' aria-disabled="true"') + ' aria-label="' + (out ? 'הסרה מהרשימה: ' : 'פחות: ') + esc(it.name) + '">' + (out ? '<span aria-hidden="true">×</span>' : '<span aria-hidden="true">−</span>') + '</button>' +
      '<output>' + esc(on ? qtyTxt(it, q) : zeroTxt(it)) + '</output>' +
      '<button type="button" data-qplus="' + it.id + '" aria-label="יותר: ' + esc(it.name) + '"><span aria-hidden="true">+</span></button></div>';
  }
  /* מהדרין: מוצר שבשמו "מהדרין". כפתור "מהדרין בלבד" מסתיר את הרגילים רק בקטגוריות שיש בהן מהדרין (עלים), ושאר הקטגוריות לא נוגעות */
  function MH(it) { return /מהדרין/.test(it.name); }
  function mhCats() { var o = {}; items.forEach(function (i) { if (MH(i)) o[i.category_id] = true; }); return o; }
  var lastCount = 0;
  function renderGrid() {
    var q = state.q.trim().toLowerCase(), W = C.items_word || 'פריטים';
    var list = items.filter(function (it) {
      return (state.cat === ALL || (state.cat === SALE ? it.promo : it.category_id === state.cat)) &&
        (!q || it.name.toLowerCase().indexOf(q) >= 0 || it.desc.toLowerCase().indexOf(q) >= 0 || it.cat.name.toLowerCase().indexOf(q) >= 0);
    });
    var mc = mhCats(), mhRel = list.some(function (it) { return mc[it.category_id] && !MH(it); }) || (state.mh && list.some(MH));
    if (state.mh && mhRel) list = list.filter(function (it) { return !mc[it.category_id] || MH(it); });
    var mb = $('mhBtn');
    if (!mb && mhRel) { mb = document.createElement('button'); mb.type = 'button'; mb.id = 'mhBtn'; mb.className = 'mhbtn'; mb.setAttribute('data-mh', '1'); mb.innerHTML = '<span class="mhdot" aria-hidden="true"></span>מהדרין בלבד'; $('count').parentNode.appendChild(mb); }
    if (mb) { mb.hidden = !mhRel; mb.setAttribute('aria-pressed', String(!!state.mh)); }
    var feat = items.filter(function (i) { return i.is_featured; });
    $('featuredSec').hidden = !!q || state.cat !== ALL || !feat.length;
    $('featured').innerHTML = feat.map(cardHTML).join('');
    $('heading').textContent = q ? 'תוצאות עבור "' + state.q.trim() + '"' : state.cat === ALL ? 'כל ה' + W : state.cat === SALE ? 'מבצעים' : catById[state.cat].name;
    lastCount = list.length;
    /* "הכל" אצל ירקן / קצב / חנות: מחולק לקטגוריות (מבצעים ראשונים), בלי מספר פריטים. קטגוריה ריקה לא מופיעה */
    var grouped = QTY() && !q && state.cat === ALL && list.length;
    $('count').textContent = grouped ? '' : list.length === 1 ? 'פריט אחד' : list.length + ' פריטים';
    $('grid').className = grouped ? 'groups' : 'grid';
    if (grouped) {
      var secs = [], sales = list.filter(function (it) { return it.promo; });
      if (sales.length) secs.push({ id: SALE, name: 'מבצעים', its: sales });
      cats.forEach(function (c) { var its = list.filter(function (it) { return it.category_id === c.id; }); if (its.length) secs.push({ id: c.id, name: c.name, its: its }); });
      $('grid').innerHTML = secs.map(function (g, k) {
        return '<section class="gsec' + (g.id === SALE ? ' gsale' : '') + '" aria-labelledby="gh' + k + '"><div class="gsec-h"><h3 id="gh' + k + '">' + esc(g.name) + '</h3>' +
          (secs.length > 1 ? '<button type="button" class="gmore" data-cat="' + g.id + '">לכל ה' + esc(g.id === SALE ? 'מבצעים' : g.name) + ' <span aria-hidden="true">←</span></button>' : '') + '</div>' +
          '<div class="grid">' + g.its.map(cardHTML).join('') + '</div></section>';
      }).join('');
      return;
    }
    $('grid').innerHTML = list.length ? list.map(cardHTML).join('')
      : '<p class="empty">' + (items.length ? 'לא נמצאו פריטים. נסו מילה אחרת, או כתבו לנו בוואטסאפ ונבדוק.' : 'הקטלוג עדיין ריק. בקרוב יופיעו כאן פריטים.') + '</p>';
  }
  function pickedItems() { return state.picked.map(function (id) { return itemById[id]; }).filter(Boolean); }
  /* הערה לפריט — רק בקטלוג שהופעל לו (item_notes, נקבע בהקמה; קצב כן, ירקן לא). סגורה עד שלוחצים "+ הוספת הערה" */
  function NOTES() { return QTY() && !!C.item_notes; }
  var noteOpen = {};
  function noteHTML(i) {
    if (!NOTES()) return '';
    if (!noteOpen[i.id] && !(state.note[i.id] || '').trim())
      return '<button type="button" class="lnadd" data-nadd="' + i.id + '" aria-label="הוספת הערה ל' + esc(i.name) + '">+ הוספת הערה</button>';
    return '<label class="lnote"><span class="sr">הערה ל' + esc(i.name) + '</span><input data-note="' + i.id + '" maxlength="80" value="' + esc(state.note[i.id] || '') + '" placeholder="' + esc((C.design && C.design.note_hint) || 'למשל: טחון פעמיים, פרוס דק') + '"></label>';
  }
  function renderBar() {
    var picked = pickedItems(), total = 0, ask = 0;
    picked.forEach(function (i) { if (i.price == null) ask++; else total += lineTotal(i); });
    var cartM = $('bar').classList.contains('cart');
    $('bar').hidden = !picked.length && !cartM;
    $('bar').classList.toggle('is-empty', !picked.length);
    if (cartM && !picked.length) { setBarOpen(false); $('barTitle').textContent = ''; $('chips').innerHTML = '<p class="cempty">עוד לא בחרתם מוצרים. מוסיפים בלחיצה על +, וההזמנה תופיע כאן.</p>'; syncBar(); return; }
    $('barTitle').textContent = picked.length === 1 ? 'פריט אחד ברשימה' : picked.length + ' פריטים ברשימה';
    var U0 = C.price_unit ? ' ' + C.price_unit : '';
    if (QTY()) $('chips').innerHTML = picked.map(function (i) {
      return '<div class="lrow qrow"><i aria-hidden="true" style="background:' + i.cat.tint + '"></i>' +
        '<button type="button" class="ln" data-open="' + i.id + '">' + esc(i.name) + '</button>' +
        '<span class="lp">' + (i.price == null ? 'לפי פנייה' : (KIND() === 'weight' ? 'כ־' : '') + fmt(Math.round(lineTotal(i) * 100) / 100)) + '</span>' +
        stepperHTML(i, true) + dealNudge(i) +
        noteHTML(i) + '</div>';
    }).join('');
    else $('chips').innerHTML = picked.map(function (i) {
      return '<div class="lrow"><i aria-hidden="true" style="background:' + i.cat.tint + '"></i>' +
        '<button type="button" class="ln" data-open="' + i.id + '">' + esc(i.name) + '</button>' +
        '<span class="lp">' + (i.price == null ? 'לפי פנייה' : fmt(i.eff) + U0) + '</span>' +
        '<button type="button" class="lx" data-remove="' + i.id + '" aria-label="הסרה מהרשימה: ' + esc(i.name) + '"><span aria-hidden="true">×</span></button></div>';
    }).join('');
    if (!picked.length) setBarOpen(false);
    total = Math.round(total * 100) / 100;
    SUBTOTAL = total;
    if (DMODE()) { paintDeliv(total); total = Math.round((total + dFee(total)) * 100) / 100; }
    var totalTxt = fmt(total) + (ask ? ' + ' + (ask === 1 ? 'פריט אחד' : ask + ' פריטים') + ' לפי פנייה' : '');
    $('total').textContent = totalTxt;
    $('barTitle').textContent = QTY() ? (picked.length === 1 ? 'מוצר אחד' : picked.length + ' מוצרים') + ' · ' + totalTxt : $('barTitle').textContent;
    LAST_TOTAL = totalTxt; setSendHref();
    if (C.event_form) { $('send').textContent = 'המשך להזמנה'; $('send').removeAttribute('target'); $('send').setAttribute('href', '#order'); $('total').parentNode.hidden = true; }   /* קייטרינג: בלי סה"כ — העסק מתמחר */
    syncBar();
  }
  var LAST_TOTAL = '', SUBTOTAL = 0;
  function delivMsg() {
    var h = howNow(), fee = dFee(SUBTOTAL);
    if (h !== 'delivery') return '\nאופן קבלה: איסוף עצמי';
    return '\nאופן קבלה: משלוח' + '\nכתובת: ' + state.del.addr.trim() + '\nדמי משלוח: ' + (fee ? fmt(fee) : 'חינם');
  }
  function cartMsg(no) {
    var picked = pickedItems(), totalTxt = LAST_TOTAL, W8 = KIND() === 'weight';
    return 'שלום, הגעתי מהקטלוג שלכם ב"שכונה". ' + (no ? 'שלחתי הזמנה מספר ' + no + ':\n' : 'אשמח להזמין:\n') +
        picked.map(function (i, n) {
          var note = NOTES() && (state.note[i.id] || '').trim();
          return (n + 1) + '. ' + i.name + ' – ' + qtyTxt(i, qtyOf(i)) + (i.price == null ? ' (מחיר לפי פנייה)' : ' – ' + (W8 ? 'כ־' : '') + fmt(Math.round(lineTotal(i) * 100) / 100) + (i.sale ? ' (מבצע)' : dealN(i, qtyOf(i)) ? ' (מבצע ' + dealTxt(i) + ')' : '')) + (note ? '\n   הערה: ' + note : '');
        }).join('\n') +
        (DMODE() ? delivMsg() : '') +
        '\nסה"כ משוער' + (howNow() === 'delivery' ? ' (כולל משלוח)' : '') + ': ' + totalTxt + (W8 ? '\nהמחיר הסופי לפי שקילה.' : '') +
        (DMODE() ? (state.del.when.trim() ? '\nמתי נוח: ' + state.del.when.trim() : '') : '\nאיסוף או משלוח: \nשעה מבוקשת: ');
  }
  function setSendHref() {
    var picked = pickedItems(), totalTxt = LAST_TOTAL, msg;
    if (QTY()) { $('send').href = waUrl(cartMsg(null)); return; }
    var U = C.price_unit ? ' ' + C.price_unit : '';
    msg = 'שלום, הגעתי מהקטלוג שלכם ב"שכונה". אשמח לבדוק את הפריטים הבאים:\n' +
      picked.map(function (i, n) { return (n + 1) + '. ' + i.name + ' – ' + (i.price == null ? 'מחיר לפי פנייה' : fmt(i.eff) + U + (i.sale ? ' (מבצע)' : '')); }).join('\n') +
      '\nסה"כ משוער: ' + totalTxt + '\nתאריך מבוקש: \nמיקום: ';
    $('send').href = waUrl(msg);
  }

  /* ── טופס פרטי אירוע (קייטרינג, bizcat_catalogs.event_form): ממלאים לפני השליחה, וכל הפרטים נכנסים להודעת הוואטסאפ.
     שום דבר לא נשמר אצלנו; הטיוטה נשמרת רק בדפדפן של הלקוח, כדי שלא יאבד מה שמילא. ── */
  var EV_KEY = 'bizcat_event_' + (location.pathname.split('/')[2] || '');
  var EV_TYPES = ['אוכל לשבת', 'שבת חתן', 'ברית', 'בר מצווה / בת מצווה', 'שבע ברכות', 'אירוע משפחתי', 'אירוע עסקי', 'אחר'];
  function evLoad() { try { return JSON.parse(localStorage.getItem(EV_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function evSave(v) { try { localStorage.setItem(EV_KEY, JSON.stringify(v)); } catch (e) {} }
  function ymdLocal(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function setupEventForm() {
    var sh = document.createElement('div');
    sh.className = 'shade'; sh.id = 'evShade'; sh.hidden = true;
    sh.innerHTML = '<div class="dlg eform" role="dialog" aria-modal="true" aria-labelledby="evTitle">' +
      '<div class="eh"><h2 id="evTitle">פרטי האירוע</h2><button type="button" class="x" id="evClose" aria-label="סגירה">×</button></div>' +
      '<form id="evForm" novalidate><p class="ehint" id="evSum"></p>' +
      '<label>שם <input name="name" maxlength="40" autocomplete="name"></label>' +
      '<label>סוג האירוע <select name="type"><option value="">בחירה</option>' + EV_TYPES.map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select></label>' +
      '<div class="erow"><label>תאריך * <input type="date" name="date" required></label><label>שעה <input type="time" name="time"></label></div>' +
      '<label><span id="evGL">מספר מנות</span> * <input type="number" name="guests" inputmode="numeric" min="1" max="5000" step="1" required></label>' +
      '<fieldset><legend>משלוח או איסוף</legend><label class="ck"><input type="radio" name="how" value="משלוח" checked> משלוח</label><label class="ck"><input type="radio" name="how" value="איסוף עצמי"> איסוף עצמי</label></fieldset>' +
      '<label id="evAddrL">כתובת למשלוח * <input name="addr" maxlength="120" autocomplete="street-address"></label>' +
      '<label>הערות <textarea name="notes" rows="3" maxlength="500" placeholder="למשל: כשרות, מנות צמחוניות, אלרגיות"></textarea></label>' +
      '<div class="elog" id="evLogin" hidden></div>' +
      '<p class="ferr" id="evErr" role="alert" hidden></p>' +
      '<button type="submit" class="btn btn-wa">שליחת ההזמנה</button>' +
      '<p class="ehint" id="evMode"></p></form></div>';
    $('main').appendChild(sh);
    var f = $('evForm');
    function how() { return f.querySelector('[name=how]:checked').value; }
    function syncHow() { $('evAddrL').hidden = how() !== 'משלוח'; }
    f.addEventListener('change', syncHow);
    f.addEventListener('input', function (e) { evSave(read()); clearErr(); if (MENU && e.target.name === 'guests') MENU.setGuests(e.target.value); });
    /* שגיאה בטופס: הודעה מוקראת, השדה מסומן כשגוי ומקושר להודעה, והפוקוס עובר אליו */
    function clearErr() { $('evErr').hidden = true; [].forEach.call(f.querySelectorAll('[aria-invalid]'), function (x) { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); }); }
    function showErr(msg, field) {
      clearErr(); $('evErr').textContent = msg; $('evErr').hidden = false;
      var el = field && (INL && field === 'guests' ? $('mGuests') : f.elements[field]);
      if (el && el.focus) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'evErr'); el.focus(); }
    }
    var evOpener = null, INL = false, missAck = '';
    function shown() { return INL || !sh.hidden; }
    /* קייטרינג עם תפריטים: הטופס עובר לעמוד עצמו, מתחת לסיכום ההזמנה (במקום חלון קופץ). מספר הסועדים נבחר למעלה */
    EV_INLINE = function (host) {
      var dlg = sh.firstChild; INL = true;
      ['role', 'aria-modal', 'aria-labelledby'].forEach(function (a) { dlg.removeAttribute(a); });
      dlg.classList.add('inline'); host.appendChild(dlg); sh.remove();
      $('evClose').remove();
      var t = $('evTitle'), h3 = document.createElement('h3'); h3.id = 'evTitle'; h3.textContent = 'פרטי האירוע'; h3.tabIndex = -1; t.parentNode.replaceChild(h3, t);
      f.guests.closest('label').hidden = true;
      $('evSum').textContent = 'עוד כמה פרטים, ונשלח את ההזמנה לעסק.';
      prefill(); paintLogin(false); checkVerified();
    };
    /* לפני שליחה: אם לא נבחרו כל הסוגים — הודעה (פעם אחת לכל מצב בחירה) */
    function needMiss() { var m = MENU ? MENU.missing() : []; return m.length && m.join('|') !== missAck; }
    function askMiss(then) { var key = MENU.missing().join('|'); MENU.confirmMissing(function () { missAck = key; then(); }); }
    function read() { return { name: f.name.value.trim(), type: f.type.value, date: f.date.value, time: f.time.value, guests: f.guests.value, how: how(), addr: f.addr.value.trim(), notes: f.notes.value.trim() }; }
    function close() {
      if (INL) return;
      sh.hidden = true; document.body.style.overflow = '';
      var b = (evOpener && document.contains(evOpener) && evOpener.offsetParent !== null) ? evOpener : ($('send').offsetParent !== null ? $('send') : $('barToggle'));
      if (b) b.focus();
    }
    $('evClose').addEventListener('click', close);
    sh.addEventListener('click', function (e) { if (e.target === sh) close(); });
    document.addEventListener('keydown', function (e) { if (INL || sh.hidden) return; trapTab(e, sh.firstChild); if (e.key === 'Escape') close(); });
    function prefill() {
      var v = evLoad(), today = ymdLocal(new Date());
      f.date.min = today;
      ['name', 'type', 'date', 'time', 'guests', 'addr', 'notes'].forEach(function (k) { if (v[k] != null) f[k].value = v[k]; });
      if (v.how) f.querySelector('[name=how][value="' + v.how + '"]').checked = true;
      if (f.date.value && f.date.value < today) f.date.value = '';
      syncHow(); clearErr();
      if (MENU) { if (MENU.guests()) f.guests.value = MENU.guests(); if (MENU.isShabbat() && !f.type.value) f.type.value = 'אוכל לשבת'; }
    }
    function openForm() {
      prefill();
      if (INL) { paintLogin(false); checkVerified(); setBarOpen(false); goTo($('evTitle')); return; }
      var a = document.activeElement; evOpener = a && a !== document.body ? a : null;
      var n = MENU ? MENU.count() : pickedItems().length;
      $('evSum').textContent = (n === 1 ? 'מנה אחת נבחרה' : n + ' מנות נבחרו') + '. עוד כמה פרטים על האירוע, ונשלח את ההזמנה לעסק.';
      $('evGL').textContent = MENU ? 'מספר סועדים' : 'מספר מנות';
      paintLogin(false); checkVerified();
      sh.hidden = false; document.body.style.overflow = 'hidden';
      setTimeout(function () { f.name.focus(); }, 30);
    }
    document.addEventListener('click', function (e) {
      if (!e.target.closest('#send') || !C.event_form) return;
      e.preventDefault();
      if (needMiss()) return askMiss(openForm);
      openForm();
    });

    /* ── התחברות מתוך הטופס: כפתור, ובלחיצה הסבר מה כוללת ההתחברות. auth.js נטען רק כשצריך ── */
    var evVerified = null;   // null = לא ידוע (מניחים שכן; השרת בודק בכל מקרה)
    function paintLogin(infoOpen) {
      if (!C.orders_managed) {   // מסלול וואטסאפ: אין שמירה אצל העסק ולכן אין התחברות
        $('evLogin').hidden = true;
        $('evMode').textContent = 'ההזמנה נשלחת לעסק בוואטסאפ, והעסק יחזור אליכם לאישור ולמחיר.';
        return;
      }
      var tok = sessionToken(), box = $('evLogin'), st = !tok ? 'out' : evVerified === false ? 'phone' : 'in';
      box.hidden = false; box.className = 'elog ' + st;
      if (st === 'out') {
        box.innerHTML = '<button type="button" class="elbtn" id="evLogBtn" aria-expanded="' + !!infoOpen + '" aria-controls="evLogInfo">' +
          '<span>התחברות לשמירת ההזמנה</span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
          '<div class="elinfo" id="evLogInfo"' + (infoOpen ? '' : ' hidden') + '><p class="elh">מה כוללת ההתחברות?</p><ul>' +
          '<li>אותו חשבון כמו באפליקציית שכונה — עם Google, Apple או אימייל.</li>' +
          '<li>אימות טלפון חד-פעמי בקוד SMS.</li>' +
          '<li>ההזמנה נשמרת אצל העסק עם מספר הזמנה, ונשלחת גם בוואטסאפ.</li>' +
          '<li>העסק רואה את השם שמילאתם ואת הטלפון המאומת, כדי לחזור אליכם.</li>' +
          '<li>מה שמילאתם בטופס נשמר, וחוזרים אליו מיד אחרי ההתחברות.</li></ul>' +
          '<p class="elsm">אפשר גם בלי להתחבר — ההזמנה תישלח לעסק בוואטסאפ בלבד.</p>' +
          '<div class="elact"><button type="button" class="btn btn-blue" id="evLogGo">המשך להתחברות</button><button type="button" class="btn btn-ghost" id="evLogNo">לא עכשיו</button></div></div>';
      } else if (st === 'phone') {
        box.innerHTML = '<p>מחוברים לשכונה ✓ — נשאר לאמת טלפון פעם אחת, כדי שההזמנה תישמר אצל העסק.</p>' +
          '<button type="button" class="btn btn-ghost" id="evPhoneGo">אימות טלפון</button>';
      } else {
        box.innerHTML = '<p class="elok">מחוברים לשכונה ✓ — ההזמנה תישמר אצל העסק</p>';
      }
      $('evMode').textContent = st === 'in'
        ? 'ההזמנה תישמר אצל העסק ותישלח גם בוואטסאפ. העסק יחזור אליכם לאישור ולמחיר.'
        : 'בלי ' + (st === 'out' ? 'התחברות' : 'אימות טלפון') + ' ההזמנה נשלחת לעסק בוואטסאפ בלבד, והעסק יחזור אליכם לאישור ולמחיר.';
    }
    function tokenUid(tok) { try { return JSON.parse(atob(tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || null; } catch (e) { return null; } }
    function checkVerified() {
      if (!C.orders_managed) return;
      var tok = sessionToken(), uid = tok && tokenUid(tok);
      if (!uid || evVerified === true) return;
      fetch(SB_URL + '/rest/v1/userdata?select=is_verified,owner_phone&user_id=eq.' + encodeURIComponent(uid), { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + tok } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (rows) {
          if (!rows) return;
          var u = rows[0];
          evVerified = !!(u && u.is_verified && u.owner_phone);
          if (shown()) paintLogin(false);
        }, function () {});
    }
    var AUTH_JS = '/js/auth.js?v=12', EV_LOGIN = 'bizcat_evlogin', authP = null;
    var PHONE_WHY = 'כדי שההזמנה תישמר אצל העסק, מאמתים טלפון פעם אחת.';
    function loadAuth() {
      if (window.ShchunaAuth) return Promise.resolve(window.ShchunaAuth);
      if (!authP) authP = new Promise(function (res, rej) {
        var s = document.createElement('script'); s.src = AUTH_JS;
        s.onload = function () { if (window.ShchunaAuth) res(window.ShchunaAuth); else { authP = null; rej(new Error('auth')); } };
        s.onerror = function () { authP = null; rej(new Error('load')); };
        document.head.appendChild(s);
      });
      return authP;
    }
    function authFail() { $('evErr').textContent = 'אין חיבור כרגע. נסו שוב, או שלחו בלי התחברות.'; $('evErr').hidden = false; }
    function verify() {
      loadAuth().then(function (A) { return A.verifyPhone(PHONE_WHY); }).then(function (ok) {
        if (ok) evVerified = true;
        paintLogin(false); if (!ok) checkVerified();
      }, authFail);
    }
    f.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.id === 'evLogBtn') { var open = t.getAttribute('aria-expanded') !== 'true'; paintLogin(open); if (open) $('evLogGo').focus(); }
      else if (t.id === 'evLogNo') { paintLogin(false); $('evLogBtn').focus(); }
      else if (t.id === 'evLogGo') {
        evSave(read());
        try { sessionStorage.setItem(EV_LOGIN, '1'); } catch (er) {}
        t.disabled = true;
        loadAuth().then(function (A) { t.disabled = false; A.login('מה שמילאתם בטופס נשמר — אחרי ההתחברות חוזרים להזמנה.'); }, function () { t.disabled = false; authFail(); });
      }
      else if (t.id === 'evPhoneGo') verify();
    });
    /* auth.js מודיע על התחברות (גם אחרי חזרה מ-Google/Apple). אם ההתחברות התחילה מהטופס — חוזרים אליו וממשיכים לאימות טלפון */
    document.addEventListener('shchuna:auth', function (e) {
      var u = e.detail && e.detail.user, mine = false;
      try { mine = sessionStorage.getItem(EV_LOGIN) === '1'; if (u) sessionStorage.removeItem(EV_LOGIN); } catch (er) {}
      evVerified = null;
      if (!u) { if (shown()) paintLogin(false); return; }
      if (mine && (INL || sh.hidden) && (MENU ? MENU.count() : pickedItems().length)) openForm();
      if (shown()) { paintLogin(false); if (mine) verify(); else checkVerified(); }
    });
    // חזרה מ-Google/Apple: auth.js מחליף את הקוד בסשן ושולח shchuna:auth
    try { if (new URLSearchParams(location.search).has('code') && sessionStorage.getItem(EV_LOGIN) === '1') loadAuth().catch(function () {}); } catch (er) {}
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (INL) {
        f.guests.value = MENU.guests() || '';
        if (!MENU.count()) { showErr('עוד לא נבחרו מנות. בוחרים למעלה, ואז שולחים.'); goTo($('heading')); return; }
        if (needMiss()) return askMiss(function () { f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { cancelable: true })); });
      }
      var v = read(), err = '', fld = '', today = ymdLocal(new Date()), g = Number(v.guests);
      if (!v.date) { err = 'נא לבחור תאריך לאירוע'; fld = 'date'; }
      else if (v.date < today) { err = 'התאריך כבר עבר'; fld = 'date'; }
      else if (!(g >= 1 && g <= 5000 && Math.round(g) === g)) { err = MENU ? 'נא לכתוב מספר סועדים' : 'נא לכתוב מספר מנות'; fld = 'guests'; }
      else if (v.how === 'משלוח' && v.addr.length < 3) { err = 'נא לכתוב כתובת למשלוח'; fld = 'addr'; }
      if (err) { showErr(err, fld); return; }
      var d = v.date.split('-'), picked = pickedItems();
      var U = C.price_unit ? ' ' + C.price_unit : '';
      var build = function (no) {
        return 'שלום, הגעתי מהקטלוג שלכם ב"שכונה" ואשמח להזמין.' + (no ? ' (הזמנה #' + no + ')' : '') + '\n\n' +
          '*פרטי האירוע*\n' + (v.name ? 'שם: ' + v.name + '\n' : '') + (v.type ? 'סוג האירוע: ' + v.type + '\n' : '') +
          'תאריך: ' + d[2] + '.' + d[1] + '.' + d[0] + (v.time ? ', ' + v.time : '') + '\n' +
          (MENU ? 'מספר סועדים: ' : 'מספר מנות: ') + g + '\n' + v.how + (v.how === 'משלוח' ? ': ' + v.addr : '') + '\n' + (v.notes ? 'הערות: ' + v.notes + '\n' : '') +
          (MENU ? '\n' + MENU.message() : '\n*המנות*\n' + picked.map(function (i, n) { return (n + 1) + '. ' + i.name + (i.price == null ? '' : ' (מחיר בסיס ' + fmt(i.eff) + U + ')'); }).join('\n'));
      };
      evSave(v);
      /* החלון לוואטסאפ נפתח עכשיו, בתוך הלחיצה (אחרת חוסם החלונות עוצר אותו), והכתובת נקבעת אחרי השמירה */
      var w = null; try { w = window.open('about:blank', '_blank'); if (w) w.opener = null; } catch (er) {}
      var go = function (no) {
        var url = waUrl(build(no));
        if (w) w.location.href = url; else location.href = url;
        close();
        if (no && !MENU) { state.picked = []; savePicks(); renderGrid(); renderBar(); }
      };
      var tok = C.orders_managed ? sessionToken() : null;
      if (!tok) return go(null);
      var btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'שולחים…';
      fetch(SB_URL + '/rest/v1/rpc/bizcat_place_order', {
        method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_slug: C.slug, p_order: { menu: MENU ? MENU.payload() : undefined, items: MENU ? [] : picked.map(function (i) { return i.id; }), name: v.name, type: v.type, date: v.date, time: v.time, guests: g, how: v.how, addr: v.addr, notes: v.notes } })
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (x) {
        btn.disabled = false; btn.textContent = 'שליחת ההזמנה';
        if (x.ok && x.j && x.j.order_no) return go(x.j.order_no);
        var m = (x.j && x.j.message) || '';
        var BAD = { no_menu: 'התפריט כבר לא זמין. רעננו את העמוד ובחרו שוב.', bad_date: 'התאריך לא תקין', bad_guests: 'נא לכתוב מספר מנות', bad_address: 'נא לכתוב כתובת למשלוח', no_items: 'המנות שנבחרו כבר לא בקטלוג. רעננו את העמוד ובחרו שוב.' };
        if (BAD[m]) { if (w) w.close(); showErr(BAD[m], { bad_date: 'date', bad_guests: 'guests', bad_address: 'addr' }[m]); return; }
        go(null);   // לא מחובר, בלי טלפון מאומת, או תקלה — וואטסאפ בלבד
      }, function () { btn.disabled = false; btn.textContent = 'שליחת ההזמנה'; go(null); });
    });
  }
  /* ── ניהול הזמנות לירקן / קצב / חנות (orders_managed): לקוח מחובר עם טלפון מאומת — ההזמנה נשמרת אצל העסק
     (bizcat_place_cart_order, המחירים מחושבים בשרת) ונשלחת גם בוואטסאפ עם מספר הזמנה. בלי התחברות: וואטסאפ בלבד, כמו היום ── */
  function CORD() { return QTY() && !!C.orders_managed; }
  var co = { verified: null, name: '', addrTried: false, busy: false, done: 0 }, CO_LOGIN = 'bizcat_cologin', coAuthP = null;
  var CO_PHONE_WHY = 'כדי שההזמנה תישמר אצל העסק, מאמתים טלפון פעם אחת.';
  function jwtSub(tok) { try { return JSON.parse(atob(tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || null; } catch (e) { return null; } }
  function coAuth() {
    if (window.ShchunaAuth) return Promise.resolve(window.ShchunaAuth);
    if (!coAuthP) coAuthP = new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = '/js/auth.js?v=12';
      sc.onload = function () { if (window.ShchunaAuth) res(window.ShchunaAuth); else { coAuthP = null; rej(new Error('auth')); } };
      sc.onerror = function () { coAuthP = null; rej(new Error('load')); };
      document.head.appendChild(sc);
    });
    return coAuthP;
  }
  function paintCo() {
    var box = $('coLogin'); if (!box) return;
    var tok = sessionToken(), st = !tok ? 'out' : co.verified === false ? 'phone' : 'in';
    box.className = 'colog ' + st;
    box.innerHTML = (co.done ? '<p class="cok" role="status">ההזמנה נשמרה אצל העסק. מספר הזמנה: <b>' + co.done + '</b></p>' : '') +
      (st === 'out' ? '<p>רוצים שההזמנה תישמר אצל העסק, עם מספר הזמנה? <button type="button" class="lnk" id="coLogGo">התחברות לשכונה</button></p><small>אפשר גם בלי. ההזמנה תישלח בוואטסאפ בלבד.</small>'
        : st === 'phone' ? '<p>מחוברים לשכונה ✓ נשאר לאמת טלפון פעם אחת, כדי שההזמנה תישמר אצל העסק. <button type="button" class="lnk" id="coPhoneGo">אימות טלפון</button></p>'
        : '<p class="cin">מחוברים לשכונה ✓ ההזמנה תישמר אצל העסק ותישלח גם בוואטסאפ.</p>');
  }
  function coCheck() {
    var tok = sessionToken(), u = tok && jwtSub(tok);
    if (!u) { paintCo(); return; }
    var h = { apikey: SB_KEY, Authorization: 'Bearer ' + tok };
    fetch(SB_URL + '/rest/v1/userdata?select=is_verified,owner_phone,owner_name&user_id=eq.' + encodeURIComponent(u), { headers: h })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) { if (!rows) return; var d = rows[0]; co.verified = !!(d && d.is_verified && d.owner_phone); co.name = (d && d.owner_name) || ''; paintCo(); }, function () {});
    if (co.addrTried || state.del.addr.trim() || !DMODE() || DMODE() === 'pickup') return;
    co.addrTried = true;   // הכתובת מההזמנה הקודמת אצל העסק הזה
    fetch(SB_URL + '/rest/v1/bizcat_cart_orders?select=address&catalog_id=eq.' + C.id + '&user_id=eq.' + encodeURIComponent(u) + '&address=not.is.null&order=created_at.desc&limit=1', { headers: h })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) {
        var a = rows && rows[0] && rows[0].address; if (!a || state.del.addr.trim()) return;
        state.del.addr = a; savePicks(); if ($('dAddr')) $('dAddr').value = a; renderBar();
      }, function () {});
  }
  function coVerify() {
    coAuth().then(function (A) { return A.verifyPhone(CO_PHONE_WHY); }).then(function (ok) { if (ok) co.verified = true; else coCheck(); paintCo(); }, function () {});
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#coLogGo,#coPhoneGo'); if (!t) return;
    if (t.id === 'coPhoneGo') return coVerify();
    try { sessionStorage.setItem(CO_LOGIN, '1'); } catch (er) {}
    t.disabled = true;
    coAuth().then(function (A) { t.disabled = false; A.login('ההזמנה שלכם נשמרת. אחרי ההתחברות חוזרים אליה.'); }, function () { t.disabled = false; });
  });
  document.addEventListener('shchuna:auth', function (e) {
    if (!C || !CORD()) return;
    var u = e.detail && e.detail.user, mine = false;
    try { mine = sessionStorage.getItem(CO_LOGIN) === '1'; if (u) sessionStorage.removeItem(CO_LOGIN); } catch (er) {}
    co.verified = null; co.addrTried = false; paintCo();
    if (u) { coCheck(); if (mine) coVerify(); }
  });
  try { if (new URLSearchParams(location.search).has('code') && sessionStorage.getItem(CO_LOGIN) === '1') coAuth().catch(function () {}); } catch (er) {}
  document.addEventListener('click', function (e) {   // שליחה: נשמרת אצל העסק, ואז וואטסאפ עם מספר ההזמנה
    if (!C || !CORD() || e.defaultPrevented || !e.target.closest || !e.target.closest('#send')) return;
    var tok = sessionToken(); if (!tok || co.verified === false || !pickedItems().length) return;   // וואטסאפ בלבד
    e.preventDefault();
    if (co.busy) return;
    var w = null; try { w = window.open('about:blank', '_blank'); if (w) w.opener = null; } catch (er) {}
    var go = function (no) {
      var url = waUrl(cartMsg(no));
      if (w) w.location.href = url; else location.href = url;
      if (no) { co.done = no; state.picked = []; state.qty = {}; state.note = {}; savePicks(); renderGrid(); renderBar(); paintCo(); announce('ההזמנה נשמרה אצל העסק. מספר הזמנה ' + no); }
    };
    var btn = $('send'), txt = btn.textContent; co.busy = true; btn.setAttribute('aria-disabled', 'true'); btn.textContent = 'שולחים…';
    var body = { p_slug: C.slug, p_order: { how: howNow(), addr: state.del.addr, when: state.del.when, name: co.name,
      lines: pickedItems().map(function (i) { return { id: i.id, qty: qtyOf(i), note: NOTES() ? (state.note[i.id] || '') : '' }; }) } };
    fetch(SB_URL + '/rest/v1/rpc/bizcat_place_cart_order', { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        co.busy = false; btn.removeAttribute('aria-disabled'); btn.textContent = txt;
        if (x.ok && x.j && x.j.order_no) return go(x.j.order_no);
        var m = (x.j && x.j.message) || '', BAD = { below_min: 'ההזמנה מתחת למינימום למשלוח.', bad_address: 'צריך לכתוב כתובת למשלוח.' };
        if (BAD[m] && $('dErr')) { if (w) w.close(); $('dErr').textContent = BAD[m]; $('dErr').hidden = false; announce(BAD[m]); return; }
        if (m === 'phone_required') { co.verified = false; paintCo(); }
        go(null);   // תקלה או בלי טלפון מאומת — וואטסאפ בלבד
      }, function () { co.busy = false; btn.removeAttribute('aria-disabled'); btn.textContent = txt; go(null); });
  });

  /* הרשימה: פס תחתון בטלפון, כרטיס צף בפינה במסך רחב. נפתחת בלחיצה ולא משנה את פריסת העמוד */
  function setupBar() {
    var bar = $('bar');
    bar.className = 'bar';
    bar.setAttribute('aria-label', 'הרשימה שלי'); bar.setAttribute('role', 'region');
    var cart = CART();
    if (cart) { bar.classList.add('cart'); bar.setAttribute('aria-label', 'ההזמנה שלי'); }
    bar.innerHTML = (cart ? '<h2 class="carth">ההזמנה שלי</h2>' : '') +
      '<button type="button" class="btoggle" id="barToggle" aria-expanded="false" aria-controls="chips"><strong id="barTitle"></strong>' +
      (cart ? '<span class="bshow" id="barShow">הצג הזמנה</span>' : '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>') + '</button>' +
      '<div class="chips" id="chips"></div>' + (DMODE() ? delivHTML() : '') +
      (QTY() && C.orders_managed ? '<div class="colog" id="coLogin" aria-live="polite"></div>' : '') +
      '<div class="sum"><span>סה״כ משוער: <b id="total"></b></span><a class="btn btn-wa" id="send" href="#" target="_blank" rel="noopener">שליחת הרשימה לוואטסאפ</a></div>';
    $('main').appendChild(bar);
    if (QTY()) $('send').textContent = 'שליחת ההזמנה לוואטסאפ';
    if (CORD()) { paintCo(); coCheck(); }
    $('barToggle').addEventListener('click', function () {
      var on = !bar.classList.contains('open'); setBarOpen(on);
      if (on) { var f = $('chips').querySelector('button'); if (f) f.focus(); }
    });
    window.addEventListener('resize', syncBar);
  }
  function delivHTML() {
    var m = DMODE(), c = DCONF(), h = howNow();
    var feeTxt = c.fee ? fmt(c.fee) + (c.free ? ' · חינם מעל ' + fmt(c.free) : '') : 'ללא תשלום';
    return '<div class="delv" id="delv">' +
      (m === 'both' ? '<fieldset class="dhow"><legend>איך לקבל את ההזמנה?</legend>' +
        '<label><input type="radio" name="dhow" value="pickup"' + (h === 'pickup' ? ' checked' : '') + '> איסוף עצמי</label>' +
        '<label><input type="radio" name="dhow" value="delivery"' + (h === 'delivery' ? ' checked' : '') + '><span class="dl">משלוח<small>' + esc(feeTxt) + '</small></span></label></fieldset>'
        : '<p class="donly">' + (m === 'pickup' ? 'איסוף עצמי מהעסק' : 'משלוח: ' + esc(feeTxt)) + '</p>') +
      '<div class="daddr" id="dAddrBox"' + (h === 'delivery' ? '' : ' hidden') + '><label for="dAddr">כתובת למשלוח</label><input id="dAddr" maxlength="120" autocomplete="street-address" value="' + esc(state.del.addr) + '" placeholder="רחוב, מספר בית, קומה">' +
        (c.areas ? '<small>משלוחים ל: ' + esc(c.areas) + '</small>' : '') + '</div>' +
      '<label for="dWhen">מתי נוח לכם? (לא חובה)</label><input id="dWhen" maxlength="60" value="' + esc(state.del.when) + '" placeholder="למשל: מחר אחרי 16:00">' +
      '<div class="dsum" id="dSum" aria-live="polite"></div><p class="ferr" id="dErr" role="alert" hidden></p></div>';
  }
  /* שורות הסכום: משלוח, כמה חסר למשלוח חינם / למינימום. מחזיר שגיאה אם אי אפשר לשלוח */
  function delivState(sub) {
    var c = DCONF(), h = howNow(), fee = dFee(sub), err = '', lines = [];
    if (h === 'delivery') {
      lines.push(fee ? 'משלוח: ' + fmt(fee) : 'משלוח: חינם');
      if (c.free && sub < c.free && c.fee) lines.push('עוד ' + fmt(Math.round((c.free - sub) * 100) / 100) + ' למשלוח חינם');
      if (c.min && sub < c.min) err = 'מינימום הזמנה למשלוח: ' + fmt(c.min) + '. חסרים ' + fmt(Math.round((c.min - sub) * 100) / 100) + (DMODE() === 'both' ? ', או שבוחרים איסוף עצמי.' : '.');
      else if (!state.del.addr.trim()) err = 'צריך לכתוב כתובת למשלוח.';
    }
    return { fee: fee, lines: lines, err: err };
  }
  function paintDeliv(sub) {
    if (!$('delv')) return;
    var d = delivState(sub);
    $('dAddrBox').hidden = howNow() !== 'delivery';
    $('dSum').innerHTML = d.lines.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('');
    if ($('dErr').textContent && !d.err) { $('dErr').hidden = true; $('dErr').textContent = ''; }
    return d;
  }
  function sideCart() { var b = $('bar'); return b.classList.contains('cart') && getComputedStyle(b).position === 'sticky'; }
  /* מכניס את המוצרים ואת העגלה לפריסה של שני טורים (בטלפון — טור אחד והעגלה בפס תחתון) */
  function cartLayout() {
    var bar = $('bar'), main = $('main'); if (!bar.classList.contains('cart') || document.querySelector('.cartlayout')) return;
    var lay = document.createElement('div'), col = document.createElement('div');
    lay.className = 'cartlayout'; col.className = 'cartmain';
    var ban = main.querySelector(':scope > .banner');   // הבאנר על כל הרוחב; העגלה מתחילה מתחתיו, יחד עם הניווט והמוצרים
    var n = ban ? ban.nextSibling : main.firstChild, next;
    while (n) { next = n.nextSibling; if (n !== bar) col.appendChild(n); n = next; }
    lay.appendChild(col); lay.appendChild(bar); main.appendChild(lay);
    var acts = ban && ban.querySelector('.acts'); if (acts) acts.style.display = 'none';   // "לכל המוצרים" כבר בניווט
    // שורת שם העסק + וואטסאפ מיותרת מעל הבאנר (וואטסאפ גם מתבלבל עם "שליחת ההזמנה"; יצירת קשר נשארת בסוף העמוד).
    // שם העסק נשאר כ־h1 לקוראי מסך בלבד
    var bh = document.querySelector('.bizhead'); if (bh) bh.classList.add('sr');
    // הכול בעמוד אחד (חיפוש, קטגוריות, מוצרים, איך זה עובד, צור קשר) — פס הלשוניות מיותר
    var nv = document.querySelector('.nav'); if (nv) nv.style.display = 'none';
    // בתחתית: "צור קשר" ולא "שלחו לנו בוואטסאפ", שלא יתבלבל עם "שליחת ההזמנה"
    var fw = document.querySelector('.site-foot .fitem[data-wa]');
    if (fw) { var tn = [].filter.call(fw.childNodes, function (x) { return x.nodeType === 3 && x.nodeValue.trim(); })[0]; if (tn) tn.nodeValue = 'צור קשר'; fw.setAttribute('aria-label', 'צור קשר בוואטסאפ (נפתח בחלון חדש)'); }
  }
  function setBarOpen(on) {
    $('bar').classList.toggle('open', on); $('barToggle').setAttribute('aria-expanded', on);
    if ($('barShow')) $('barShow').textContent = on ? 'חזרה למוצרים' : 'הצג הזמנה';
    if ($('bar').classList.contains('cart')) document.body.classList.toggle('cartopen', on && !sideCart());
    syncBar();
  }
  /* בטלפון הפס צף מעל העמוד: משאירים מתחת לתחתית רווח בגובה שלו, כדי שלא יכסה אותה */
  var barH = 0;
  function syncBar() {
    var bar = $('bar'), on = !bar.hidden && bar.offsetWidth > 0, docked = on && bar.offsetWidth >= innerWidth - 2;
    if (docked && !bar.classList.contains('open')) barH = bar.offsetHeight;
    $('wrap').style.paddingBottom = docked ? barH + 'px' : '';
  }
  function renderDialog() {
    var it = state.open && itemById[state.open];
    $('shade').hidden = !it;
    document.body.style.overflow = it ? 'hidden' : '';
    if (!it) return;
    var on = state.picked.indexOf(it.id) >= 0, n = it.images.length;
    if (state.img >= n) state.img = 0;
    $('dPic').style.background = n ? '' : it.cat.tint;
    $('dPic').innerHTML = n
      ? '<img src="' + esc(it.images[state.img].image_url) + '" alt="' + esc(it.name) + (n > 1 ? ' – תמונה ' + (state.img + 1) + ' מתוך ' + n : '') + '">' +
        (n > 1 ? '<button type="button" class="gnav prev" data-img="-1" aria-label="התמונה הקודמת">' + SVG_PREV + '</button><button type="button" class="gnav next" data-img="1" aria-label="התמונה הבאה">' + SVG_NEXT + '</button>' +
          '<div class="gdots" aria-hidden="true">' + it.images.map(function (_, i) { return '<i class="' + (i === state.img ? 'on' : '') + '"></i>'; }).join('') + '</div>' : '')
      : icon(it.cat.name);
    $('dTitle').textContent = it.name;
    $('dPr').hidden = !!MENU;   // קייטרינג עם תפריטים: המחיר הוא לסועד, לא למנה
    $('dPr').className = 'pr' + (it.price == null ? ' ask' : '');
    $('dPrice').innerHTML = it.price == null ? 'מחיר לפי פנייה' : fmt(it.eff) + (it.sale ? ' <s><span class="sr">במקום </span>' + fmt(it.price) + '</s>' : '') + (it.deal ? ' <span class="dealpill">🎉 מבצע: ' + esc(dealTxt(it)) + '</span>' : '');
    $('dCat').textContent = it.cat.name + (it.sale ? ' · מבצע' : '');
    $('dUnit').textContent = unitPer(it); $('dUnit').hidden = it.price == null || !unitPer(it);
    $('dDesc').textContent = it.desc; $('dDesc').hidden = !it.desc;
    $('dAdd').innerHTML = on ? SVG_CHECK + 'נבחר (ברשימה)' : SVG_PLUS + 'הוספה לרשימה';
    $('dAdd').setAttribute('aria-pressed', on);
  }
  function toggle(id) {
    var i = state.picked.indexOf(id), it = itemById[id], fromList = document.activeElement && document.activeElement.hasAttribute('data-remove');
    var next = fromList ? (document.activeElement.closest('.lrow').nextElementSibling || document.activeElement.closest('.lrow').previousElementSibling) : null;
    var nextId = next && next.querySelector('[data-remove]') && next.querySelector('[data-remove]').getAttribute('data-remove');
    if (i >= 0) { state.picked.splice(i, 1); delete state.qty[id]; } else { state.picked.push(id); if (QTY() && it) state.qty[id] = firstQty(it); }
    savePicks();
    keepFocus(function () { renderGrid(); renderBar(); renderDialog(); },
      function () { return (nextId && document.querySelector('[data-remove="' + nextId + '"]')) || (!$('bar').hidden && $('barToggle')) || $('q'); });
    var n = state.picked.length;
    announce((i >= 0 ? 'הוסר מהרשימה: ' : 'נוסף לרשימה: ') + (it ? it.name : '') + '. ' + (n ? (n === 1 ? 'ברשימה פריט אחד' : 'ברשימה ' + n + ' פריטים') : 'הרשימה ריקה'));
  }
  var opener = null;
  function openItem(id) {
    var a = document.activeElement; opener = a && a !== document.body ? a : null;
    state.open = id; state.img = 0; renderDialog();
    $('dShare').querySelector('span').textContent = 'העתקת קישור';
    try { history.replaceState(null, '', '#' + id); } catch (e) {}
    $('dClose').focus();
  }
  function closeItem() {
    var was = state.open; state.open = null; renderDialog();
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    var b = (opener && document.contains(opener)) ? opener : document.querySelector('#grid [data-open="' + was + '"]') || document.querySelector('[data-open="' + was + '"]'); if (b) b.focus();
  }

  /* ── אירועים ── */
  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-go],[data-cat],[data-add],[data-open],[data-remove],[data-img],[data-qplus],[data-qminus],[data-nadd],[data-mh]');
      if (!t) return;
      var d = t.dataset;
      if (d.go) {
        e.preventDefault();
        document.querySelectorAll('.nav [data-go]').forEach(function (b) { b.classList.toggle('cur', b.dataset.go === d.go); });
        if (d.go === 'top') { window.scrollTo({ top: 0, behavior: SMOOTH }); if (t.id !== 'logoLink') $('logoLink').focus({ preventScroll: true }); }
        else goTo($(d.go));
      }
      else if (d.cat) { keepFocus(function () { state.cat = d.cat; renderCats(); renderGrid(); }); announce($('heading').textContent + ': ' + countTxt(lastCount)); }
      else if (d.mh) { keepFocus(function () { state.mh = !state.mh; renderGrid(); }); announce((state.mh ? 'מוצגים רק מוצרי מהדרין בעלים: ' : 'מוצגים כל המוצרים: ') + countTxt(lastCount)); }
      else if (d.nadd) { noteOpen[d.nadd] = true; renderBar(); var ni = document.querySelector('[data-note="' + d.nadd + '"]'); if (ni) ni.focus(); }
      else if (d.qplus) setQty(d.qplus, 1);
      else if (d.qminus) setQty(d.qminus, -1);
      else if (d.add) toggle(d.add);
      else if (d.remove) toggle(d.remove);
      else if (d.open) openItem(d.open);
      else if (d.img) { var n = itemById[state.open].images.length; state.img = (state.img + Number(d.img) + n) % n; keepFocus(renderDialog); }
    });
    document.addEventListener('change', function (e) {   // משלוח או איסוף
      if (e.target.name !== 'dhow') return;
      state.del.how = e.target.value; savePicks(); renderBar();
      if (e.target.value === 'delivery' && !state.del.addr) $('dAddr').focus();
    });
    document.addEventListener('input', function (e) {
      if (e.target.id === 'dAddr' || e.target.id === 'dWhen') { state.del[e.target.id === 'dAddr' ? 'addr' : 'when'] = e.target.value.slice(0, 120); savePicks(); renderBar(); }
    });
    document.addEventListener('click', function (e) {   // לפני שליחה בוואטסאפ: כתובת ומינימום למשלוח
      if (!DMODE() || !e.target.closest('#send')) return;
      var d = delivState(SUBTOTAL);
      if (!d.err) return;
      e.preventDefault(); $('dErr').textContent = d.err; $('dErr').hidden = false;
      var f = howNow() === 'delivery' && !state.del.addr.trim() && !(DCONF().min && SUBTOTAL < DCONF().min) ? $('dAddr') : null;
      if (f) f.focus(); else $('dErr').focus && announce(d.err);
    }, true);
    document.addEventListener('input', function (e) {   // הערה לפריט במשקל: נשמרת ונכנסת להודעה, בלי לצייר מחדש
      var id = e.target.dataset && e.target.dataset.note; if (!id) return;
      state.note[id] = e.target.value.slice(0, 80); savePicks(); setSendHref();
    });
    var qT = null;
    $('q').addEventListener('input', function (e) {
      state.q = e.target.value; renderGrid();
      clearTimeout(qT); qT = setTimeout(function () { if (state.q.trim()) announce(countTxt(lastCount)); }, 700);
    });
    $('dAdd').addEventListener('click', function () { toggle(state.open); });
    $('dClose').addEventListener('click', closeItem);
    $('shade').addEventListener('click', function (e) { if (e.target === $('shade')) closeItem(); });
    document.addEventListener('keydown', function (e) {
      if (!state.open) {
        if (e.key === 'Escape' && !e.defaultPrevented && !document.getElementById('mMissShade') && $('bar').classList.contains('open') && !sideCart()) { setBarOpen(false); $('barToggle').focus(); }
        return;
      }
      trapTab(e, document.querySelector('#shade .dialog'));
      if (e.key === 'Escape') closeItem();
      else if (itemById[state.open].images.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        var n = itemById[state.open].images.length; state.img = (state.img + (e.key === 'ArrowLeft' ? 1 : -1) + n) % n; renderDialog();
      }
    });
    $('dShare').addEventListener('click', function () {
      var url = location.href.split('#')[0] + '#' + state.open, label = $('dShare').querySelector('span');
      try { navigator.clipboard.writeText(url).then(function () { label.textContent = 'הקישור הועתק'; }, function () { label.textContent = url; }); } catch (err) { label.textContent = url; }
    });
    window.addEventListener('hashchange', fromHash);
  }
  function fromHash() { var h = location.hash.slice(1); if (itemById[h]) openItem(h); }

  /* ── סגירה בשבתות ובחגים ──
     נקבע לכל קטלוג בהרשמה (closed_on_shabbat, רק מהשרת). הזמנים ב-/catalog/closed.json, שנכתב בבניית האתר לפי זמני ירושלים.
     אם הקובץ לא נטען, הקטלוג נשאר פתוח. */
  var WINDOWS = [];
  function closedCheck(row) {
    if (!row.closed_on_shabbat) return Promise.resolve();
    return fetch('/catalog/closed.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      WINDOWS = ((j && j.windows) || []).map(function (w) { return [Date.parse(w[0]), Date.parse(w[1])]; }).filter(function (w) { return w[0] && w[1]; });
    }).catch(function () { WINDOWS = []; });
  }
  function closedNow() {
    var t = Date.now();
    for (var i = 0; i < WINDOWS.length; i++) if (t >= WINDOWS[i][0] && t < WINDOWS[i][1]) return WINDOWS[i];
    return null;
  }
  function showClosed() {
    var w = closedNow(); if (!w) return;
    var end = new Date(w[1]), o = { timeZone: 'Asia/Jerusalem' };
    var when = end.toLocaleTimeString('he-IL', { timeZone: o.timeZone, hour: '2-digit', minute: '2-digit' });
    $('bar').hidden = true; $('shade').hidden = true; document.body.style.overflow = ''; $('wrap').style.paddingBottom = '';
    showState('הקטלוג סגור בשבתות ובחגים', 'נשוב לפעול בצאת השבת או החג, בשעה ' + when + '.', false);
  }

  /* ── קטלוג מסוג "דירות" (עמוד מתווך) ──
     אותה מסגרת (שם, לוגו, צבעים, יצירת קשר, סגירה בשבת), אבל במקום פריטים מוצגים הנכסים של בעל הקטלוג מהאפליקציה.
     הלוגיקה ב-/catalog/properties.js, שנטען רק כאן. */
  var PROPS_JS = '/catalog/properties.js?v=7';
  function loadScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('load')); }; document.head.appendChild(s); });
  }
  function startProps(row) {
    row.bizcat_items = []; row.bizcat_categories = [];
    prepare(row); setupBar(); renderFrame(); $('bar').hidden = true;
    return loadScript(PROPS_JS).then(function () {
      return window.BizcatProps.start(row, { SB_URL: SB_URL, SB_KEY: SB_KEY, token: sessionToken(), esc: esc, fmt: fmt, ico: ico, waUrl: waUrl, announce: announce, keepFocus: keepFocus, trapTab: trapTab, goTo: goTo, SMOOTH: SMOOTH });
    }).then(function () {
      $('state').hidden = true; $('siteView').hidden = false;
      if (WINDOWS.length) {
        setInterval(function () { if (closedNow()) showClosed(); }, 60000);
        document.addEventListener('visibilitychange', function () { if (!document.hidden && closedNow()) showClosed(); });
      }
    });
  }

  /* ── תפריטים לקייטרינג (menus.js): נטען רק בקטלוג עם טופס אירוע שיש בו תפריטים ── */
  var MENU = null, MENUS_JS = '/catalog/menus.js?v=8', EV_INLINE = null;
  var SHOWCASE_JS = '/catalog/showcase.js?v=14', SHOWCASE_CSS = '/catalog/showcase.css?v=14';   // EV_INLINE: מעביר את טופס האירוע לתוך העמוד (קייטרינג עם תפריטים)
  function startMenus() {
    if (!C.event_form) return Promise.resolve();
    var tok = sessionToken();
    return fetch(SB_URL + '/rest/v1/bizcat_menus?catalog_id=eq.' + C.id + '&select=' + encodeURIComponent('*,bizcat_menu_sections(*),bizcat_menu_extras(*)') + '&order=sort_order', {
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + (tok || SB_KEY) }
    }).then(function (r) { return r.ok ? r.json() : []; }).then(function (ms) {
      if (!ms || !ms.length) return;
      return loadScript(MENUS_JS).then(function () {
        MENU = window.BizcatMenus.start(C, ms, { esc: esc, fmt: fmt, goTo: goTo, announce: announce, keepFocus: keepFocus, setBarOpen: setBarOpen, syncBar: syncBar, trapTab: trapTab, items: items, cats: cats });
        if (MENU && EV_INLINE) EV_INLINE(MENU.formHost());
      });
    }).catch(function () { MENU = null; });
  }

  /* ── התחלה ── */
  function start() {
    var slug = slugFromUrl();
    if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(slug)) return showState('הקטלוג לא נמצא', 'הכתובת לא מובילה לקטלוג קיים.', true);
    fetchCatalog(slug, sessionToken()).then(function (row) {
      if (!row) return showState('הקטלוג לא נמצא', 'ייתכן שהוא עדיין לא פורסם, או שהכתובת השתנתה.', true);
      return closedCheck(row).then(function () {
        if (closedNow()) return showClosed();
        if (row.kind === 'properties') return startProps(row);
        prepare(row); setupBar(); if (C.event_form) setupEventForm(); renderFrame();
        return startMenus().then(function () {
          if (!MENU) { renderCats(); renderGrid(); renderBar(); }
          cartLayout();
          bind();
          $('state').hidden = true; $('siteView').hidden = false; syncBar();
          /* תבנית עם פתיחה מורחבת (showcase.js): נטענת רק כשבעל העסק בחר תבנית, או בתצוגה מקדימה ?tpl= */
          var detail = { C: C, cats: cats, items: items, menu: !!MENU };
          try { document.dispatchEvent(new CustomEvent('bizcat:ready', { detail: detail })); } catch (e) {}
          var tpl = new URLSearchParams(location.search).get('tpl') || C.template;
          if (tpl && tpl !== 'classic' && !document.getElementById('sc')) {
            if (!document.querySelector('link[href^="/catalog/showcase.css"]')) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = SHOWCASE_CSS; document.head.appendChild(l); }
            (window.BizcatShowcase ? Promise.resolve() : loadScript(SHOWCASE_JS)).then(function () { if (window.BizcatShowcase) window.BizcatShowcase(detail); }).catch(function () {});
          }
          if (!MENU) fromHash();
          if (WINDOWS.length) {   // העמוד נשאר פתוח עד כניסת השבת: נסגר לבד
            setInterval(function () { if (closedNow()) showClosed(); }, 60000);
            document.addEventListener('visibilitychange', function () { if (!document.hidden && closedNow()) showClosed(); });
          }
        });
      });
    }).catch(function () {
      showState('לא הצלחנו לטעון את הקטלוג', 'בדקו את החיבור לאינטרנט ונסו לרענן את העמוד.', false);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
