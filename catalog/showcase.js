/* פתיחה מורחבת לקטלוג: מנה גדולה בצלחת על רקע צבעוני, ובגלילה מתחלפת לקטגוריה הבאה (צבע, מנה, כותרת).
 * נטען רק בעמודים שמבקשים אותו (<script src="/catalog/showcase.js">), ומקבל את הנתונים מ-catalog.js באירוע bizcat:ready.
 * בלי תנועה (prefers-reduced-motion) מוצגים פאנלים רגילים זה מתחת לזה. */
(function () {
  'use strict';
  var PAL = [
    { bg: '#C7361B', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#8A2410' },
    { bg: '#F2B705', ink: '#2B1A12', cta: '#2B1A12', ctaInk: '#FFE7A3' },
    { bg: '#2F6B3A', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#1F4A27' },
    { bg: '#7A2E5A', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#5A1F42' },
    { bg: '#0E6467', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#0A4446' },
    { bg: '#A8481B', ink: '#FFFFFF', cta: '#FFFFFF', ctaInk: '#6E2E10' }
  ];
  var INTRO = { bg: '#2B1A12', ink: '#FFF3E6', cta: '#F2B705', ctaInk: '#2B1A12' };
  var MAX = 4;
  /* סגנון כהה: רקע כהה קבוע עם הילה בצבע הקטגוריה, תמונה מלבנית במקום צלחת, בלי סיבוב. בינתיים בכתובת ?sc=dark */
  var DARK = /(^|[?&])sc=dark(&|$)/.test(location.search);
  var DARK_BG = '#15100C', DARK_INK = '#F6EBDD';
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
    var C = d.C, ch = chapters(d.cats, d.items), list = ch.list;
    if (list.length < 2) return;
    var nav = document.querySelector('.nav'), wrap = document.getElementById('wrap');
    if (!nav || !wrap) return;
    var mainBtn = document.querySelector('.banner .acts [data-go]');
    var go = mainBtn ? mainBtn.getAttribute('data-go') : 'all', goTxt = mainBtn ? mainBtn.textContent.trim() : 'לקטלוג';
    var introImg = ch.spare[0] || C.hero_image_url || list[0].img;
    var panels = [], n = list.length + 1;

    panels.push({ pal: INTRO, word: C.title || '', html:
      '<div class="sc-txt"><span class="sc-kick">' + esc(C.service_area || C.title || '') + '</span>' +
      '<h2>' + esc(C.headline || C.title || '') + '</h2>' +
      (C.description ? '<p class="sc-desc">' + esc(C.description) + '</p>' : '') +
      '<button type="button" class="sc-cta" data-go="' + esc(go) + '">' + esc(goTxt) + ARROW + '</button></div>' +
      '<div class="sc-art">' + plate(introImg, '') + sat(ch.spare[1] || list[1].img, 's1') + sat(ch.spare[2] || (list[2] && list[2].img), 's2') + '</div>', cls: 'sc-intro', label: 'פתיחה' });

    list.forEach(function (c, i) {
      var btn = d.menu
        ? '<button type="button" class="sc-cta" data-go="' + esc(go) + '">' + esc(goTxt) + ARROW + '</button>'
        : '<button type="button" class="sc-cta" data-cat="' + esc(c.cat.id) + '">לראות ' + esc(c.cat.name) + ARROW + '</button>';
      panels.push({ pal: PAL[i % PAL.length], word: c.cat.name, label: c.cat.name, html:
        '<div class="sc-txt"><span class="sc-kick">' + ('0' + (i + 1)).slice(-2) + ' / ' + ('0' + list.length).slice(-2) + '</span>' +
        '<h2>' + esc(c.cat.name) + '</h2><p class="sc-dish">' + esc(c.item.name) + '</p>' +
        (c.item.desc ? '<p class="sc-desc">' + esc(c.item.desc) + '</p>' : '') + btn + '</div>' +
        '<div class="sc-art">' + plate(c.img, c.item.name) + sat(c.sats[0], 's1') + sat(c.sats[1], 's2') + '</div>' });
    });

    if (DARK) panels.forEach(function (p, i) { p.glow = i ? p.pal.bg : '#A8481B'; p.pal = { bg: DARK_BG, ink: DARK_INK, cta: '#D9A441', ctaInk: '#1A120C' }; });
    var sec = document.createElement('section');
    sec.className = 'sc' + (DARK ? ' sc-dark' : ''); sec.id = 'sc'; sec.setAttribute('aria-label', 'הצצה לתפריט');
    sec.innerHTML = '<div class="sc-stage">' + panels.map(function (p, i) {
      return '<article class="sc-p ' + (p.cls || '') + '" data-i="' + i + '" style="--pin:' + p.pal.ink + ';--pbg:' + p.pal.bg + ';--cta-bg:' + p.pal.cta + ';--cta-ink:' + p.pal.ctaInk + '">' +
        '<div class="sc-word" aria-hidden="true">' + esc(p.word) + '</div>' + p.html + '</article>';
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
    wrap.classList.add('sc-on');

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
      else stage.style.background = mix(A.bg, B.bg, t);
      stage.style.color = t < 0.5 ? A.ink : B.ink;
      var on = Math.round(pos);
      parts.forEach(function (q, i) {
        var u = pos - i, d = Math.abs(u), vis = d < 1.15;
        q.el.style.visibility = vis ? 'visible' : 'hidden';
        if (!vis) return;
        q.txt.style.opacity = clamp(1 - d * 2.6, 0, 1);
        q.txt.style.transform = 'translateY(' + (-u * 60) + 'px)';
        q.plate.style.transform = DARK ? 'translateY(' + (-u * 104) + 'vh) scale(' + (1 - Math.min(d, 1) * 0.12) + ')' : 'translateY(' + (-u * 78) + 'vh) rotate(' + (-u * 110 + pos * 18) + 'deg) scale(' + (1 - Math.min(d, 1) * 0.22) + ')';
        q.word.style.opacity = clamp(0.08 - d * 0.2, 0, 0.08);
        q.word.style.transform = 'translateY(-50%) translateX(' + (u * 18) + '%)';
        q.sats.forEach(function (s, k) { s.style.transform = 'translateY(' + (-u * (k ? 120 : 100)) + 'vh)' + (DARK ? '' : ' rotate(' + (-u * 60 + pos * (k ? -24 : 30)) + 'deg)'); });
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

  document.addEventListener('bizcat:ready', function (e) { try { build(e.detail); } catch (err) { if (window.console) console.warn('showcase', err); } });
})();
