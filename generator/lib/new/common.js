/* עזרים לעמוד השכונה החדש. הנתונים ב-window.D (מוזרקים בבנייה). */
(function () {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const P = {
    clock: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16zM12 8v4l3 2',
    store: 'M3 9l1.5-5h15L21 9M3 9h18v2a3 3 0 0 1-6 0a3 3 0 0 1-6 0a3 3 0 0 1-6 0zM5 13v8h14v-8',
    wrench: 'M14.5 6.5a4 4 0 0 0-5.3 5.3L3 18l3 3 6.2-6.2a4 4 0 0 0 5.3-5.3l-2.6 2.6-2.4-.6-.6-2.4z',
    tag: 'M3 12V4h8l10 10-8 8zM7.5 7.5h.01',
    civic: 'M4 21V5h10v16M14 9h6v12M7 9h4M7 13h4M7 17h4',
    heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
    brief: 'M3 8h18v12H3zM8 8V5h8v3',
    bag: 'M4 7h16l-1.5 13h-13zM9 7V5a3 3 0 0 1 6 0v2',
    lost: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM20 20l-4-4M11 8v3M11 14h.01',
    key: 'M3 11l9-7 9 7M5 10v10h14V10',
    hand: 'M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V11M16 11V8a1.5 1.5 0 0 1 3 0v6a7 7 0 0 1-7 7h-.5a6 6 0 0 1-5-2.7L4 14a1.5 1.5 0 0 1 2.5-1.7L7 13',
    hall: 'M4 20h16M6 20V8h12v12M9 8V5h6v3M10 20v-5h4v5',
    party: 'M4 20l4-12 8 8zM14 4v2M18 6l-1.5 1.5M20 10h-2M12 9l3-3',
    school: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5',
    tree: 'M12 3l6 9H6zM12 8l7 9H5zM12 17v4',
    health: 'M11 2v2M5 2v2M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1M8 15a6 6 0 0 0 12 0v-3M20 8a2 2 0 1 0 0 4a2 2 0 1 0 0-4',
    search: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM20 20l-4-4',
    pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5',
    down: 'M6 9l6 6 6-6',
    plus: 'M12 5v14M5 12h14',
    user: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM4 21a8 8 0 0 1 16 0',
    arrow: 'M19 12H5M12 19l-7-7 7-7',
    candle: 'M12 3c2 2.6 3 4.2 3 6a3 3 0 0 1-6 0c0-1.8 1-3.4 3-6zM9.5 14h5v7h-5z',
    phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
    star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  };
  const svg = (k, size = 22, w = 1.9) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k] || k}"/></svg>`;

  // category look: icon + colour, the same set the landing page uses
  const C = {
    'מניינים ושיעורים': ['clock', '#1d62e8', '#e3edff'], 'עסקים': ['store', '#0369a1', '#ddf1fb'], 'בעלי מקצוע': ['wrench', '#7c3aed', '#efe7ff'],
    'מבצעים וקופונים': ['tag', '#c2410c', '#ffeadb'], 'מבצעים': ['tag', '#c2410c', '#ffeadb'], 'שירותי קהילה': ['civic', '#0f766e', '#dcf5ef'], 'גמ״חים': ['heart', '#be185d', '#ffe3ef'],
    'דרושים': ['brief', '#1d62e8', '#e3edff'], 'יד שנייה': ['bag', '#15803d', '#e0f6e5'], 'אבידות ומציאות': ['lost', '#56627e', '#eef1f7'],
    'נדל״ן': ['key', '#b45309', '#fff1cc'], 'התנדבות': ['hand', '#be185d', '#ffe3ef'], 'אולמות ואירוח': ['hall', '#7c3aed', '#efe7ff'], 'אולמות': ['hall', '#7c3aed', '#efe7ff'],
    'הכל לאירוע': ['party', '#c2410c', '#ffeadb'], 'מוסדות חינוך': ['school', '#0369a1', '#ddf1fb'], 'גנים ופארקים': ['tree', '#15803d', '#e0f6e5'], 'בריאות': ['health', '#be185d', '#ffe3ef'],
  };
  const cat = (n) => C[n] || ['star', '#1d62e8', '#e3edff'];
  const short = (n) => n === 'מבצעים וקופונים' ? 'מבצעים' : n;

  // time in Jerusalem
  const jNow = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' }));
  const greet = (h) => h < 5 ? 'לילה טוב' : h < 12 ? 'בוקר טוב' : h < 17 ? 'צהריים טובים' : h < 21 ? 'ערב טוב' : 'לילה טוב';
  const hebDate = () => { try { return new Intl.DateTimeFormat('he-u-ca-hebrew', { day: 'numeric', month: 'long' }).format(new Date()); } catch (e) { return ''; } };
  const weekday = () => new Intl.DateTimeFormat('he-IL', { weekday: 'long', timeZone: 'Asia/Jerusalem' }).format(new Date());

  /** the next prayer of each type, from now (same logic as the site) */
  function nextPrayers(limitTypes = ['שחרית', 'מנחה', 'ערבית']) {
    const now = jNow(), m = now.getHours() * 60 + now.getMinutes(), dow = now.getDay();
    return limitTypes.map((t) => {
      const of = D.prayers.filter((p) => p.t === t && !p.sh);
      let p = of.find((x) => x.d.includes(dow) && x.m >= m), when = '';
      if (p) when = p.m - m <= 60 ? `בעוד ${p.m - m} דק׳` : 'היום';
      else { p = of.find((x) => x.d.includes((dow + 1) % 7)); when = 'מחר'; }
      return p ? { ...p, when, mins: p && when !== 'מחר' ? p.m - m : null } : null;
    }).filter(Boolean);
  }
  /** upcoming minyanim across all types (for a timetable) */
  function upcoming(n = 6) {
    const now = jNow(), m = now.getHours() * 60 + now.getMinutes(), dow = now.getDay();
    let list = D.prayers.filter((p) => !p.sh && p.d.includes(dow) && p.m >= m).map((p) => ({ ...p, when: p.m - m <= 60 ? `בעוד ${p.m - m} דק׳` : 'היום' }));
    if (list.length < n) list = list.concat(D.prayers.filter((p) => !p.sh && p.d.includes((dow + 1) % 7)).map((p) => ({ ...p, when: 'מחר' })));
    return list.slice(0, n);
  }
  const MINYANIM = D.home + 'minyanim/', APP = '/s/';
  const STORES = {
    ios: 'https://apps.apple.com/il/app/id6785217131?pt=129097185&ct=seo-' + (D.home || '').split('/').filter(Boolean).pop() + '&mt=8',
    android: 'https://play.google.com/store/apps/details?id=com.shchuna.app&referrer=utm_source%3Dseo-' + (D.home || '').split('/').filter(Boolean).pop() + '%26utm_medium%3Dseo',
  };
  const hoodName = (h) => h.n.split(' ').slice(0, 3).join(' ');

  window.S = { esc, svg, cat, short, jNow, greet, hebDate, weekday, nextPrayers, upcoming, MINYANIM, APP, STORES };

})();
