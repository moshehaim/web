/* מסך ניהול להדגמה: /catalog/manage/?demo=<slug>
 * בלי התחברות. נתוני קטלוג ההדגמה נטענים מהעמוד הציבורי, וכל עריכה נשארת בדפדפן בלבד —
 * שום דבר לא נכתב למסד ושום קובץ לא עולה לשרת. עובד רק על קטלוג שמסומן כהדגמה.
 * הקובץ נטען אחרי auth.js ולפני manage.js, ומחליף את ShchunaAuth רק כשיש ?demo בכתובת. */
(function () {
  var slug = (new URLSearchParams(location.search).get('demo') || '').toLowerCase();
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) return;

  var SB_URL = 'https://mebomrqnfnbqijiuawdh.supabase.co';
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1lYm9tcnFuZm5icWlqaXVhd2RoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzkxOTc3MDEsImV4cCI6MjA1NDc3MzcwMX0.OSpzG4pnsgIiOEefWK0Z29ZHOo12bIhp0QXTdk2Hsg4';
  var T = null, seq = 0, blobs = {};
  function uid() { return 'demo-' + (++seq) + '-' + Math.random().toString(36).slice(2, 8); }
  function copy(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }

  function load() {
    var sel = '*,bizcat_categories(*),bizcat_items(*,bizcat_images(*))';
    return fetch(SB_URL + '/rest/v1/bizcat_catalogs?slug=eq.' + encodeURIComponent(slug) + '&select=' + encodeURIComponent(sel), { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY } })
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
      .then(function (rows) {
        var c = rows && rows[0];
        T = { bizcat_catalogs: [], bizcat_categories: [], bizcat_items: [], bizcat_images: [], bizcat_orders: [], bizcat_members: [], businesses: [], professionals: [] };
        if (!c || !(c.is_demo || c.slug === 'demo')) return;   // רק קטלוג הדגמה
        (c.bizcat_categories || []).forEach(function (x) { T.bizcat_categories.push(Object.assign({ catalog_id: c.id }, x)); });
        (c.bizcat_items || []).forEach(function (it) {
          (it.bizcat_images || []).forEach(function (m) { T.bizcat_images.push(Object.assign({ id: uid(), catalog_id: c.id, item_id: it.id }, m)); });
          var o = Object.assign({ catalog_id: c.id }, it); delete o.bizcat_images; T.bizcat_items.push(o);
        });
        delete c.bizcat_categories; delete c.bizcat_items;
        T.bizcat_catalogs.push(c);
        if (c.kind === 'weight') { c.orders_managed = true; demoCartOrders(c); return; }   // הדגמה: ניהול הזמנות לירקן ולקצב
        if (!c.event_form) return;
        // תפריטים (קייטרינג). לפני שהטבלאות קיימות במסד — הלשונית פשוט לא מופיעה
        var ms = '*,bizcat_menu_sections(*),bizcat_menu_extras(*)';
        return fetch(SB_URL + '/rest/v1/bizcat_menus?catalog_id=eq.' + c.id + '&select=' + encodeURIComponent(ms), { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY } })
          .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
          .then(function (menus) {
            T.bizcat_menus = []; T.bizcat_menu_sections = []; T.bizcat_menu_extras = [];
            menus.forEach(function (m) {
              (m.bizcat_menu_sections || []).forEach(function (x) { T.bizcat_menu_sections.push(x); });
              (m.bizcat_menu_extras || []).forEach(function (x) { T.bizcat_menu_extras.push(x); });
              delete m.bizcat_menu_sections; delete m.bizcat_menu_extras; T.bizcat_menus.push(m);
            });
          }, function () {})
          .then(function () { if (c.orders_managed) demoOrders(c); });
      });
  }

  /* תמונת מצב של הזמנה לפי תפריט — אותו מבנה שהשרת שומר (bizcat_place_order) */
  function menuSnap(menuName, guests, extra) {
    var m = (T.bizcat_menus || []).filter(function (x) { return x.name === menuName; })[0]; if (!m) return null;
    var names = Array.isArray(m.meal_names) ? m.meal_names : ['ליל שבת', 'סעודה שנייה', 'סעודה שלישית'];
    var secs = T.bizcat_menu_sections.filter(function (x) { return x.menu_id === m.id; }).sort(function (a, b) { return a.meal - b.meal || a.sort_order - b.sort_order; });
    var exs = T.bizcat_menu_extras.filter(function (x) { return x.menu_id === m.id; });
    var chosenIds = [], upgrades = [], sections = secs.map(function (s, k) {
      var cat = T.bizcat_categories.filter(function (c) { return c.id === s.category_id; })[0];
      var its = T.bizcat_items.filter(function (i) { return i.category_id === s.category_id && !i.is_hidden; });
      var n = Math.min(its.length, s.included + (k === 0 ? extra : 0));   // בקטגוריה הראשונה הלקוח בחר יותר מהמכסה
      var chosen = its.slice(0, n).map(function (i, j) {
        var portions = s.split ? (j === n - 1 ? guests - Math.floor(guests / n) * (n - 1) : Math.floor(guests / n)) : null;
        chosenIds.push({ id: i.id, qty: s.split ? portions : guests });
        return { id: i.id, name: i.name, portions: portions };
      });
      return { meal: s.meal, meal_name: s.meal ? names[s.meal - 1] : null, category: cat ? cat.name : '', included: s.included, split: s.split, chosen: chosen,
        over: Math.max(0, chosen.length - s.included), split_total: s.split ? chosen.reduce(function (a, i) { return a + i.portions; }, 0) : null };
    });
    var gen = exs.filter(function (x) { return !x.item_id; }).slice(0, 1);
    exs.filter(function (x) { return x.item_id; }).forEach(function (x) {
      var hit = chosenIds.filter(function (c) { return c.id === x.item_id; })[0];
      if (hit) upgrades.push({ name: x.name, item: x.item_id, price: x.price_per_guest, qty: hit.qty, amount: x.price_per_guest * hit.qty });
    });
    var per = (m.price_per_guest || 0) + gen.reduce(function (a, x) { return a + x.price_per_guest; }, 0);
    var est = per * guests + upgrades.reduce(function (a, u) { return a + u.amount; }, 0);
    return { menu: { id: m.id, name: m.name, kind: m.kind, price_per_guest: m.price_per_guest, min_guests: m.min_guests, sections: sections,
      extras: gen.map(function (x) { return { id: x.id, name: x.name, price: x.price_per_guest }; }), upgrades: upgrades, estimate: est },
      ppp: per, extras: upgrades.map(function (u) { return { label: u.name + ' (' + u.qty + ' מנות)', amount: u.amount }; }) };
  }

  /* מסלול ניהול הזמנות: שתי הזמנות לדוגמה, כדי שאפשר יהיה לראות את לשונית ההזמנות */
  function demoOrders(c) {
    function day(n) { var d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function pick(names) { return names.map(function (n) { var i = T.bizcat_items.filter(function (x) { return x.name === n; })[0]; return i && { id: i.id, name: i.name, price: i.price }; }).filter(Boolean); }
    var fri = new Date(); fri.setDate(fri.getDate() + ((5 - fri.getDay() + 7) % 7 || 7));
    var friY = fri.getFullYear() + '-' + ('0' + (fri.getMonth() + 1)).slice(-2) + '-' + ('0' + fri.getDate()).slice(-2), now = new Date().toISOString();
    var a = menuSnap('מנה עיקרית', 60, 1), b = menuSnap('תפריט שבת', 12, 0);
    if (a && b) {
      T.bizcat_orders.push(
        { id: uid(), order_no: 12, catalog_id: c.id, user_id: 'demo-a', customer_name: 'משפחת לוי', customer_phone: '050-0000000', event_type: 'ברית', event_date: day(12), event_time: '11:30',
          guests: 60, delivery: 'משלוח', address: 'אולם לדוגמה, ירושלים', customer_notes: '10 מנות צמחוניות.', items: [], menu: a.menu,
          status: 'new', owner_notes: null, price_per_portion: a.ppp, portions: 60, extras: a.extras, paid: null, created_at: now, updated_at: now },
        { id: uid(), order_no: 11, catalog_id: c.id, user_id: 'demo-b', customer_name: 'רחל כהן', customer_phone: '052-0000000', event_type: 'אוכל לשבת', event_date: friY, event_time: '12:00',
          guests: 12, delivery: 'איסוף עצמי', address: null, customer_notes: null, items: [], menu: b.menu,
          status: 'new', owner_notes: 'מקדמה התקבלה בטלפון.', price_per_portion: b.ppp, portions: 12, extras: b.extras, paid: 1000, created_at: now, updated_at: now });
      return;
    }
    T.bizcat_orders.push(
      { id: uid(), order_no: 12, catalog_id: c.id, user_id: 'demo-a', customer_name: 'משפחת לוי', customer_phone: '050-0000000', event_type: 'ברית', event_date: day(12), event_time: '11:30',
        guests: 60, delivery: 'משלוח', address: 'אולם לדוגמה, ירושלים', customer_notes: '10 מנות צמחוניות.', items: pick(['סלט ירקות עשיר', 'חומוס ביתי', 'עוף שלם בתנור', 'אורז לבן', 'מגש קינוחים אישיים']),
        status: 'new', owner_notes: null, price_per_portion: null, portions: 60, extras: [], paid: null, created_at: now, updated_at: now },
      { id: uid(), order_no: 11, catalog_id: c.id, user_id: 'demo-b', customer_name: 'רחל כהן', customer_phone: '052-0000000', event_type: 'אוכל לשבת', event_date: friY, event_time: '12:00',
        guests: 8, delivery: 'איסוף עצמי', address: null, customer_notes: null, items: pick(['חלה מתוקה גדולה', 'חריימה', 'חמין', 'סלט ביצים']),
        status: 'new', owner_notes: 'מקדמה התקבלה בטלפון.', price_per_portion: 95, portions: 8, extras: [{ label: 'משלוח', amount: 0 }], paid: 300, created_at: now, updated_at: now });
  }
  /* ירקן / קצב: שלוש הזמנות לדוגמה, באותו מבנה שהשרת שומר (bizcat_place_cart_order) */
  function demoCartOrders(c) {
    var D = c.delivery || {}, fee = Number(D.fee) || 0, free = Number(D.free_from) || 0;
    function lines(picks) {
      return picks.map(function (p) {
        var i = T.bizcat_items.filter(function (x) { return x.price != null && !x.is_hidden; })[p[0]]; if (!i) return null;
        return { id: i.id, name: i.name, unit: i.unit || 'unit', qty: p[1], price: i.price, total: Math.round(i.price * p[1] * 100) / 100, note: p[2] || null };
      }).filter(Boolean);
    }
    function order(no, name, phone, how, addr, whenTxt, picks, status, extra, minsAgo) {
      var ls = lines(picks), sub = Math.round(ls.reduce(function (a, l) { return a + l.total; }, 0) * 100) / 100;
      var f = how === 'delivery' ? (free && sub >= free ? 0 : fee) : 0, t = new Date(Date.now() - minsAgo * 6e4).toISOString();
      return Object.assign({ id: uid(), order_no: no, catalog_id: c.id, user_id: 'demo-' + no, customer_name: name, customer_phone: phone, how: how, address: addr, when_text: whenTxt,
        customer_notes: null, lines: ls, subtotal: sub, delivery_fee: f, est_total: Math.round((sub + f) * 100) / 100, final_price: null, paid: null, status: status, owner_notes: null, created_at: t, updated_at: t }, extra || {});
    }
    T.bizcat_cart_orders = [
      order(2003, 'משפחת לוי', '050-0000000', 'delivery', 'רחוב לדוגמה 12, הר חומה', 'היום אחרי 17:00', [[0, 2], [1, 1.5], [3, 3], [5, 1]], 'new', { customer_notes: 'בבקשה עגבניות לא רכות מדי.' }, 25),
      order(2002, 'דוד כהן', '052-0000000', 'pickup', null, 'מחר בבוקר', [[2, 1], [4, 2], [6, 1]], 'ready', { final_price: 41.3 }, 180),
      order(2001, 'רחל אברהם', '054-0000000', 'delivery', 'שדרות לדוגמה 5, גילה', null, [[0, 3], [7, 2], [8, 1], [9, 2]], 'done', { final_price: 98.6, paid: 98.6 }, 1500)
    ];
  }
  function from(t) {
    var q = { f: [], op: 'select', p: null, one: false, ord: null };
    var api = {
      select: function () { return api; },
      order: function (k, o) { q.ord = { k: k, asc: !o || o.ascending !== false }; return api; },
      eq: function (k, v) { q.f.push(function (r) { return r[k] === v; }); return api; },
      in: function (k, vs) { q.f.push(function (r) { return vs.indexOf(r[k]) >= 0; }); return api; },
      insert: function (o) { q.op = 'insert'; q.p = o; return api; },
      update: function (o) { q.op = 'update'; q.p = o; return api; },
      delete: function () { q.op = 'delete'; return api; },
      limit: function () { return api; },
      single: function () { q.one = true; return api; }, maybeSingle: function () { q.one = true; return api; },
      then: function (res, rej) { return Promise.resolve().then(run).then(res, rej); }
    };
    function run() {
      if (/^bizcat_menu/.test(t) && !T[t]) return { data: null, error: { message: 'relation does not exist' } };
      var rows = T[t] || (T[t] = []), hit = function (r) { return q.f.every(function (f) { return f(r); }); }, out, now = new Date().toISOString();
      if (q.op === 'insert') { var row = Object.assign({ id: uid(), created_at: now, updated_at: now, sort_order: 0, is_hidden: false }, copy(q.p)); rows.push(row); out = [row]; }
      else if (q.op === 'update') { out = rows.filter(hit); out.forEach(function (r) { Object.assign(r, copy(q.p)); }); }
      else if (q.op === 'delete') {
        out = rows.filter(hit); T[t] = rows.filter(function (r) { return !hit(r); });
        if (t === 'bizcat_items') out.forEach(function (i) { T.bizcat_images = T.bizcat_images.filter(function (m) { return m.item_id !== i.id; }); });
        if (t === 'bizcat_categories') out.forEach(function (c) { T.bizcat_items.forEach(function (i) { if (i.category_id === c.id) i.category_id = null; }); });
      }
      else out = rows.filter(hit);
      if (q.ord) { var k = q.ord.k, s = q.ord.asc ? 1 : -1; out = out.slice().sort(function (a, b) { return (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * s; }); }
      out = copy(out);
      return { data: q.one ? (out[0] || null) : out, error: null };
    }
    return api;
  }
  var sb = {
    from: from,
    rpc: function (name) {
      var data = name === 'bizcat_can_edit' ? true : name === 'bizcat_properties' ? { sale: [], rent: [], team: [] } : null;
      return Promise.resolve({ data: data, error: null });
    },
    storage: { from: function () {
      return {
        upload: function (path, blob) { blobs[path] = URL.createObjectURL(blob); return Promise.resolve({ data: { path: path }, error: null }); },
        getPublicUrl: function (path) { return { data: { publicUrl: blobs[path] || '' } }; },
        remove: function () { return Promise.resolve({ data: [], error: null }); }
      };
    } }
  };
  var user = { id: 'demo-user', user_metadata: { full_name: 'הדגמה' } };
  window.ShchunaAuth = {
    getUser: function () { return (T ? Promise.resolve() : load()).then(function () { return { sb: sb, user: user }; }); },
    login: function () {}, client: function () { return Promise.resolve(sb); }, session: function () { return null; },
    toast: function () {}, notice: function () {}, open: function () {}, close: function () {}
  };
  // manage.js מחפש את הקטלוג לפי ?c=
  try { var u = new URL(location.href); if (u.searchParams.get('c') !== slug) { u.searchParams.set('c', slug); history.replaceState(null, '', u.pathname + u.search + u.hash); } } catch (e) {}

  /* פס קבוע: זו הדגמה, שינויים לא נשמרים */
  function bar() {
    var css = document.createElement('style');
    css.textContent = '.dmbar{position:sticky;top:0;z-index:40;background:#FFF4D6;color:#5B4300;border-bottom:1px solid #EBD38A;font-size:14px;line-height:1.45}' +
      '.dmbar .inner{display:flex;align-items:center;justify-content:space-between;gap:8px 14px;flex-wrap:wrap;padding-block:8px}' +
      '.dmbar a{color:#12305E;font-weight:800;white-space:nowrap}';
    document.head.appendChild(css);
    var d = document.createElement('div'); d.className = 'dmbar gutter'; d.setAttribute('role', 'note');
    d.innerHTML = '<div class="inner"><span>זו <b>הדגמה</b> של מסך הניהול — אפשר לערוך, להוסיף ולמחוק בחופשיות. שום דבר לא נשמר, ובריענון חוזרים להתחלה.</span>' +
      '<a href="/catalog/' + slug + '/" target="_blank" rel="noopener">לעמוד הקטלוג של ההדגמה</a></div>';
    var w = document.querySelector('.wrap'); if (w) w.insertBefore(d, w.firstChild); else document.body.insertBefore(d, document.body.firstChild);
    var t = document.querySelector('.topr span'); if (t) t.textContent = 'ניהול קטלוג · הדגמה';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bar); else bar();
})();
