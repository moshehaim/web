/* קטלוג בשכונה — פתיחת קטלוג עצמית (מזון, קייטרינג, חנות מוצרים, ציוד ואירועים, מתווכים).
 * צריך חשבון מחובר עם טלפון מאומת. העסק לא חייב להיות רשום בשכונה: קטלוג עצמאי שייך לחשבון.
 * מי שיש לו עסק בשכונה יכול לחבר אליו את הקטלוג, ואז הכתובת תופיע גם בכרטיס העסק אחרי האישור.
 * הקטלוג נפתח כטיוטה עם פריטים לדוגמה, ומתפרסם רק אחרי אישור של שכונה (bizcat_request_publish).
 * כל הבדיקות בשרת: bizcat_self_create.
 */
(function () {
  'use strict';
  var A, K, sb, user, bizs = [], mine = [], phone = '', busy = false, booting = false, ad = null;
  var HAR_HOMA = '5e36552b-9fb2-45aa-90aa-03301111b2dd', homeCid = HAR_HOMA;
  var st = { kind: '', biz: '', name: '', wa: '', area: '', shabbat: true, mode: 'pickup', pal: '', add: false, addr: '', pick: null, owner: '', slug: '', slugTouched: false, slugState: null };
  var BTYPE = { greens: 'greengrocer', butcher: 'butcher', fish: 'butcher', catering: 'catering' };   // באפליקציה אין סוג "דגים": חנויות הדגים הקיימות רשומות כקצבייה
  var KINDS = [
    { id: 'greens', name: 'ירקנייה', sub: 'פירות, ירקות, ירקות עלים ומארזים', pal: 'green', emo: '🥬' },
    { id: 'butcher', name: 'קצבייה', sub: 'בקר, עוף, הודו, טחון ועל האש', pal: 'warm', emo: '🥩' },
    { id: 'fish', name: 'חנות דגים', sub: 'דגים טריים, פילה, קפואים ומעושנים', pal: 'teal', emo: '🐟' },
    { id: 'catering', name: 'קייטרינג', sub: 'תפריטים לאירועים ולשבתות, מחיר לסועד', pal: 'gold', emo: '🍽️' },
    { id: 'products', g: 'shop', name: 'חנות מוצרים', sub: 'נפתחת ריקה עם קטגוריות לדוגמה, ואתם מוסיפים מוצרים', pal: 'blue', emo: '🛍️' },
    { id: 'events', g: 'shop', name: 'ציוד ואירועים', sub: 'השכרת ציוד: תאורה, ריהוט, הגברה, אוהלים ועוד', pal: 'gold', emo: '🎪' },
    { id: 'broker', g: 'broker', name: 'מתווך או משרד תיווך', sub: 'הדירות שאתם מפרסמים מוצגות בעמוד שלכם', pal: 'slate', emo: '🏠' }
  ];
  var GROUPS = [['food', 'מזון'], ['shop', 'חנויות'], ['broker', 'תיווך']];
  /* הוספת העסק לשכונה מהעמוד: רק לסוגי המזון, שיש להם סוג עסק ברור באפליקציה */
  function canAddBiz() { return ['greens', 'butcher', 'fish', 'catering'].indexOf(st.kind) >= 0; }
  function isBroker() { return st.kind === 'broker'; }
  var PALS = [
    { id: 'green', name: 'ירוק', s: '#17794F' }, { id: 'warm', name: 'טרקוטה', s: '#B4481C' },
    { id: 'gold', name: 'קרם וזהב', s: '#96620A' }, { id: 'blue', name: 'כחול', s: '#1A56C4' },
    { id: 'teal', name: 'טורקיז', s: '#0B7482' }, { id: 'slate', name: 'אפור פחם', s: '#3F4A5C' },
    { id: 'plum', name: 'סגול', s: '#6B3FA8' }, { id: 'rose', name: 'ורוד עמוק', s: '#B3265A' }
  ];
  var MAIL = '<a href="mailto:info@shchuna.co.il">info@shchuna.co.il</a>';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function gate(html) { $('gate').innerHTML = '<div class="gate join selfnew">' + html + '</div>'; }
  function kindOf(id) { for (var i = 0; i < KINDS.length; i++) if (KINDS[i].id === id) return KINDS[i]; return null; }
  function localPhone(p) { p = String(p || '').replace(/\D/g, ''); if (/^972/.test(p)) p = '0' + p.slice(3); return p; }

  function errText(e) {
    var m = e && e.message || '';
    if (/phone_required/.test(m)) return 'צריך לאמת טלפון בחשבון לפני פתיחת קטלוג.';
    if (/bad_name/.test(m)) return 'שם העסק צריך להיות בין 2 ל־60 תווים.';
    if (/bad_whatsapp/.test(m)) return 'מספר הוואטסאפ צריך להיות נייד ישראלי, למשל 050-1234567.';
    if (/not_owner/.test(m)) return 'העסק שבחרתם לא רשום על החשבון הזה.';
    if (/slug_taken/.test(m)) { st.slugState = null; return 'הכתובת נתפסה הרגע. בחרו כתובת אחרת.'; }
    if (/slug_/.test(m)) { st.slugState = null; return 'הכתובת לא תקינה. רק אותיות באנגלית, ספרות ומקף.'; }
    if (/dup_business/.test(m)) return 'כבר רשום בשכונה עסק עם אותו שם ואותה כתובת. אם הוא שלכם, כתבו לנו ונחבר אותו: info@shchuna.co.il';
    if (/bad_kind/.test(m)) return 'בחרו סוג עסק.';
    if (/login_required/.test(m)) return 'צריך להתחבר מחדש.';
    return 'הפתיחה לא הצליחה. בדקו את החיבור ונסו שוב.';
  }

  function existingView() {
    var c = mine[0];
    gate('<h1>כבר יש לכם קטלוג</h1><p class="lead">הקטלוג ' + esc(c.title) + ' כבר פתוח בחשבון הזה. ממשיכים משם: מעדכנים פריטים, מחירים ותמונות.</p>' +
      '<a class="btn btn-blue" href="/catalog/manage/?c=' + encodeURIComponent(c.slug) + '">לניהול הקטלוג</a>');
  }

  function form(err) {
    var k = kindOf(st.kind), html = '';
    html += '<h1>פותחים קטלוג בשכונה</h1>' +
      '<p class="lead">אתר משלכם בתוך שכונה: קטלוג עם מחירים והזמנה בוואטסאפ, או עמוד נכסים למתווכים. בוחרים סוג, ממלאים כמה פרטים, והאתר מוכן לעריכה. חודש ראשון בחינם, בלי כרטיס אשראי.</p>';
    if (err) html += '<p class="ferr" role="alert">' + esc(err) + '</p>';
    html += '<form id="newForm" novalidate style="display:flex;flex-direction:column;gap:6px">';
    html += '<label id="lKind">איזה עסק? *</label><div class="kinds" role="radiogroup" aria-labelledby="lKind">';
    GROUPS.forEach(function (gr) {
      html += '<span class="kindg">' + gr[1] + '</span>';
      KINDS.filter(function (x) { return (x.g || 'food') === gr[0]; }).forEach(function (x) {
      html += '<button type="button" class="kindc" role="radio" aria-checked="' + (st.kind === x.id) + '" data-kind="' + x.id + '"><span class="ke" aria-hidden="true">' + x.emo + '</span><span><b>' + x.name + '</b><small>' + x.sub + '</small></span></button>';
      });
    });
    html += '</div>';
    if (bizs.length) {
      html += '<label for="nBiz">לחבר לעסק שלכם בשכונה?</label><select id="nBiz"><option value="">לא, קטלוג עצמאי</option>';
      bizs.forEach(function (b) { html += '<option value="' + b.id + '"' + (st.biz === b.id ? ' selected' : '') + '>' + esc(b.name) + '</option>'; });
      html += '</select><span class="hint">עסק מחובר: כתובת הקטלוג תופיע גם בכרטיס העסק באפליקציה.</span>';
    }
    if (!st.biz) {
      html += '<label for="nName">שם העסק *</label><input id="nName" maxlength="60" required value="' + esc(st.name) + '" placeholder="' + (isBroker() ? 'שם המשרד או השם שלכם' : 'למשל: הירקנייה של יוסי') + '">';
      if (K && canAddBiz()) {
        html += '<label class="chk addbiz"><input type="checkbox" id="nAdd"' + (st.add ? ' checked' : '') + '> יש לעסק חנות בירושלים או בגבעת זאב? להוסיף אותו גם לאפליקציית שכונה</label>';
        if (st.add) html += '<div class="addbox">' + K.addrHtml('addr', 'כתובת החנות', 'רחוב ומספר', true) +
          '<label for="nOwner">השם המלא שלכם, בעל העסק *</label><input id="nOwner" maxlength="60" value="' + esc(st.owner) + '" autocomplete="name">' +
          '<span class="hint">העסק יופיע באפליקציה בשכונה שלו, ואחרי אישור הקטלוג גם קישור אליו. מתנת הצטרפות לעסק חדש: 90 יום פרסום מבצעים בחינם.</span></div>';
      }
    }
    if (!st.slugTouched) st.slug = slugify(st.biz ? bizName(st.biz) : st.name);
    if (st.slugState && st.slugState.v !== st.slug) st.slugState = null;
    html += '<label for="nSlug">כתובת האתר *</label><div class="slugbox" dir="ltr"><span>shchuna.co.il/catalog/</span><input id="nSlug" dir="ltr" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url" value="' + esc(st.slug) + '" aria-describedby="slugMsg"></div>' +
      '<span class="hint" id="slugMsg" aria-live="polite">' + slugMsgHtml() + '</span>';
    html += '<label for="nWa">' + (isBroker() ? 'וואטסאפ לפניות *' : 'וואטסאפ להזמנות *') + '</label><input id="nWa" type="tel" dir="ltr" inputmode="tel" maxlength="14" value="' + esc(st.wa) + '" placeholder="050-1234567">' +
      '<span class="hint">' + (isBroker() ? 'פניות על הדירות יגיעו למספר הזה.' : 'ההזמנות מהעמוד יגיעו למספר הזה.') + '</span>';
    html += '<label for="nArea">' + (isBroker() ? 'באילו אזורים אתם פועלים?' : 'איפה אתם נמצאים ולאן אתם מגיעים?') + '</label><input id="nArea" maxlength="120" value="' + esc(st.area) + '" placeholder="' + (isBroker() ? 'למשל: רמות, רמת שלמה וסנהדריה' : 'למשל: גבעת שאול, משלוחים בירושלים') + '">';
    if (isBroker()) html += '<span class="hint">אחרי הפתיחה מפרסמים דירות ממסך הניהול. במשרד, הסוכנים מצטרפים בקישור שתשלחו להם.</span>';
    if (!isBroker()) html += '<label id="lMode">איסוף או משלוח?</label><div class="seg" role="radiogroup" aria-labelledby="lMode">' +
      [['pickup', 'איסוף בלבד'], ['both', 'איסוף ומשלוח'], ['delivery', 'משלוח בלבד']].map(function (o) {
        return '<button type="button" class="segb" role="radio" aria-checked="' + (st.mode === o[0]) + '" data-mode="' + o[0] + '">' + o[1] + '</button>';
      }).join('') + '</div>';
    html += '<label class="chk"><input type="checkbox" id="nShab"' + (st.shabbat ? ' checked' : '') + '> סגור בשבת ובחג</label>';
    if (k) {
      var pal = st.pal || k.pal;
      html += '<label id="lPal">צבע העמוד</label><div class="swatches" role="radiogroup" aria-labelledby="lPal">' +
        PALS.map(function (p) { return '<button type="button" role="radio" aria-checked="' + (pal === p.id) + '" data-pal="' + p.id + '" style="--s:' + p.s + '" aria-label="' + p.name + '" title="' + p.name + '"></button>'; }).join('') +
        '</div><span class="hint">אפשר לשנות אחר כך בהגדרות העמוד.</span>';
    }
    html += '<button type="submit" class="btn btn-blue" style="margin-top:12px">פתיחת הקטלוג</button>' +
      '<span class="hint" style="text-align:center">הקטלוג נפתח כטיוטה. כשתסיימו לסדר אותו, שולחים בקשת פרסום ואנחנו מאשרים.</span></form>';
    gate(html);
    if (st.slug && !st.slugState) checkSlug(true);
    if (st.add && K && !st.biz) {
      ad = K.addrBind({ sb: sb, esc: esc }, $('newForm'), { name: 'addr', cid: homeCid });
      ad.input.value = st.addr; if (st.pick) ad.set(st.pick);
    } else ad = null;
  }

  /* ── כתובת האתר: בעל העסק בוחר (אותיות באנגלית, ספרות ומקף). השרת בודק ושומר (bizcat_slug_check) ── */
  var HEB = { 'א': 'a', 'ב': 'b', 'ג': 'g', 'ד': 'd', 'ה': 'h', 'ו': 'v', 'ז': 'z', 'ח': 'ch', 'ט': 't', 'י': 'y', 'כ': 'k', 'ך': 'k', 'ל': 'l', 'מ': 'm', 'ם': 'm', 'נ': 'n', 'ן': 'n', 'ס': 's', 'ע': 'a', 'פ': 'p', 'ף': 'f', 'צ': 'tz', 'ץ': 'tz', 'ק': 'k', 'ר': 'r', 'ש': 'sh', 'ת': 't' };
  function slugify(t) {
    var o = String(t || '').toLowerCase().split('').map(function (c) { return HEB[c] || (/[a-z0-9]/.test(c) ? c : '-'); }).join('');
    return o.replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '');
  }
  function bizName(id) { for (var i = 0; i < bizs.length; i++) if (bizs[i].id === id) return bizs[i].name; return ''; }
  var SLUG_TXT = { short: 'לפחות 3 תווים.', long: 'עד 40 תווים.', chars: 'רק אותיות באנגלית, ספרות ומקף באמצע.', reserved: 'הכתובת שמורה. בחרו אחרת.', taken: 'הכתובת תפוסה.' };
  function slugMsgHtml() {
    var r = st.slugState;
    if (!st.slug) return 'כך יגיעו לקוחות לאתר. אפשר לשנות כאן, ואחרי הפתיחה רק דרכנו.';
    if (!r) return 'בודקים…';
    if (r.ok) return '<b class="ok">פנוי ✓</b> האתר יהיה בכתובת <bdi dir="ltr">shchuna.co.il/catalog/' + esc(st.slug) + '/</bdi>';
    var h = '<b class="bad">' + (SLUG_TXT[r.reason] || 'הכתובת לא תקינה.') + '</b>';
    if (r.suggestions && r.suggestions.length) h += ' אפשר: ' + r.suggestions.map(function (x) { return '<button type="button" class="slugsug" data-slug="' + esc(x) + '">' + esc(x) + '</button>'; }).join(' ');
    return h;
  }
  var slugTimer = 0, slugSeq = 0;
  function checkSlug(now) {
    clearTimeout(slugTimer); st.slugState = null;
    var m = $('slugMsg'); if (m) m.innerHTML = slugMsgHtml();
    if (!st.slug) return Promise.resolve(null);
    var seq = ++slugSeq, v = st.slug;
    return new Promise(function (res) {
      slugTimer = setTimeout(function () {
        sb.rpc('bizcat_slug_check', { p_slug: v }).then(function (r) {
          if (seq !== slugSeq) return res(null);
          st.slugState = r.error ? { ok: false, reason: 'err' } : r.data; st.slugState.v = v;
          var mm = $('slugMsg'); if (mm) mm.innerHTML = slugMsgHtml();
          res(st.slugState);
        }, function () { res(null); });
      }, now ? 0 : 350);
    });
  }

  function read() {
    var n = $('nName'), w = $('nWa'), a = $('nArea'), s = $('nShab'), b = $('nBiz');
    var o = $('nOwner'), ck = $('nAdd');
    if (ck) st.add = ck.checked; if (o) st.owner = o.value;
    if (ad) { st.addr = ad.input.value; st.pick = ad.pick; }
    var sl = $('nSlug'); if (sl) st.slug = sl.value.trim().toLowerCase();
    if (n) st.name = n.value; if (w) st.wa = w.value; if (a) st.area = a.value; if (s) st.shabbat = s.checked; if (b) st.biz = b.value;
  }

  function submit() {
    if (busy) return; read();
    if (!st.kind) return form('בחרו סוג עסק.');
    if (!st.biz && st.name.trim().length < 2) return form('כתבו את שם העסק.');
    if (!st.slug) return form('בחרו כתובת לאתר.');
    if (!st.slugState) { return checkSlug(true).then(function (r) { if (r && r.ok) submit(); else form('בחרו כתובת אחרת לאתר.'); }); }
    if (!st.slugState.ok) return form('בחרו כתובת אחרת לאתר.');
    var wa = st.wa.replace(/\D/g, '');
    if (!/^05\d{8}$/.test(wa) && !/^9725\d{8}$/.test(wa)) return form('מספר הוואטסאפ צריך להיות נייד ישראלי, למשל 050-1234567.');
    var adding = st.add && !st.biz && K && canAddBiz();
    if (adding && !st.addr.trim()) return form('כתבו את כתובת החנות.');
    if (adding && st.owner.trim().length < 2) return form('כתבו את השם המלא של בעל העסק.');
    var adSnap = ad;
    busy = true;
    gate('<div class="spin" aria-hidden="true"></div><p>' + (adding ? 'מוסיפים את העסק לשכונה ופותחים את הקטלוג…' : 'פותחים את הקטלוג ומעתיקים פריטים לדוגמה…') + '</p>');
    (adding ? addBusiness(adSnap, wa) : Promise.resolve(st.biz || null)).then(function (bizId) {
      return sb.rpc('bizcat_self_create', {
      p_business_id: bizId, p_name: bizId ? null : st.name.trim(), p_kind: st.kind, p_whatsapp: wa,
      p_area: st.area.trim(), p_shabbat: st.shabbat, p_delivery_mode: st.mode, p_palette: st.pal || kindOf(st.kind).pal, p_slug: st.slug
    }); }).then(function (r) {
      busy = false; if (r.error) throw r.error;
      var d = r.data || {};
      location.href = '/catalog/manage/?c=' + encodeURIComponent(d.slug) + (d.existing ? '' : '&new=1');
    }).catch(function (e) { busy = false; form(errText(e)); });
  }

  /* הוספת העסק לשכונה, לפי כללי האפליקציה לבעל עסק (BusinessAddScreen): כפילות לפי שם + כתובת,
   * pricing_plan לפי גודל השכונה (standard), is_locked, owner_name, ומתנת ההצטרפות (create-trial). */
  function addBusiness(adSnap, wa) {
    var name = st.name.trim(), L, id;
    /* adSnap: מצב בורר הכתובת מהטופס (הטקסט והרחוב שנבחר), גם אחרי שהטופס הוחלף בהודעת ההמתנה */
    return K.addrResolve({ sb: sb, esc: esc }, adSnap, { cid: homeCid }).then(function (x) {
      L = x;
      return sb.from('businesses').select('id,user_id').eq('name', name).eq('address', L.address).limit(1);
    }).then(function (r) {
      var d = (r.data || [])[0];
      if (d && d.user_id === user.id) return d.id;   // נוסף בניסיון קודם שנקטע
      if (d) { var e = new Error('dup_business'); throw e; }
      return sb.from('community').select('size').eq('id', L.cid).maybeSingle().then(function (c) {
        return sb.from('pricing_plans').select('id').eq('size', (c.data && c.data.size) || 'small').eq('tier', 'standard').maybeSingle();
      }).then(function (p) {
        id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (ch) { var v = Math.random() * 16 | 0; return (ch === 'x' ? v : (v & 3 | 8)).toString(16); });
        return sb.from('businesses').insert({
          id: id, name: name, address: L.address, phone: localPhone(wa), latitude: L.lat, longitude: L.lng,
          community_id: L.cid, business_email: user.email || '', user_id: user.id,
          business_category: 'food_and_restaurants', business_type: BTYPE[st.kind],
          is_locked: true, appointment_system_status: 0, pricing_plan_id: (p.data && p.data.id) || null
        });
      }).then(function (ins) {
        if (ins.error) throw ins.error;
        return sb.from('userdata').update({ owner_name: st.owner.trim() }).eq('user_id', user.id);
      }).then(function () {
        return sb.functions.invoke('create-trial', { body: { entity_id: id, entity_type: 'business', business_type: BTYPE[st.kind], business_category: 'food_and_restaurants', community_id: L.cid } })
          .then(function () {}, function () {});   // המתנה לא חוסמת את פתיחת הקטלוג
      }).then(function () { return id; });
    });
  }

  function boot() {
    A = window.ShchunaAuth;
    if (!A) return gate('<h1>לא הצלחנו לטעון את העמוד</h1><p class="lead">נסו לרענן.</p>');
    if (booting) return; booting = true;
    A.getUser().then(function (r) {
      sb = r.sb; user = r.user;
      if (!user) {
        booting = false;
        gate('<h1>פותחים קטלוג בשכונה</h1><p class="lead">אתר משלכם בתוך שכונה: לחנויות, לעסקי מזון, לקייטרינג, לציוד אירועים ולמתווכים. מתחברים או נרשמים לשכונה, ותוך כמה דקות האתר מוכן לעריכה.</p>' +
          '<button type="button" class="btn btn-blue" id="doLogin">התחברות או הרשמה</button>');
        return;
      }
      return Promise.all([
        sb.from('userdata').select('is_verified,owner_phone,owner_name,primary_community_id').eq('user_id', user.id).maybeSingle(),
        sb.from('businesses').select('id,name').eq('user_id', user.id).eq('is_locked', true).eq('is_active', true)
      ]).then(function (rs) {
        var u = rs[0].data || {};
        phone = localPhone(u.owner_phone); if (!st.wa) st.wa = phone;
        if (!st.owner) st.owner = u.owner_name || ''; if (u.primary_community_id) homeCid = u.primary_community_id;
        K = window.ShchunaKit || null; if (K) K.css();
        bizs = rs[1].data || [];
        if (!u.is_verified) {
          booting = false;
          gate('<h1>אימות טלפון</h1><p class="lead">לפני פתיחת קטלוג מאמתים את מספר הטלפון פעם אחת, בקוד שנשלח ב־SMS.</p><button type="button" class="btn btn-blue" id="doVerify">אימות טלפון</button>');
          return;
        }
        var ids = [user.id].concat(bizs.map(function (b) { return b.id; }));
        return sb.from('bizcat_catalogs').select('id,slug,title,is_demo').in('entity_id', ids).then(function (c) {
          booting = false;
          mine = (c.data || []).filter(function (x) { return !x.is_demo; });
          if (mine.length) return existingView();
          form();
        });
      });
    }).catch(function () { booting = false; gate('<h1>לא הצלחנו לטעון</h1><p class="lead">בדקו את החיבור לאינטרנט ונסו לרענן את העמוד. אם זה חוזר, כתבו לנו: ' + MAIL + '</p>'); });
  }

  document.addEventListener('submit', function (e) { if (e.target.id === 'newForm') { e.preventDefault(); submit(); } });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'nSlug') {
      var v = t.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
      if (v !== t.value) t.value = v;
      st.slug = v; st.slugTouched = true; checkSlug();
    } else if (t.id === 'nName' && !st.slugTouched) {
      st.name = t.value; st.slug = slugify(t.value);
      var si = $('nSlug'); if (si) si.value = st.slug; checkSlug();
    }
  });
  document.addEventListener('change', function (e) { if (e.target.id === 'nBiz' || e.target.id === 'nAdd') { read(); form(); } });
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('button') : null; if (!t) return;
    if (t.id === 'doLogin') return A.login('כדי לפתוח קטלוג');
    if (t.id === 'doVerify') return A.verifyPhone('כדי לפתוח קטלוג מאמתים טלפון פעם אחת.').then(function (ok) { if (ok) boot(); });
    if (t.dataset.slug && t.classList.contains('slugsug')) { st.slug = t.dataset.slug; st.slugTouched = true; var si = $('nSlug'); if (si) si.value = st.slug; return checkSlug(true); }
    if (t.dataset.kind) { read(); st.kind = t.dataset.kind; st.pal = ''; return form(); }
    if (t.dataset.mode) { read(); st.mode = t.dataset.mode; return form(); }
    if (t.dataset.pal && t.closest('.swatches')) { read(); st.pal = t.dataset.pal; return form(); }
  });
  document.addEventListener('shchuna:auth', function (e) {
    var u = e.detail && e.detail.user;
    if (u && !user) boot(); else if (!u && user) { user = null; boot(); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
