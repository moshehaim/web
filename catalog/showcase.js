/* פתיחה מורחבת לקטלוג: מנה גדולה בצלחת על רקע צבעוני, ובגלילה מתחלפת לקטגוריה הבאה (צבע, מנה, כותרת).
 * נטען רק בעמודים שמבקשים אותו (<script src="/catalog/showcase.js">), ומקבל את הנתונים מ-catalog.js באירוע bizcat:ready.
 * בלי תנועה (prefers-reduced-motion) מוצגים פאנלים רגילים זה מתחת לזה. */
(function () {
  'use strict';
  var PAL = [
    { bg: '#B5301A', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#7E200F' },
    { bg: '#F2B705', ink: '#2B1A12', cta: '#2B1A12', ctaInk: '#FFE7A3' },
    { bg: '#2F6B3A', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#1F4A27' },
    { bg: '#7A2E5A', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#5A1F42' },
    { bg: '#0E6467', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#0A4446' },
    { bg: '#A8481B', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#6E2E10' }
  ];
  var INTRO = { bg: '#2B1A12', ink: '#FFF3E6', cta: '#F2B705', ctaInk: '#2B1A12' };
  /* קטלוג מוצרים (לא קייטרינג): צבעי אירוע, בסיס כחול לילה */
  var PAL_GOODS = [   // אירועים: גוונים עמוקים ויוקרתיים, טקסט שנהב וזהב
    { bg: '#0F3B2E', ink: '#F4EEE3', cta: '#C9A45C', ctaInk: '#17130C' },
    { bg: '#4A1424', ink: '#F4EEE3', cta: '#C9A45C', ctaInk: '#17130C' },
    { bg: '#14213D', ink: '#F4EEE3', cta: '#C9A45C', ctaInk: '#17130C' },
    { bg: '#2E1A3A', ink: '#F4EEE3', cta: '#C9A45C', ctaInk: '#17130C' },
    { bg: '#3A2A14', ink: '#F4EEE3', cta: '#C9A45C', ctaInk: '#17130C' },
    { bg: '#1E2A2A', ink: '#F4EEE3', cta: '#C9A45C', ctaInk: '#17130C' }
  ];
  var INTRO_GOODS = { bg: '#121212', ink: '#F4EEE3', cta: '#C9A45C', ctaInk: '#17130C' };
  /* בהיר ואלגנטי: שנהב, שמפניה, ורוד עתיק, מרווה ואבן — טקסט פחם */
  var PAL_LIGHT = [
    { bg: '#EFE6D6', ink: '#1C1A17', cta: '#1C1A17', ctaInk: '#FBF8F3' },
    { bg: '#F1E2DD', ink: '#1C1A17', cta: '#1C1A17', ctaInk: '#FBF8F3' },
    { bg: '#E3E8DD', ink: '#1C1A17', cta: '#1C1A17', ctaInk: '#FBF8F3' },
    { bg: '#E9E4DC', ink: '#1C1A17', cta: '#1C1A17', ctaInk: '#FBF8F3' },
    { bg: '#E2E5EA', ink: '#1C1A17', cta: '#1C1A17', ctaInk: '#FBF8F3' },
    { bg: '#F3EBDD', ink: '#1C1A17', cta: '#1C1A17', ctaInk: '#FBF8F3' }
  ];
  var INTRO_LIGHT = { bg: '#FBF8F3', ink: '#1C1A17', cta: '#1C1A17', ctaInk: '#FBF8F3' };
  /* צבעוני ושמח: צבעים חזקים שמתאימים זה לזה — לאירועי ילדים ומסיבות */
  var PAL_FUN = [
    { bg: '#1A56C4', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#123B8A' },
    { bg: '#FFC93C', ink: '#141B2D', cta: '#141B2D', ctaInk: '#FFE59A' },
    { bg: '#C2185B', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#8A1040' },
    { bg: '#0A7564', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#065446' },
    { bg: '#7A4FD0', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#4F2F94' },
    { bg: '#B4461A', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#7A2E0F' }
  ];
  var INTRO_FUN = { bg: '#141B2D', ink: '#F2F5FA', cta: '#FFC93C', ctaInk: '#141B2D' };
  /* התבניות. צורה: plate = צלחת עגולה, dark = מלבן על רקע כהה קבוע, frame = מלבן עם מסגרת זהב, tilt = מלבן עם מסגרת לבנה והטיה */
  var TPL = {
    warm:  { shape: 'plate' },
    dark:  { shape: 'dark' },
    lux:   { shape: 'frame', serif: 1 },
    light: { shape: 'frame', serif: 1 },
    fun:   { shape: 'tilt' }
  };
  var MAX = 4;
  /* סגנון כהה: רקע כהה קבוע עם הילה בצבע הקטגוריה, תמונה מלבנית במקום צלחת, בלי סיבוב. בינתיים בכתובת ?sc=dark */
  var DARK = false;
  var DARK_BG = '#15100C', DARK_INK = '#F6EBDD';
  /* בלי תמונות: "תפריט מודפס" — כרטיס תפריט עם איור קו לכל קטגוריה. מופעל לבד כשאין מספיק תמונות; לבדיקה: ?noimg=1 */
  var NOIMG = /(^|[?&])noimg=1(&|$)/.test(location.search);
  var ILL = {
    bowl: '<path d="M8 30h48a24 20 0 0 1-48 0z"/><path d="M20 50h24"/><path d="M22 30c0-7 5-12 11-13"/><path d="M30 30c1-9 8-15 17-14-1 8-8 14-17 14"/><path d="M18 30c-3-6-1-11 4-13 3 5 2 10-4 13"/><circle cx="40" cy="25" r="2.5"/>',
    fish: '<path d="M6 32c10-12 30-14 42 0-12 14-32 12-42 0z"/><path d="M48 32l11-9v18z"/><circle cx="16" cy="30" r="1.8"/><path d="M26 25c3 4 3 10 0 14"/><path d="M33 24c3 5 3 11 0 16"/>',
    cloche: '<path d="M10 44a22 22 0 0 1 44 0"/><path d="M5 44h54"/><path d="M12 50h40"/><circle cx="32" cy="19" r="2.5"/><path d="M32 22v0"/><path d="M19 36a14 14 0 0 1 8-9"/>',
    pot: '<path d="M12 28h40v16a8 8 0 0 1-8 8H20a8 8 0 0 1-8-8z"/><path d="M9 28h46"/><path d="M5 32h7M52 32h7"/><path d="M25 20c-2-3 2-5 0-8"/><path d="M32 20c-2-3 2-5 0-8"/><path d="M39 20c-2-3 2-5 0-8"/>',
    rice: '<path d="M8 32h48a24 18 0 0 1-48 0z"/><path d="M20 50h24"/><path d="M14 32c4-9 32-9 36 0"/><path d="M24 25l2 1M31 23l2 1M38 25l2 1M28 28l2 1M35 28l2 1"/><path d="M44 10l-6 16M50 12l-9 15"/>',
    bread: '<path d="M8 42c0-13 11-21 24-21s24 8 24 21v6H8z"/><path d="M20 30l5 7M30 27l5 7M40 29l5 7"/><path d="M8 48h48"/>',
    cake: '<path d="M12 50V32l40-12v30z"/><path d="M12 41l40-11"/><path d="M12 32c6 3 12-2 18-1s12-4 22-11"/><circle cx="44" cy="13" r="3"/><path d="M44 16v4"/>'
  };
  function illFor(name) {
    var n = name || '';
    if (/סלט|מטבל|ירק/.test(n)) return 'bowl';
    if (/דג|ראשונ/.test(n)) return 'fish';
    if (/תוספ|אורז|פסט/.test(n)) return 'rice';
    if (/לחם|חל(ה|ות)|מאפ/.test(n)) return 'bread';
    if (/קינוח|עוג|מתוק/.test(n)) return 'cake';
    if (/חמין|תבשיל|מרק|סיר/.test(n)) return 'pot';
    return 'cloche';
  }
  function ill(name) { return '<svg class="sc-ill" viewBox="0 0 64 64" aria-hidden="true">' + ILL[illFor(name)] + '</svg>'; }
  function menuCard(title, lines, icon) {
    return '<div class="sc-plate sc-menu">' + (icon === null ? '' : ill(icon)) + '<b class="sc-mh">' + esc(title) + '</b><span class="sc-orn" aria-hidden="true">✦</span><ul>' +
      lines.map(function (l) { return '<li><b>' + esc(l[0]) + '</b>' + (l[1] ? '<small>' + esc(l[1]) + '</small>' : '') + '</li>'; }).join('') + '</ul></div>';
  }
  function priceTxt(it, C) { if (!it || it.price == null) return ''; return Number(it.eff != null ? it.eff : it.price).toLocaleString('he-IL') + ' ₪' + (C.price_unit ? ' ' + C.price_unit : ''); }
  function short(t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; }
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  var DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function sized(url, w) { return /images\.unsplash\.com/.test(url) ? url.replace(/([?&])w=\d+/, '$1w=' + w) : url; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(x) { return x * x * (3 - 2 * x); }
  function hex(c) { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
  function rgba(c, a) { return 'rgba(' + hex(c).join(',') + ',' + a + ')'; }
  function mixHex(a, b, t) { var x = hex(a), y = hex(b); return '#' + x.map(function (v, i) { return ('0' + Math.round(v + (y[i] - v) * t).toString(16)).slice(-2); }).join(''); }
  function mix(a, b, t) { var x = hex(a), y = hex(b); return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); }).join(',') + ')'; }

  /* פרק לכל קטגוריה שיש בה תמונה: המנה המובחרת (או הראשונה עם תמונה), ועוד שתיים קטנות מסביב. תמונה שכבר הופיעה לא חוזרת. */
  function chapters(cats, items) {
    var used = {}, out = [];
    function img(it) { return it.images && it.images[0] && it.images[0].image_url; }
    cats.forEach(function (c) {
      var withImg = items.filter(function (i) { return i.category_id === c.id && img(i) && !used[img(i)]; });
      if (!withImg.length) return;
      withImg.sort(function (a, b) { return (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0); });
      var main = withImg[0];
      out.push({ cat: c, item: main, img: img(main), sats: withImg.slice(1, 3).map(img), size: withImg.length });
    });
    /* יותר מדי פרקים: מוותרים קודם על קטגוריות עם מנה אחת */
    while (out.length > MAX) {
      var k = -1; for (var j = out.length - 1; j >= 0; j--) if (out[j].size < 2) { k = j; break; }
      out.splice(k >= 0 ? k : out.length - 1, 1);
    }
    out.forEach(function (ch) { used[ch.img] = 1; ch.sats.forEach(function (s) { used[s] = 1; }); });
    var rest = items.map(img).filter(function (u, i, a) { return u && !used[u] && a.indexOf(u) === i; });
    return { list: out, spare: rest };
  }

  function plate(url, alt) { return '<div class="sc-plate"><img src="' + esc(sized(url, 900)) + '" alt="' + esc(alt || '') + '" decoding="async"></div>'; }
  function sat(url, cls) { return url ? '<div class="sc-sat ' + cls + '" aria-hidden="true"><img src="' + esc(sized(url, 320)) + '" alt="" decoding="async"></div>' : ''; }

  function build(d) {
    var FOOD = !!(d.C.event_form || d.menu);
    /* התבנית: תצוגה מקדימה (?tpl=) קודמת לבחירה השמורה; בלי בחירה — חם לקייטרינג ויוקרתי לשאר */
    var qs = new URLSearchParams(location.search), name = qs.get('tpl') || (qs.get('sc') === 'dark' ? 'dark' : '') || d.C.template || (FOOD ? 'warm' : 'lux');
    if (!TPL[name]) return;   // classic או ערך לא מוכר: העמוד הרגיל
    /* בחירות נוספות של בעל העסק (עמודה design): צורת התמונות בפתיחה, ובחירת מנות בלי תמונות */
    var DES = d.C.design && typeof d.C.design === 'object' ? d.C.design : {};
    var SHAPE = qs.get('shape') || DES.shape || '';   // round / square / ריק = לפי התבנית
    var MENU_TEXT = qs.get('menuimg') === '0' || (qs.get('menuimg') !== '1' && DES.menu_images === false);
    var T = TPL[name], ROUND = SHAPE === 'round' || (SHAPE !== 'square' && T.shape === 'plate'), RECT = !ROUND;
    DARK = name === 'dark';
    if (name === 'lux') { PAL = PAL_GOODS; INTRO = INTRO_GOODS; }
    else if (name === 'light') { PAL = PAL_LIGHT; INTRO = INTRO_LIGHT; }
    else if (name === 'fun') { PAL = PAL_FUN; INTRO = INTRO_FUN; }
    var C = d.C, ch = NOIMG ? { list: [], spare: [] } : chapters(d.cats, d.items), list = ch.list, TEXT = false;
    if (list.length < 2) {   // אין מספיק תמונות: תפריט מודפס, קטגוריה לכל פרק
      TEXT = true;
      list = d.cats.map(function (c) { return { cat: c, dishes: d.items.filter(function (i) { return i.category_id === c.id; }) }; }).filter(function (x) { return x.dishes.length; }).slice(0, MAX);
      if (list.length < 2) return;
    }
    var nav = document.querySelector('.nav'), wrap = document.getElementById('wrap');
    if (!nav || !wrap) return;
    var mainBtn = document.querySelector('.banner .acts [data-go]');
    var go = mainBtn ? mainBtn.getAttribute('data-go') : 'all', goTxt = mainBtn ? mainBtn.textContent.trim() : 'לקטלוג';
    var introImg = TEXT ? '' : C.hero_image_url || ch.spare[0] || list[0].img;   // תמונת הפתיחה שבעל העסק בחר קודמת
    var introArt = TEXT ? menuCard(FOOD ? 'התפריט' : 'מה יש אצלנו', list.map(function (c) { return [c.cat.name, short(c.dishes.slice(0, 3).map(function (x) { return x.name; }).join(' · '), 48)]; }), FOOD ? '' : null)
      : plate(introImg, '') + sat(ch.spare[1] || list[1].img, 's1') + sat(ch.spare[2] || (list[2] && list[2].img), 's2');
    var panels = [], n = list.length + 1;

    panels.push({ pal: INTRO, word: C.title || '', html:
      '<div class="sc-txt"><span class="sc-kick">' + esc(C.service_area || C.title || '') + '</span>' +
      '<h2>' + esc(C.headline || C.title || '') + '</h2>' +
      (C.description ? '<p class="sc-desc">' + esc(C.description) + '</p>' : '') +
      '<button type="button" class="sc-cta" data-go="' + esc(go) + '">' + esc(goTxt) + ARROW + '</button></div>' +
      '<div class="sc-art">' + introArt + '</div>', cls: 'sc-intro', label: 'פתיחה' });

    list.forEach(function (c, i) {
      var btn = d.menu
        ? '<button type="button" class="sc-cta" data-go="' + esc(go) + '">' + esc(goTxt) + ARROW + '</button>'
        : '<button type="button" class="sc-cta" data-cat="' + esc(c.cat.id) + '">לראות ' + esc(c.cat.name) + ARROW + '</button>';
      panels.push({ pal: PAL[i % PAL.length], word: c.cat.name, label: c.cat.name, html:
        '<div class="sc-txt"><span class="sc-kick">' + ('0' + (i + 1)).slice(-2) + ' / ' + ('0' + list.length).slice(-2) + '</span>' +
        '<h2>' + esc(c.cat.name) + '</h2>' +
        (TEXT ? '' : '<p class="sc-dish">' + esc(c.item.name) + '</p>' + (!FOOD && priceTxt(c.item, C) ? '<p class="sc-price"><b>' + esc(priceTxt(c.item, C).split(' ₪')[0]) + ' ₪</b>' + esc(C.price_unit || '') + '</p>' : (c.item.desc ? '<p class="sc-desc">' + esc(c.item.desc) + '</p>' : ''))) + btn + '</div>' +
        '<div class="sc-art">' + (TEXT ? menuCard(c.cat.name, c.dishes.slice(0, 4).map(function (x) { return [x.name, FOOD ? short(x.desc, 60) : (priceTxt(x, C) || short(x.desc, 60))]; }), FOOD ? c.cat.name : null)
          : plate(c.img, c.item.name) + sat(c.sats[0], 's1') + sat(c.sats[1], 's2')) + '</div>' });
    });

    if (DARK) panels.forEach(function (p, i) { p.glow = i ? p.pal.bg : '#A8481B'; p.pal = { bg: DARK_BG, ink: DARK_INK, cta: '#D9A441', ctaInk: '#1A120C' }; });
    var sec = document.createElement('section');
    sec.className = 'sc tpl-' + name + (DARK ? ' sc-dark' : '') + (TEXT ? ' sc-text' : '') + (RECT && !DARK ? ' sc-rect' : '') + (ROUND ? ' sc-round' : '') + (T.serif ? ' sc-serif' : ''); sec.id = 'sc'; sec.setAttribute('aria-label', 'הצצה לתפריט');
    sec.innerHTML = '<div class="sc-stage">' + panels.map(function (p, i) {
      return '<article class="sc-p ' + (p.cls || '') + '" data-i="' + i + '" style="--pin:' + p.pal.ink + ';--pbg:' + p.pal.bg + ';--cta-bg:' + p.pal.cta + ';--cta-ink:' + p.pal.ctaInk + '">' +
        '<div class="sc-word" aria-hidden="true" data-w="' + esc(p.word) + '"></div>' + p.html + '</article>';
    }).join('') +
      '<div class="sc-dots" role="group" aria-label="מעבר בין הקטגוריות">' + panels.map(function (p, i) {
        return '<button type="button" class="sc-dot" data-sc="' + i + '" aria-label="' + esc(p.label) + '"><span aria-hidden="true">' + esc(p.label) + '</span><i></i></button>';
      }).join('') + '</div>' +
      '<button type="button" class="sc-skip" data-sc-skip>דילוג לקטלוג' + DOWN + '</button></div>';
    nav.parentNode.insertBefore(sec, nav);
    /* בחירת המנות: כל קטגוריה בצבע שלה מהפתיחה (התפריט נבנה מחדש בכל שינוי, לכן צובעים שוב) */
    var colorOf = {}; list.forEach(function (c, i) { colorOf[c.cat.name] = PAL[i % PAL.length]; });
    var extra = 0, rest = {};
    function tint() {
      [].forEach.call(document.querySelectorAll('.msec'), function (m) {
        var h = m.querySelector('.msh h3, .msh h4'); if (!h) return;
        var name = h.textContent.trim(), pal = colorOf[name] || rest[name] || (rest[name] = PAL[(list.length + extra++) % PAL.length]);
        if (m.style.getPropertyValue('--cc') !== pal.bg) { m.style.setProperty('--cc', pal.bg); m.style.setProperty('--cc-ink', pal.ink); }
      });
    }
    tint();
    if (window.MutationObserver) { var tq = 0; new MutationObserver(function () { if (!tq) tq = requestAnimationFrame(function () { tq = 0; tint(); }); }).observe(document.getElementById('main') || wrap, { childList: true, subtree: true }); }
    wrap.classList.add('sc-on'); if (NOIMG) wrap.classList.add('sc-noimg'); if (MENU_TEXT) wrap.classList.add('sc-menutext'); if (!FOOD) wrap.classList.add('sc-goods'); wrap.classList.add('th-' + name); if (T.serif) wrap.classList.add('th-serif');

    var stage = sec.firstChild, els = [].slice.call(sec.querySelectorAll('.sc-p')), dots = [].slice.call(sec.querySelectorAll('.sc-dot'));
    var parts = els.map(function (el) {
      return { el: el, txt: el.querySelector('.sc-txt'), plate: el.querySelector('.sc-plate'), word: el.querySelector('.sc-word'), sats: [].slice.call(el.querySelectorAll('.sc-sat')) };
    });
    sec.addEventListener('click', function (e) {
      var dot = e.target.closest('[data-sc]');
      if (dot) return toChapter(+dot.getAttribute('data-sc'));
      if (e.target.closest('[data-sc-skip]')) { var r = nav.getBoundingClientRect(); window.scrollTo({ top: scrollY + r.top, behavior: reduce() ? 'auto' : 'smooth' }); }
    });

    function reduce() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
    var PER = 78, cur = -1, ticking = false;
    function total() { return sec.offsetHeight - innerHeight; }
    function toChapter(i) {
      var top = scrollY + sec.getBoundingClientRect().top;
      window.scrollTo({ top: top + total() * (i / (n - 1)), behavior: reduce() ? 'auto' : 'smooth' });
    }
    function layout() {
      if (reduce()) { sec.classList.add('static'); sec.style.height = ''; els.forEach(function (el) { el.style.visibility = ''; el.inert = false; el.removeAttribute('aria-hidden'); }); return false; }
      sec.classList.remove('static');
      sec.style.height = (n * PER + 22) * innerHeight / 100 + 'px';
      return true;
    }
    function frame() {
      ticking = false;
      if (sec.classList.contains('static')) return;
      var rc = sec.getBoundingClientRect(), p = clamp(-rc.top / Math.max(1, total()), 0, 1);
      wrap.classList.toggle('sc-in', rc.top < innerHeight * 0.5 && rc.bottom > innerHeight * 0.6);   // פס ההזמנה מוסתר בזמן הפתיחה
      var raw = p * (n - 1), base = Math.floor(raw), f = raw - base;
      var pos = Math.min(n - 1, base + ease(clamp((f - 0.22) / 0.56, 0, 1)));   // עצירה קצרה על כל פרק
      var a = Math.floor(pos), t = pos - a, A = panels[a].pal, B = panels[Math.min(n - 1, a + 1)].pal;
      if (DARK) { var g = mixHex(panels[a].glow, panels[Math.min(n - 1, a + 1)].glow, t); stage.style.background = 'radial-gradient(ellipse 60% 70% at 30% 55%, ' + rgba(g, 0.34) + ', transparent 70%), ' + DARK_BG; }
      else stage.style.background = (T.shape === 'frame' ? 'radial-gradient(ellipse 65% 75% at 32% 50%, rgba(255,255,255,.08), transparent 70%), ' : '') + mix(A.bg, B.bg, t);
      stage.style.color = t < 0.5 ? A.ink : B.ink;
      var on = Math.round(pos);
      parts.forEach(function (q, i) {
        var u = pos - i, d = Math.abs(u), vis = d < 1.15;
        q.el.style.visibility = vis ? 'visible' : 'hidden';
        if (!vis) return;
        q.txt.style.opacity = clamp(1 - d * 2.6, 0, 1);
        q.txt.style.transform = 'translateY(' + (-u * 60) + 'px)';
        q.plate.style.transform = TEXT ? 'translateY(' + (-u * 104) + 'vh) rotate(' + (-u * 8 + (i % 2 ? 1.5 : -1.5)) + 'deg) scale(' + (1 - Math.min(d, 1) * 0.1) + ')' : RECT ? 'translateY(' + (-u * 104) + 'vh)' + (T.shape === 'tilt' ? ' rotate(' + (-u * 10 + (i % 2 ? 2 : -2)) + 'deg)' : '') + ' scale(' + (1 - Math.min(d, 1) * 0.12) + ')' : 'translateY(' + (-u * 78) + 'vh) rotate(' + (-u * 110 + pos * 18) + 'deg) scale(' + (1 - Math.min(d, 1) * 0.22) + ')';
        q.word.style.opacity = clamp(0.08 - d * 0.2, 0, 0.08);
        q.word.style.transform = 'translateY(-50%) translateX(' + (u * 18) + '%)';
        q.sats.forEach(function (s, k) { s.style.transform = 'translateY(' + (-u * (k ? 120 : 100)) + 'vh)' + (RECT ? '' : ' rotate(' + (-u * 60 + pos * (k ? -24 : 30)) + 'deg)'); });
      });
      if (on !== cur) {
        cur = on;
        parts.forEach(function (q, i) { q.el.classList.toggle('on', i === on); q.el.inert = i !== on; q.el.setAttribute('aria-hidden', i === on ? 'false' : 'true'); });
        dots.forEach(function (b, i) { b.classList.toggle('cur', i === on); if (i === on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      }
    }
    function req() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
    if (layout()) frame();
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', function () { layout(); req(); });
    if (window.matchMedia) { var mq = matchMedia('(prefers-reduced-motion: reduce)'); (mq.addEventListener ? mq.addEventListener('change', function () { layout(); cur = -1; req(); }) : 0); }
  }

  function run(d) { if (document.getElementById('sc')) return; try { build(d); } catch (err) { if (window.console) console.warn('showcase', err); } }
  window.BizcatShowcase = run;
  document.addEventListener('bizcat:ready', function (e) { run(e.detail); });
})();
