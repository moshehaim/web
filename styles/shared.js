/* משותף לחמשת הסגנונות (בבדיקה): טוען את הנתונים החיים מעמוד השכונה ומספק עזרים */
(function () {
  document.head.insertAdjacentHTML('beforeend', '<style>[hidden]{display:none!important}</style>');
  const hood = (new URLSearchParams(location.search).get('hood') || 'har-homa').replace(/[^a-z0-9-]/g, '');
  const loadScript = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });

  window.boot = async function (render) {
    try {
      const html = await (await fetch(`/${hood}/new/`, { cache: 'no-cache' })).text();
      const m = html.match(/window\.D=(\{[\s\S]*?\});<\/script>/);
      window.D = JSON.parse(m[1]);
      await loadScript('/styles/common.js');
    } catch (e) {
      document.body.insertAdjacentHTML('afterbegin', '<p style="padding:20px">לא הצלחנו לטעון את הנתונים. נסו לרענן.</p>');
      return;
    }
    const D = window.D, S = window.S;
    const ICON = { promos: 'tag', pros: 'wrench', biz: 'store', re: 'key', board: 'brief', gmach: 'heart', pray: 'clock', edu: 'school', health: 'health', services: 'civic', parks: 'tree', halls: 'hall' };
    const KK = { 'מבצע': 'promos', 'עסק': 'biz', 'בעל מקצוע': 'pros', 'נדל״ן': 're', 'גמ״ח': 'gmach' };
    const CATS = [['promos', 'מבצעים'], ['pros', 'בעלי מקצוע'], ['biz', 'עסקים'], ['re', 'דירות'], ['board', 'לוח השכונה'], ['gmach', 'גמ״חים'], ['pray', 'בתי כנסת ושיעורים'], ['edu', 'גנים ובתי ספר'], ['health', 'בריאות'], ['services', 'שירותי קהילה'], ['parks', 'גני משחקים'], ['halls', 'אולמות ואירוח']]
      .filter(([k]) => ['pros', 'biz', 'board', 'gmach', 'pray'].includes(k) || (D[k === 'pray' ? 'syn' : k] || []).length);
    const G = (n) => { const o = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'], t = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'], h = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];
      let s = h[Math.floor(n / 100)] + (n % 100 === 15 ? 'טו' : n % 100 === 16 ? 'טז' : t[Math.floor(n % 100 / 10)] + o[n % 10]); return s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳'; };
    let heb = S.weekday();
    try { const p = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jerusalem' }).formatToParts(new Date());
      const HM = { Tishri: 'תשרי', Heshvan: 'חשוון', Kislev: 'כסלו', Tevet: 'טבת', Shevat: 'שבט', Adar: 'אדר', 'Adar I': 'אדר א׳', 'Adar II': 'אדר ב׳', Nisan: 'ניסן', Iyar: 'אייר', Sivan: 'סיוון', Tamuz: 'תמוז', Av: 'אב', Elul: 'אלול' };
      const mon = p.find((x) => x.type === 'month').value;
      heb = `${S.weekday()}, ${G(+p.find((x) => x.type === 'day').value)} ב${HM[mon] || mon} ${G(+p.find((x) => x.type === 'year').value % 1000)}`; } catch (e) {}
    const greg = new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jerusalem' }).format(new Date());
    const sh = D.shabbat && Date.now() < Date.parse(D.shabbat.to) ? D.shabbat : null;
    const n = S.jNow(), mm = n.getHours() * 60 + n.getMinutes(), day = n.getDay();
    const today = (D.prayers || []).filter((x) => !x.sh && x.d.includes(day));
    const next = today.filter((x) => x.m >= mm).slice(0, 3);
    const fresh = (D.fresh || []).slice(0, 4).map((x) => ({ ...x, kk: KK[x.k] || 'board' }));
    const go = (k) => `${D.home}new/#${k}`;
    const W = { code: null };
    const weather = (cb) => { if (!D.lat) return;
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${D.lat}&longitude=${D.lng}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FJerusalem&forecast_days=1`)
        .then((r) => r.ok ? r.json() : null).then((j) => { if (!j || !j.current) return; const c = j.current.weather_code;
          const txt = c === 0 ? 'בהיר' : c <= 2 ? 'מעונן חלקית' : c === 3 || c === 45 || c === 48 ? 'מעונן' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'גשם' : c >= 95 ? 'סופות רעמים' : 'מעונן';
          cb({ t: Math.round(j.current.temperature_2m), txt, hi: Math.round(j.daily.temperature_2m_max[0]), lo: Math.round(j.daily.temperature_2m_min[0]) }); }).catch(() => {}); };
    const byImg = (l) => [...(l || [])].sort((a, b) => (!!b.img) - (!!a.img));
    const fail = 'onerror="this.remove()"';
    const img = (x, cls = '') => x.img ? `<img${cls ? ` class="${cls}"` : ''} src="${S.esc(x.img)}" alt="" loading="lazy" decoding="async" ${fail}>` : '';
    const hoods = (D.hoods || []).map((h) => ({ ...h, h: h.h.replace(/new\/$/, '') }));
    render({ D, S, esc: S.esc, svg: S.svg, ICON, CATS, heb, greg, sh, next, today, mm, fresh, go, weather, byImg, img, hood, hoods,
      pros: [...D.pros].sort((a, b) => (!!b.img) - (!!a.img) || (b.rec || 0) - (a.rec || 0)) });
    document.querySelectorAll('[data-yr]').forEach((e) => { e.textContent = new Date().getFullYear(); });
  };
})();
