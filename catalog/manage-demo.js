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
        if (c.event_form && c.orders_managed) demoOrders(c);
      });
  }

  /* מסלול ניהול הזמנות: שתי הזמנות לדוגמה, כדי שאפשר יהיה לראות את לשונית ההזמנות */
  function demoOrders(c) {
    function day(n) { var d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function pick(names) { return names.map(function (n) { var i = T.bizcat_items.filter(function (x) { return x.name === n; })[0]; return i && { id: i.id, name: i.name, price: i.price }; }).filter(Boolean); }
    var fri = new Date(); fri.setDate(fri.getDate() + ((5 - fri.getDay() + 7) % 7 || 7));
    var friY = fri.getFullYear() + '-' + ('0' + (fri.getMonth() + 1)).slice(-2) + '-' + ('0' + fri.getDate()).slice(-2), now = new Date().toISOString();
    T.bizcat_orders.push(
      { id: uid(), order_no: 12, catalog_id: c.id, user_id: 'demo-a', customer_name: 'משפחת לוי', customer_phone: '050-0000000', event_type: 'ברית', event_date: day(12), event_time: '11:30',
        guests: 60, delivery: 'משלוח', address: 'אולם לדוגמה, ירושלים', customer_notes: '10 מנות צמחוניות.', items: pick(['סלט ירקות עשיר', 'חומוס ביתי', 'עוף שלם בתנור', 'אורז לבן', 'מגש קינוחים אישיים']),
        status: 'new', owner_notes: null, price_per_portion: null, portions: 60, extras: [], paid: null, created_at: now, updated_at: now },
      { id: uid(), order_no: 11, catalog_id: c.id, user_id: 'demo-b', customer_name: 'רחל כהן', customer_phone: '052-0000000', event_type: 'אוכל לשבת', event_date: friY, event_time: '12:00',
        guests: 8, delivery: 'איסוף עצמי', address: null, customer_notes: null, items: pick(['חלה מתוקה גדולה', 'חריימה', 'חמין', 'סלט ביצים']),
        status: 'new', owner_notes: 'מקדמה התקבלה בטלפון.', price_per_portion: 95, portions: 8, extras: [{ label: 'משלוח', amount: 0 }], paid: 300, created_at: now, updated_at: now });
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
      single: function () { q.one = true; return api; }, maybeSingle: function () { q.one = true; return api; },
      then: function (res, rej) { return Promise.resolve().then(run).then(res, rej); }
    };
    function run() {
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
