'use strict';
const DEDICATION = ['صدقة جارية', 'الحاج علي جودة البدوي رحمه الله'];
const CITY = { name: 'نجران', lat: 17.4917, lon: 44.1322, tz: 3 };
const TOTAL = 604;
const $ = s => document.querySelector(s);
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const DEF = { tab: 'wird', page: 1, perDay: 20, start: 1, khatmas: 0, doneDate: '', marks: [] };
let S; try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem('wirdi') || '{}')); } catch (e) { S = { ...DEF }; }
const save = () => { try { localStorage.setItem('wirdi', JSON.stringify(S)); } catch (e) { } };
let PAGES = null, SURAHS = null;
const loadData = () => PAGES ? Promise.resolve() : Promise.all([fetch('pages.json').then(r => r.json()), fetch('surahs.json').then(r => r.json())]).then(([p, s]) => { PAGES = p; SURAHS = s; });
const surahOfPage = p => { let n = 0; SURAHS.forEach((s, i) => { if (s[1] <= p) n = i; }); return n; };
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

/* ---------- tabs ---------- */
const VIEWS = {};
function go(t) { document.body.classList.remove('reader', 'chrome'); S.tab = t; save(); document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); window.scrollTo(0, 0); VIEWS[t](); }
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => go(b.dataset.tab));
const dedHTML = () => `<div class="card ded"><div class="t">${DEDICATION[0]}</div><div>${DEDICATION[1]}</div></div>`;

/* ---------- الورد ---------- */
function wirdRange() { const a = Math.min(S.start, TOTAL), b = Math.min(a + S.perDay - 1, TOTAL); return [a, b]; }
VIEWS.wird = function () {
  const [a, b] = wirdRange(), done = S.doneDate === todayKey();
  const hij = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { dateStyle: 'full' }).format(new Date());
  $('#view').innerHTML = `${dedHTML()}
  <div class="card"><div class="muted">${hij}</div><h2>ورد اليوم</h2>
   <div class="big">صفحة ${ar(a)} – ${ar(b)}</div>
   <div class="muted" style="margin:6px 0 10px">${ar(b - a + 1)} صفحة · الختمة ${ar(S.khatmas + 1)} · وصلت إلى صفحة ${ar(S.start)} من ${ar(TOTAL)}</div>
   <div class="bar"><i style="width:${Math.round((S.start - 1) / TOTAL * 100)}%"></i></div>
   <div class="row" style="margin-top:12px"><button class="btn grow" id="rd">اقرأ الورد</button>
   <button class="btn ghost grow" id="dn">${done ? 'تم اليوم ✓' : 'أتممت الورد'}</button></div></div>
  <div class="card"><h2>عدد صفحات الورد اليومي</h2><div class="row"><input id="pd" type="number" min="1" max="100" value="${S.perDay}"><span class="muted">صفحة يوميًا (٢٠ صفحة تقريبًا ختمة كل شهر)</span></div></div>`;
  $('#rd').onclick = () => { S.page = a; save(); go('mushaf'); };
  $('#dn').onclick = () => {
    if (S.doneDate === todayKey()) return;
    S.doneDate = todayKey(); S.start = b + 1;
    if (S.start > TOTAL) { S.start = 1; S.khatmas++; }
    save(); VIEWS.wird();
  };
  $('#pd').onchange = e => { S.perDay = Math.max(1, Math.min(100, +e.target.value || 20)); save(); VIEWS.wird(); };
};

/* ---------- المصحف ---------- */
VIEWS.mushaf = function () {
  $('#view').innerHTML = `<div class="mp" id="mp"><p class="muted" style="text-align:center;padding:40px">جاري التحميل…</p></div>
  <div class="mn"><button class="btn sm ghost" id="nx">التالية ›</button>
  <span class="row"><span class="muted">صفحة</span><input id="pi" type="number" min="1" max="604"></span>
  <button class="btn sm ghost" id="pv">‹ السابقة</button></div>`;
  $('#pv').onclick = () => showPage(S.page - 1); $('#nx').onclick = () => showPage(S.page + 1);
  $('#pi').onchange = e => showPage(+e.target.value || 1);
  document.body.classList.add('reader'); document.body.classList.remove('chrome');
  const mp = $('#mp'); let x0 = null, y0 = null;
  mp.addEventListener('click', () => document.body.classList.toggle('chrome'));
  mp.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  mp.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy)) showPage(S.page + (dx > 0 ? 1 : -1)); });
  loadData().then(() => showPage(S.page)).catch(() => { mp.innerHTML = '<p class="muted" style="text-align:center;padding:40px">تعذّر تحميل المصحف</p>'; });
};
const loadedFonts = {};
let QIDX = null; const QB = {};
const qcfBuf = p => (QIDX ? Promise.resolve(QIDX) : fetch('qcf-index.json').then(r => r.json()).then(j => (QIDX = j))).then(ix => { const [b, o, l] = ix[p]; if (!QB[b]) QB[b] = fetch('qcf' + b + '.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(e => { delete QB[b]; throw e; }); return QB[b].then(ab => ab.slice(o, o + l)); });
function pageFont(p) {
  if (p < 1 || p > TOTAL) return Promise.resolve();
  if (!loadedFonts[p]) { loadedFonts[p] = qcfBuf(p).then(buf => { const f = new FontFace('qcf' + p, buf); return f.load(); }).then(ff => { document.fonts.add(ff); }).catch(() => { delete loadedFonts[p]; }); }
  return loadedFonts[p];
}
function showPage(p) {
  p = Math.max(1, Math.min(TOTAL, p)); S.page = p; save();
  const d = PAGES[p], mp = $('#mp');
  const W = Math.min(window.innerWidth, 560) - 28, H = window.innerHeight;
  const lh = Math.max(34, Math.min(64, H * 0.0536));
  const fs = 22;
  const nums = d.n, rows = [];
  for (let k = 1; k <= 15; k++) {
    const idx = nums.indexOf(k);
    if (idx >= 0) { rows.push({ t: 'l', w: d.l[idx] }); continue; }
    if (k > nums[nums.length - 1]) break;
    const nxt = d.l[nums.findIndex(x => x > k)], s = +nxt[0][1].split(':')[0];
    const prevGap = rows.length && rows[rows.length - 1].t === 'ban' && rows[rows.length - 1].s === s;
    rows.push(prevGap ? { t: 'bas' } : { t: 'ban', s });
  }
  const sn = surahOfPage(p);
  let h = `<div class="mh"><span>${SURAHS[sn][0]}</span><span>الجزء ${ar(d.j)}</span></div><div class="pg" style="font-size:${fs}px;--lh:${lh}px;font-family:qcf${p}">`;
  for (const r of rows) {
    if (r.t === 'ban') h += `<div class="ln ban"><span>سُورَةُ ${SURAHS[r.s - 1][0]}</span></div>`;
    else if (r.t === 'bas') h += `<div class="ln bas"><span>بِسْمِ</span><span>ٱللَّهِ</span><span>ٱلرَّحْمَٰنِ</span><span>ٱلرَّحِيمِ</span></div>`;
    else h += `<div class="ln" data-fit="1">${r.w.map(w => w[2] ? `<span class="end">${ar(w[1].split(':')[1])}</span>` : `<span class="w">${w[0]}</span>`).join('')}</div>`;
  }
  h += `</div><div class="mf"><span class="pn">${ar(p)}</span><span class="d">${DEDICATION[0]} · ${DEDICATION[1]}</span></div>`;
  mp.innerHTML = h; $('#pi').value = p;
  { const short = rows.length <= 10; mp.dataset.short = short ? 1 : 0; const avail = window.innerHeight - mp.querySelector('.mh').offsetHeight - mp.querySelector('.mf').offsetHeight - 4; mp.querySelector('.pg').style.setProperty('--lh', (()=>{ const L = Math.max(30, Math.min(window.innerHeight * (short ? 0.0405 : 0.0527), avail / 15)); mp.querySelector('.pg').style.marginTop = short ? Math.max(0, (avail - rows.length * L) / 2 - 38) + 'px' : '0'; return L; })() + 'px'); }
  const refit = () => { if (S.page === p) requestAnimationFrame(() => fitLines(mp)); };
  pageFont(p).then(refit); document.fonts.ready.then(refit); setTimeout(refit, 300); setTimeout(refit, 1200);
  setTimeout(() => { pageFont(p + 1); pageFont(p - 1); }, 400);
}
function fitLines(mp) {
  const pg = mp.querySelector('.pg'); const padX = mp.dataset.short === '1' ? Math.round(pg.clientWidth * 0.1) : 0; pg.style.paddingInline = padX + 'px'; mp.querySelectorAll('.ln.ban').forEach(b => { b.style.marginInline = (-padX) + 'px'; b.style.width = 'calc(100% + ' + (2 * padX) + 'px)'; }); const W = pg.clientWidth - 2 * padX; const ls = [...mp.querySelectorAll('.ln[data-fit]')];
  pg.style.fontSize = '20px';
  ls.forEach(el => { el.className = 'ln'; el.style.fontSize = ''; el.style.justifyContent = 'flex-start'; });
  const wid = el => [...el.children].reduce((t, c) => { const cs = getComputedStyle(c); return t + c.getBoundingClientRect().width + parseFloat(cs.marginLeft) + parseFloat(cs.marginRight); }, 0);
  const full = ls.filter(el => el.children.length > 4);
  const mx = Math.max(...(full.length ? full : ls).map(wid), 1);
  const fs = Math.min((mp.dataset.short === '1' ? 0.064 : 0.0735) * W, 20 * W / mx * 1.05);
  let fs2 = fs; pg.style.fontSize = fs2 + 'px';
  const fsF = fs2;
  ls.forEach(el => {
    const n = wid(el);
    if (n > W) { el.style.fontSize = (fsF * W / n * 0.998) + 'px'; }
    if (wid(el) < W * 0.62) el.className = 'ln c'; else el.style.justifyContent = 'space-between';
  });
}
/* ---------- الصلاة ---------- */
const rad = x => x * Math.PI / 180, deg = x => x * 180 / Math.PI;
const sin = x => Math.sin(rad(x)), cos = x => Math.cos(rad(x)), tan = x => Math.tan(rad(x));
const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };
function sunPos(jd) { const D = jd - 2451545, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360), L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * D, RA = deg(Math.atan2(cos(e) * sin(L), cos(L))) / 15; return { decl: deg(Math.asin(sin(e) * sin(L))), eq: q / 15 - fix(RA, 24) }; }
function julian(y, m, d) { if (m <= 2) { y -= 1; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
// يرجع الأوقات كساعات عشرية بتوقيت نجران (UTC+3) لتاريخ معين
function prayerTimes(y, m, d, ramadan) {
  const jd = julian(y, m, d) - CITY.lon / (15 * 24), lat = CITY.lat;
  const mid = t => fix(12 - sunPos(jd + t).eq, 24);
  const at = (ang, t, ccw) => { const D = sunPos(jd + t).decl, v = (-sin(ang) - sin(D) * sin(lat)) / (cos(D) * cos(lat)), x = deg(Math.acos(v)) / 15; return mid(t) + (ccw ? -x : x); };
  const asr = (f, t) => { const D = sunPos(jd + t).decl; return at(-deg(Math.atan(1 / (f + tan(Math.abs(lat - D))))), t, false); };
  let T = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18 };
  for (let i = 0; i < 2; i++) { const t = k => T[k] / 24; T = { fajr: at(18.5, t('fajr'), true), sunrise: at(0.833, t('sunrise'), true), dhuhr: mid(t('dhuhr')), asr: asr(1, t('asr')), maghrib: at(0.833, t('maghrib'), false) }; }
  const off = CITY.tz - CITY.lon / 15; const out = {}; for (const k in T) out[k] = T[k] + off;
  out.isha = out.maghrib + (ramadan ? 120 : 90) / 60; return out;
}
const isRamadan = dt => { try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric' }).format(dt) === '9'; } catch (e) { return false; } };
const hm = h => { h = fix(h * 60 + 0.5, 1440); const H = Math.floor(h / 60), M = Math.floor(h % 60); return { H, M }; };
const fmt12 = h => { const { H, M } = hm(h); return ar(String((H % 12) || 12)) + ':' + ar(String(M).padStart(2, '0')) + (H < 12 ? ' ص' : ' م'); };
const NAMES = [['fajr', 'الفجر'], ['sunrise', 'الشروق'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
const ksaNow = () => { const n = new Date(); const u = n.getTime() + n.getTimezoneOffset() * 60000; return new Date(u + CITY.tz * 3600000); };
let ptimer = null;
VIEWS.prayer = function () {
  const draw = () => {
    const n = ksaNow(), y = n.getFullYear(), m = n.getMonth() + 1, d = n.getDate(), T = prayerTimes(y, m, d, isRamadan(n));
    const cur = n.getHours() + n.getMinutes() / 60 + n.getSeconds() / 3600;
    let nx = NAMES.find(([k]) => k !== 'sunrise' && T[k] > cur), tomorrow = false, tt;
    if (!nx) { nx = NAMES[0]; tomorrow = true; const t2 = new Date(n.getTime() + 864e5); tt = prayerTimes(t2.getFullYear(), t2.getMonth() + 1, t2.getDate(), isRamadan(t2)).fajr + 24; } else tt = T[nx[0]];
    const diff = Math.max(0, Math.round((tt - cur) * 60)), hh = Math.floor(diff / 60), mm = diff % 60;
    const hij = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { dateStyle: 'full' }).format(new Date());
    $('#view').innerHTML = `${dedHTML()}<div class="card"><div class="muted">${CITY.name} · أم القرى · ${hij}</div>
     <h2>الصلاة القادمة: ${nx[1]}</h2><div class="big">${fmt12(tt)}</div><div class="muted">بعد ${hh ? ar(hh) + ' ساعة و' : ''}${ar(mm)} دقيقة</div></div>
     <div class="card">${NAMES.map(([k, nm]) => `<div class="pr ${k === nx[0] && !tomorrow ? 'next' : ''}"><span>${nm}</span><span class="tm">${fmt12(T[k])}</span></div>`).join('')}</div>`;
  };
  draw(); clearInterval(ptimer); ptimer = setInterval(() => { if (S.tab === 'prayer') draw(); else clearInterval(ptimer); }, 30000);
};

/* ---------- شريط التنبيه قبل/بعد الأذان ---------- */
const BEFORE = 15, AFTER = 10;
function prayerBanner() {
  const n = ksaNow(), cur = n.getHours() + n.getMinutes() / 60 + n.getSeconds() / 3600;
  let msg = '';
  for (const off of [0, 1]) {
    const dt = new Date(n.getTime() + off * 864e5), T = prayerTimes(dt.getFullYear(), dt.getMonth() + 1, dt.getDate(), isRamadan(dt));
    for (const [k, nm] of NAMES) {
      if (k === 'sunrise') continue;
      const mins = (T[k] + off * 24 - cur) * 60;
      if (mins > 0 && mins <= BEFORE) msg = `باقي ${ar(Math.ceil(mins))} ${Math.ceil(mins) <= 10 && Math.ceil(mins) > 2 ? 'دقايق' : 'دقيقة'} على أذان ${nm}`;
      else if (mins <= 0 && mins > -AFTER) msg = `أُذِّن ${nm} · حان وقت الصلاة`;
    }
  }
  let b = $('#pbanner');
  if (!msg) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'pbanner'; document.body.prepend(b); }
  b.textContent = '🕋 ' + msg;
}
prayerBanner(); setInterval(prayerBanner, 20000); document.addEventListener('visibilitychange', prayerBanner);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
go(S.tab in VIEWS ? S.tab : 'wird');
