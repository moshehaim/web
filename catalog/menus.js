/* קטלוג בשכונה — תפריטים לקייטרינג (bizcat_menus). נטען רק בקטלוג עם טופס אירוע שיש בו תפריטים.
 * הלקוח בוחר תפריט (מחיר לסועד), ובו מנות לפי קטגוריות עם מכסה ("2 מתוך 2"). בחירה מעבר למכסה מותרת — עם הערה, והיא מסומנת לבעל העסק.
 * בקטגוריה עם "חלוקת מנות" (ראשונות / עיקריות) הלקוח מחלק את מספר הסועדים בין המנות שבחר.
 * תפריט שבת: שלוש סעודות (שמות שבעל העסק יכול לשנות; שם ריק = הסעודה כבויה).
 * סה"כ משוער = (מחיר לסועד + תוספות לסועד) × סועדים + שדרוגי מנות × מנות. הסכום הסופי — של בעל העסק. */
(function () {
  var H, C, MENUS = [], ITEMS = {}, CATS = {}, sel = null, KEY = '';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return H.esc(s); }
  function money(n) { var t = H.fmt(Math.round(Number(n) * 100) / 100); return /₪/.test(t) ? t : t + ' ₪'; }
  function menuById(id) { return MENUS.filter(function (m) { return m.id === id; })[0] || null; }
  function cur() { return sel && menuById(sel.menu); }
  function load() { try { var v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && menuById(v.menu)) return v; } catch (e) {} return null; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(sel)); } catch (e) {} }
  function sections(m) {
    return m.bizcat_menu_sections.filter(function (s) { return CATS[s.category_id] && (m.kind !== 'shabbat' || mealOn(m, s.meal)); })
      .sort(function (a, b) { return a.meal - b.meal || a.sort_order - b.sort_order; });
  }
  function mealOn(m, n) { return n >= 1 && n <= 3 && String((m.meal_names || [])[n - 1] || '').trim() !== ''; }
  function mealName(m, n) { return String((m.meal_names || [])[n - 1] || ''); }
  function itemsOf(s) { return (CATS[s.category_id] || { items: [] }).items; }
  function picksOf(sid) { return (sel.picks[sid] = sel.picks[sid] || {}); }
  function chosen(s) { var p = picksOf(s.id); return itemsOf(s).filter(function (i) { return Object.prototype.hasOwnProperty.call(p, i.id); }); }
  function upgradeFor(m, itemId) { return m.bizcat_menu_extras.filter(function (x) { return x.item_id === itemId; })[0] || null; }
  function generalExtras(m) { return m.bizcat_menu_extras.filter(function (x) { return !x.item_id; }).sort(function (a, b) { return a.sort_order - b.sort_order; }); }
  function underTxt(m, u) { var c = CATS[u.s.category_id].name; return (m.kind === 'shabbat' ? mealName(m, u.s.meal) + ' – ' : '') + c + ': נבחרו ' + u.n + ' מתוך ' + u.s.included; }
  function guests() { var g = Number(sel && sel.guests); return g >= 1 && g <= 5000 && Math.round(g) === g ? g : 0; }

  /* ── חישוב ── */
  function calc() {
    var m = cur(); if (!m) return null;
    var g = guests(), per = Number(m.price_per_guest || 0), upg = [], over = [], under = [], splitBad = [], count = 0;
    generalExtras(m).forEach(function (x) { if (sel.extras.indexOf(x.id) >= 0) per += Number(x.price_per_guest); });
    sections(m).forEach(function (s) {
      var ch = chosen(s); count += ch.length;
      if (ch.length > s.included) over.push({ s: s, n: ch.length });
      if (ch.length < s.included) under.push({ s: s, n: ch.length });
      if (s.split && ch.length && g) { var tot = ch.reduce(function (a, i) { return a + (Number(picksOf(s.id)[i.id]) || 0); }, 0); if (tot !== g) splitBad.push({ s: s, tot: tot }); }
      ch.forEach(function (i) {
        var u = upgradeFor(m, i.id); if (!u) return;
        var q = s.split ? (Number(picksOf(s.id)[i.id]) || 0) : g;
        upg.push({ x: u, item: i, qty: q, amount: Number(u.price_per_guest) * q });
      });
    });
    var est = g ? per * g + upg.reduce(function (a, u) { return a + u.amount; }, 0) : 0;
    return { m: m, g: g, per: per, upg: upg, over: over, under: under, splitBad: splitBad, count: count, est: est, base: m.price_per_guest };
  }

  /* ── תצוגה: רשימת תפריטים ── */
  function quotaLine(m) {
    var seen = {};
    return sections(m).filter(function (s) { var k = s.category_id; if (m.kind === 'shabbat') k += s.meal; if (seen[k]) return false; seen[k] = 1; return s.included > 0; })
      .slice(0, 6).map(function (s) { return s.included + ' ' + CATS[s.category_id].name; }).join(' · ');
  }
  function renderList() {
    var box = $('menuBox');
    box.innerHTML = '<div class="sec-h"><h2 id="heading">התפריטים שלנו</h2><span class="rule"></span></div>' +
      '<p class="mintro">בוחרים תפריט, ובו את המנות. המחיר לסועד, והחשבון הסופי נסגר מול העסק.</p>' +
      '<div class="mlist">' + MENUS.map(function (m) {
        return '<article class="mcard"><div class="mtop"><h3>' + esc(m.name) + '</h3>' + (m.kind === 'shabbat' ? '<span class="mkind">שבת · ' + [1, 2, 3].filter(function (n) { return mealOn(m, n); }).length + ' סעודות</span>' : '') + '</div>' +
          (m.price_per_guest != null ? '<p class="mprice"><b>' + money(m.price_per_guest) + '</b> לסועד</p>' : '<p class="mprice">מחיר לפי פנייה</p>') +
          (m.description ? '<p class="mdesc">' + esc(m.description) + '</p>' : '') +
          '<p class="mquota">' + esc(quotaLine(m)) + '</p>' +
          (m.min_guests ? '<p class="mmin">מינימום ' + m.min_guests + ' סועדים</p>' : '') +
          '<button type="button" class="btn btn-blue" data-mpick="' + m.id + '">לבחירת המנות<span class="sr"> בתפריט ' + esc(m.name) + '</span></button></article>';
      }).join('') + '</div>';
  }

  /* ── תצוגה: בניית התפריט ── */
  function renderBuilder() {
    var m = cur(), r = calc(), box = $('menuBox'), html = '';
    html += '<button type="button" class="mback" data-mback="1">← לכל התפריטים</button>' +
      '<div class="mhead"><div><h2 id="heading">' + esc(m.name) + '</h2>' + (m.description ? '<p class="mdesc">' + esc(m.description) + '</p>' : '') + '</div>' +
      (m.price_per_guest != null ? '<p class="mprice"><b>' + money(m.price_per_guest) + '</b> לסועד</p>' : '') + '</div>' +
      '<div class="mguests"><label for="mGuests">מספר סועדים</label><input id="mGuests" type="number" inputmode="numeric" min="1" max="5000" step="1" value="' + (sel.guests || '') + '" placeholder="למשל 60">' +
      (m.min_guests ? '<span class="mmin">מינימום ' + m.min_guests + '</span>' : '') + '</div>' +
      '<p class="mwarn" id="mGuestsNote" role="status">' + (r.g && m.min_guests && r.g < m.min_guests ? 'בתפריט הזה מינימום ' + m.min_guests + ' סועדים. אפשר לשלוח, והעסק יחזור אליכם.' : '') + '</p>';
    var lastMeal = -1;
    sections(m).forEach(function (s) {
      if (m.kind === 'shabbat' && s.meal !== lastMeal) { lastMeal = s.meal; html += '<h3 class="mmeal">' + esc(mealName(m, s.meal)) + '</h3>'; }
      var ch = chosen(s), cat = CATS[s.category_id], hid = 'ms_' + s.id;
      var overN = ch.length - s.included;
      var hx = m.kind === 'shabbat' ? 'h4' : 'h3';
      html += '<div class="msec" data-sec="' + s.id + '"><div class="msh"><' + hx + ' id="' + hid + '">' + esc(cat.name) + '</' + hx + '>' +
        '<span class="mcount' + (overN > 0 ? ' over' : ch.length === s.included && s.included ? ' full' : '') + '">' +
        (s.included ? ch.length + ' מתוך ' + s.included : ch.length + ' נבחרו') + '</span></div>' +
        (s.split ? '<p class="mhint">מחלקים את מספר הסועדים בין המנות שבוחרים.</p>' : '') +
        '<div class="mitems">' + itemsOf(s).map(function (i) {
          var on = Object.prototype.hasOwnProperty.call(picksOf(s.id), i.id), u = upgradeFor(m, i.id), im0 = i.images && i.images[0], img = im0 && (im0.thumb_url || im0.image_url);
          return '<div class="mit' + (on ? ' on' : '') + '">' +
            '<button type="button" class="mtog" data-mtog="' + s.id + '|' + i.id + '" aria-pressed="' + on + '">' +
            (img ? '<img src="' + esc(img) + '" alt="" loading="lazy">' : '<span class="mph" aria-hidden="true"></span>') +
            '<span class="mtx"><b>' + esc(i.name) + '</b>' + (i.description ? '<small>' + esc(String(i.description).split('\n')[0]) + '</small>' : '') +
            (u ? '<em>תוספת ' + money(u.price_per_guest) + ' לסועד</em>' : '') + '</span>' +
            '<span class="mchk" aria-hidden="true">' + (on ? '✓' : '+') + '</span></button>' +
            (on && s.split ? '<label class="mqty">מנות <input type="number" inputmode="numeric" min="0" max="5000" step="1" data-mqty="' + s.id + '|' + i.id + '" value="' + (picksOf(s.id)[i.id] || '') + '" aria-label="מספר מנות: ' + esc(i.name) + '"></label>' : '') +
            '</div>';
        }).join('') + '</div>' +
        '<p class="mwarn" role="status">' + secNote(s, r) + '</p></div>';
    });
    var ex = generalExtras(m);
    if (ex.length) {
      html += '<div class="msec"><div class="msh"><' + (m.kind === 'shabbat' ? 'h3' : 'h3') + ' id="mExH">תוספות בתשלום</' + (m.kind === 'shabbat' ? 'h3' : 'h3') + '></div><div class="mextras" role="group" aria-labelledby="mExH">' + ex.map(function (x) {
        return '<label class="mex"><input type="checkbox" data-mex="' + x.id + '"' + (sel.extras.indexOf(x.id) >= 0 ? ' checked' : '') + '> <span>' + esc(x.name) + '</span> <b>' + money(x.price_per_guest) + ' לסועד</b></label>';
      }).join('') + '</div></div>';
    }
    box.innerHTML = html;
  }
  function secNote(s, r) {
    var ch = chosen(s), n = [];
    if (s.included && ch.length > s.included) n.push('בחרתם ' + ch.length + ', בתפריט כלולים ' + s.included + '. אפשר להמשיך — העסק יחזור אליכם לגבי התוספת.');
    if (s.split && ch.length && r.g) {
      var tot = ch.reduce(function (a, i) { return a + (Number(picksOf(s.id)[i.id]) || 0); }, 0);
      n.push(tot === r.g ? 'חולקו ' + tot + ' מתוך ' + r.g + ' סועדים ✓' : 'חולקו ' + tot + ' מתוך ' + r.g + ' סועדים.');
    }
    return n.join(' ');
  }
  function render() { if (cur()) renderBuilder(); else renderList(); $('menuOrder').hidden = !cur(); renderBar(); }
  /* סיכום ההזמנה מעל טופס פרטי האירוע */
  function renderSummary(r) {
    var el = $('mSum'); if (!el) return;
    if (!r) { el.innerHTML = ''; return; }
    var m = r.m, h = '<div class="msumh"><h3>' + esc(m.name) + (m.price_per_guest != null ? ' · ' + money(m.price_per_guest) + ' לסועד' : '') + '</h3>' +
      '<button type="button" class="lnk" data-mfix="1">שינוי</button></div>';
    h += '<p class="msg">' + (r.g ? r.g + ' סועדים' : '<span class="mwarnx">עוד לא נכתב מספר סועדים</span>') + '</p>';
    if (!r.count) h += '<p class="mwarnx">עוד לא נבחרו מנות.</p>';
    else h += '<ul class="msl">' + summaryLines(r).map(function (l) { return /^— /.test(l) ? '<li class="mml">' + esc(l.replace(/^— | —$/g, '')) + '</li>' : '<li>' + esc(l) + '</li>'; }).join('') + '</ul>';
    var ex = generalExtras(m).filter(function (x) { return sel.extras.indexOf(x.id) >= 0; });
    if (ex.length) h += '<p class="msm"><b>תוספות:</b> ' + ex.map(function (x) { return esc(x.name) + ' (' + money(x.price_per_guest) + ' לסועד)'; }).join(', ') + '</p>';
    if (r.upg.length) h += '<p class="msm"><b>שדרוגים:</b> ' + r.upg.map(function (u) { return esc(u.x.name) + ' – ' + u.qty + ' × ' + money(u.x.price_per_guest); }).join(', ') + '</p>';
    var warn = r.under.map(function (u) { return 'חסר: ' + underTxt(m, u); }).concat(r.splitBad.map(function (b) { return 'חלוקת מנות ב' + CATS[b.s.category_id].name + ': ' + b.tot + ' מתוך ' + r.g; }));
    if (warn.length) h += '<ul class="mswarn">' + warn.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>';
    if (r.g && m.price_per_guest != null) h += '<p class="mstot">סה"כ משוער: <b>' + money(r.est) + '</b><small>הסכום הסופי נקבע מול העסק</small></p>';
    el.innerHTML = h;
  }

  /* ── הפס התחתון: תפריט, מספר מנות שנבחרו, סה"כ משוער ── */
  function renderBar() {
    var r = calc(), bar = $('bar');
    renderSummary(r);
    var cartM = bar.classList.contains('cart');
    bar.classList.toggle('is-empty', !r || !r.count);
    if (!r || !r.count) {
      H.setBarOpen(false);
      if (!cartM) { bar.hidden = true; return; }
      bar.hidden = false; $('barTitle').textContent = '';
      $('chips').innerHTML = '<p class="cempty">' + (r ? 'בתפריט "' + esc(r.m.name) + '": עוד לא נבחרו מנות. בוחרים מנות בכל קטגוריה, וההזמנה תופיע כאן.' : 'בוחרים תפריט, ואז את המנות. ההזמנה תופיע כאן.') + '</p>';
      H.syncBar(); return;
    }
    bar.hidden = false;
    $('barTitle').textContent = r.m.name + ' · ' + (r.count === 1 ? 'מנה אחת' : r.count + ' מנות');
    /* עגלה לקייטרינג: לכל קטגוריה כמה נבחרו מתוך המכסה, ומה נבחר */
    var lastMeal = -1, rows = '<div class="cmenu"><b>' + esc(r.m.name) + '</b>' + (r.g ? ' · ' + r.g + ' סועדים' : '') + '</div>';
    sections(r.m).forEach(function (sx) {
      var ch = chosen(sx); if (!ch.length && !sx.included) return;
      if (r.m.kind === 'shabbat' && sx.meal !== lastMeal) { lastMeal = sx.meal; rows += '<div class="cmeal">' + esc(mealName(r.m, sx.meal)) + '</div>'; }
      var st = ch.length > sx.included ? ' over' : ch.length === sx.included ? ' full' : '';
      rows += '<div class="lrow csec"><span class="cn">' + esc(CATS[sx.category_id].name) + '</span><span class="cc' + st + '">' + ch.length + ' מתוך ' + sx.included + '</span>' +
        (ch.length ? '<span class="ci">' + ch.map(function (i) { var q = picksOf(sx.id)[i.id]; return esc(i.name) + (sx.split && q ? ' (' + q + ')' : ''); }).join(', ') + '</span>' : '') + '</div>';
    });
    var exs = generalExtras(r.m).filter(function (x) { return sel.extras.indexOf(x.id) >= 0; });
    if (exs.length) rows += '<div class="lrow csec"><span class="cn">תוספות</span><span class="ci">' + exs.map(function (x) { return esc(x.name); }).join(', ') + '</span></div>';
    $('chips').innerHTML = rows;
    $('total').parentNode.hidden = false;
    $('total').textContent = r.g ? money(r.est) : (r.base != null ? money(r.per) + ' לסועד' : 'לפי פנייה');
    $('send').textContent = 'המשך להזמנה'; $('send').removeAttribute('target'); $('send').setAttribute('href', '#order');
    H.syncBar();
  }
  function summaryLines(r) {
    var out = [], m = r.m, lastMeal = -1;
    sections(m).forEach(function (s) {
      var ch = chosen(s); if (!ch.length) return;
      if (m.kind === 'shabbat' && s.meal !== lastMeal) { lastMeal = s.meal; out.push('— ' + mealName(m, s.meal) + ' —'); }
      out.push(CATS[s.category_id].name + ': ' + ch.map(function (i) { var q = picksOf(s.id)[i.id]; return i.name + (s.split && q ? ' (' + q + ')' : ''); }).join(', '));
    });
    return out;
  }

  /* ── ממשק לטופס האירוע ב-catalog.js ── */
  var api = {
    active: function () { return !!cur(); },
    count: function () { var r = calc(); return r ? r.count : 0; },
    guests: function () { return sel && sel.guests; },
    setGuests: function (g) { if (!sel) return; sel.guests = g; save(); renderBar(); },
    minGuests: function () { var m = cur(); return m && m.min_guests; },
    isShabbat: function () { var m = cur(); return !!(m && m.kind === 'shabbat'); },
    payload: function () {
      var picks = [];
      Object.keys(sel.picks).forEach(function (sid) { Object.keys(sel.picks[sid]).forEach(function (iid) { picks.push({ s: sid, i: iid, n: sel.picks[sid][iid] === '' ? null : Number(sel.picks[sid][iid]) || null }); }); });
      return { id: sel.menu, picks: picks, extras: sel.extras.slice() };
    },
    message: function () {
      var r = calc(), m = r.m, t = '*תפריט: ' + m.name + '*' + (m.price_per_guest != null ? ' (' + money(m.price_per_guest) + ' לסועד)' : '') + '\n', lastMeal = -1;
      sections(m).forEach(function (s) {
        var ch = chosen(s); if (!ch.length) return;
        if (m.kind === 'shabbat' && s.meal !== lastMeal) { lastMeal = s.meal; t += '\n_' + mealName(m, s.meal) + '_\n'; }
        t += CATS[s.category_id].name + (s.included ? ' (' + ch.length + ' מתוך ' + s.included + ')' : '') + (ch.length > s.included && s.included ? ' ⚠ מעבר למכסה' : '') + ':\n' +
          ch.map(function (i) { var q = picksOf(s.id)[i.id]; return '• ' + i.name + (s.split ? ' – ' + (q || 0) + ' מנות' : ''); }).join('\n') + '\n';
      });
      var ex = generalExtras(m).filter(function (x) { return sel.extras.indexOf(x.id) >= 0; });
      if (ex.length) t += '\n*תוספות:* ' + ex.map(function (x) { return x.name + ' (' + money(x.price_per_guest) + ' לסועד)'; }).join(', ') + '\n';
      if (r.upg.length) t += '*שדרוגים:* ' + r.upg.map(function (u) { return u.x.name + ' – ' + u.qty + ' × ' + money(u.x.price_per_guest); }).join(', ') + '\n';
      if (r.under.length) t += '⚠ לא הושלם: ' + r.under.map(function (u) { return underTxt(m, u); }).join(', ') + '\n';
      if (r.splitBad.length) t += '⚠ חלוקת מנות: ' + r.splitBad.map(function (b) { return CATS[b.s.category_id].name + ' ' + b.tot + ' מתוך ' + r.g; }).join(', ') + '\n';
      if (r.g && m.min_guests && r.g < m.min_guests) t += '⚠ פחות מהמינימום (' + m.min_guests + ' סועדים)\n';
      if (r.g && m.price_per_guest != null) t += '\n*סה"כ משוער: ' + money(r.est) + '*\n(הסכום הסופי ייקבע מול העסק)';
      return t;
    },
    formHost: function () { return $('mOrdForm'); },
    missing: function () { var r = calc(); return r ? r.under.map(function (u) { return underTxt(r.m, u); }) : []; },
    /* לפני פתיחת טופס ההזמנה: אם לא נבחרו כל הסוגים — הודעה. הלקוח מחליט: להשלים, או להמשיך בכל זאת */
    confirmMissing: function (onGo) {
      var r = calc(), opener = document.activeElement;
      var sh = document.createElement('div'); sh.className = 'shade'; sh.id = 'mMissShade';
      sh.innerHTML = '<div class="dlg eform mmiss" role="alertdialog" aria-modal="true" aria-labelledby="mMissT" aria-describedby="mMissD">' +
        '<div class="eh"><h2 id="mMissT">עוד לא בחרתם הכול</h2><button type="button" class="x" data-mm="close" aria-label="סגירה">×</button></div>' +
        '<div id="mMissD"><p>בתפריט "' + esc(r.m.name) + '" כלולים עוד:</p><ul>' + r.under.map(function (u) {
          return '<li>' + esc(underTxt(r.m, u)) + '</li>'; }).join('') + '</ul><p class="ehint">אפשר להשלים עכשיו, או להמשיך — העסק יראה מה חסר.</p></div>' +
        '<div class="mmbtns"><button type="button" class="btn btn-blue" data-mm="fix">להשלים את הבחירה</button><button type="button" class="btn btn-ghost" data-mm="go">להמשיך להזמנה</button></div></div>';
      document.body.appendChild(sh); document.body.style.overflow = 'hidden';
      function done(how) {
        document.removeEventListener('keydown', key); sh.remove(); document.body.style.overflow = '';
        if (how === 'go') return onGo();
        if (how === 'fix') {
          var first = r.under[0].s, sec = document.querySelector('#menuBox [data-sec="' + first.id + '"]'), hd = sec && sec.querySelector('h3,h4');
          if (H.setBarOpen) H.setBarOpen(false);
          if (hd) return H.goTo(hd);
        }
        if (opener && opener.focus && document.contains(opener)) opener.focus();
      }
      function key(e) { if (e.key === 'Escape') { e.preventDefault(); return done('close'); } if (H.trapTab) H.trapTab(e, sh.firstChild); }
      document.addEventListener('keydown', key);
      sh.addEventListener('click', function (e) { var b = e.target.closest('[data-mm]'); if (b) done(b.getAttribute('data-mm')); else if (e.target === sh) done('close'); });
      sh.querySelector('[data-mm="fix"]').focus();
    },
    estimateText: function () { var r = calc(); return r && r.g && r.m.price_per_guest != null ? money(r.est) : ''; }
  };

  function bind() {
    var box = $('menuBox');
    $('menuOrder').addEventListener('click', function (e) { if (e.target.closest('[data-mfix]')) H.goTo($('heading')); });
    box.addEventListener('click', function (e) {
      var t = e.target.closest('[data-mpick],[data-mback],[data-mtog]'); if (!t) return;
      if (t.dataset.mpick) {
        if (!sel || sel.menu !== t.dataset.mpick) sel = { menu: t.dataset.mpick, picks: {}, extras: [], guests: sel ? sel.guests : '' };
        save(); render(); H.goTo($('menuBox')); H.announce('תפריט ' + cur().name + ' נבחר');
      } else if (t.dataset.mback) {
        sel = null; try { localStorage.removeItem(KEY); } catch (er) {} render(); var b = box.querySelector('[data-mpick]'); if (b) b.focus();
      } else if (t.dataset.mtog) {
        var p = t.dataset.mtog.split('|'), picks = picksOf(p[0]), s = cur().bizcat_menu_sections.filter(function (x) { return x.id === p[0]; })[0];
        var it = ITEMS[p[1]], was = Object.prototype.hasOwnProperty.call(picks, p[1]);
        if (was) delete picks[p[1]]; else picks[p[1]] = '';
        save();
        H.keepFocus(render);
        if (!was && s.split) { var q = box.querySelector('[data-mqty="' + p[0] + '|' + p[1] + '"]'); if (q && !guests()) { /* בלי מספר סועדים — נשארים בכפתור */ } }
        var ch = chosen(s);
        H.announce((was ? 'הוסר: ' : 'נבחר: ') + it.name + '. ' + CATS[s.category_id].name + ': ' + (s.included ? ch.length + ' מתוך ' + s.included : ch.length + ' נבחרו') +
          (s.included && ch.length > s.included ? '. מעבר למכסה' : ''));
      }
    });
    box.addEventListener('input', function (e) {
      var t = e.target;
      if (t.id === 'mGuests') { sel.guests = t.value; save(); refresh(); }
      else if (t.dataset.mqty) { var p = t.dataset.mqty.split('|'); picksOf(p[0])[p[1]] = t.value; save(); refresh(); }
    });
    box.addEventListener('change', function (e) {
      var t = e.target; if (!t.dataset.mex) return;
      var i = sel.extras.indexOf(t.dataset.mex); if (t.checked && i < 0) sel.extras.push(t.dataset.mex); if (!t.checked && i >= 0) sel.extras.splice(i, 1);
      save(); renderBar();
    });
  }
  /* עדכון ההערות והפס בלי לצייר מחדש (כדי לא לאבד את הסמן בשדה) */
  function refresh() {
    var r = calc(), m = r.m;
    $('mGuestsNote').textContent = r.g && m.min_guests && r.g < m.min_guests ? 'בתפריט הזה מינימום ' + m.min_guests + ' סועדים. אפשר לשלוח, והעסק יחזור אליכם.' : '';
    [].forEach.call($('menuBox').querySelectorAll('.msec[data-sec]'), function (sec) {
      var s = m.bizcat_menu_sections.filter(function (x) { return x.id === sec.getAttribute('data-sec'); })[0];
      if (s) sec.querySelector('.mwarn').textContent = secNote(s, r);
    });
    renderBar();
  }

  window.BizcatMenus = {
    start: function (catalog, menus, helpers) {
      H = helpers; C = catalog; KEY = 'bizcat_menu_' + C.slug;
      helpers.items.forEach(function (i) { ITEMS[i.id] = i; });
      helpers.cats.forEach(function (c) { CATS[c.id] = { name: c.name, items: helpers.items.filter(function (i) { return i.category_id === c.id; }) }; });
      MENUS = menus.filter(function (m) { return m.bizcat_menu_sections && m.bizcat_menu_sections.length; })
        .sort(function (a, b) { return a.sort_order - b.sort_order; });
      MENUS.forEach(function (m) { m.bizcat_menu_extras = m.bizcat_menu_extras || []; });
      if (!MENUS.length) return null;
      sel = load();
      if (sel) { sel.picks = sel.picks || {}; sel.extras = sel.extras || []; }
      // במקום החיפוש, הקטגוריות והרשת — אזור התפריטים
      ['featuredSec', 'cats'].forEach(function (id) { var el = $(id); if (el) el.hidden = true; });
      var srch = document.querySelector('.mainc .search'); if (srch) srch.hidden = true;
      var all = $('all'); all.innerHTML = '<div id="menuBox" class="menubox"></div>' +
        /* שלב 2 בעמוד עצמו: סיכום ההזמנה, ומתחתיו טופס פרטי האירוע (catalog.js מעביר אותו לכאן) */
        '<section id="menuOrder" class="morder" aria-labelledby="mOrdH" hidden><div class="sec-h"><h2 id="mOrdH">סיכום ופרטי האירוע</h2><span class="rule"></span></div>' +
        '<div class="msum" id="mSum"></div><div id="mOrdForm"></div></section>';
      // ניווט ופתיחה: "התפריטים" במקום "כל המנות", בלי "קטגוריות"
      [].forEach.call(document.querySelectorAll('[data-go="all"]'), function (b) { b.textContent = b.closest('.nav') ? 'התפריטים' : 'לתפריטים'; });
      [].forEach.call(document.querySelectorAll('.nav [data-go="cats"]'), function (b) { b.hidden = true; });
      var how = $('howSteps');
      if (how) how.innerHTML = [['בוחרים תפריט', 'לכל תפריט מחיר לסועד, ומה כלול בו.'], ['בוחרים מנות', 'בכל קטגוריה כתוב כמה מנות כלולות. בעיקריות מחלקים את מספר הסועדים בין המנות.'],
        ['שולחים את ההזמנה', 'ממלאים את פרטי האירוע, והעסק חוזר אליכם לאישור ולמחיר הסופי.']].map(function (x, n) {
        return '<li><span class="num">' + (n + 1) + '</span><div><b>' + x[0] + '</b><p>' + x[1] + '</p></div></li>';
      }).join('');
      bind(); render();
      return api;
    }
  };
})();
