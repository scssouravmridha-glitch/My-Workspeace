/* =====================================================================
 *  My Workspace — অ্যাপ শেল: লগইন, হোম পেজ, নেভিগেশন, রাউটার
 * ===================================================================== */
import { MW, $, $$, esc, ic, L, toast, errMsg, sheet, menu, initBackend, Auth, loadProfile, loadSettings, applyTheme, setLang, startRealtime, flushOutbox, updateNetBadge, DB, onData, avatar, fmtDate, money, isAdmin, connConfig, LS, getSetting } from './core.js';
import { APPS, appByKey } from './registry.js';

const view = () => $('#view');
const modules = {};
let current = null;          // { key, unmount }

/* ---------------- app list with settings overrides ---------------- */
export function appList({ all = false } = {}) {
  const ov = (MW.sys && MW.sys.apps) || {};
  const list = APPS.map((a, i) => {
    const o = ov[a.key] || {};
    return Object.assign({}, a, { name: o.name || L(a.en, a.bn), desc: L(a.den, a.dbn), color: o.color || a.color, icon: o.icon || a.icon, emoji: o.emoji || '', hidden: !!o.hidden, order: o.order != null ? o.order : i });
  });
  ((MW.sys && MW.sys.links) || []).forEach((l, i) => list.push({ key: 'link:' + l.id, link: l.url, name: l.name, desc: l.url.replace(/^https?:\/\//, '').slice(0, 40), color: l.color || '#475569', icon: 'link', emoji: l.emoji || '', hidden: !!l.hidden, order: l.order != null ? l.order : 100 + i }));
  return list.filter(a => all || !a.hidden).sort((a, b) => a.order - b.order);
}
MW.appList = appList;
export const appIcon = (a, size = 44) => `<span class="aicon" style="--c:${esc(a.color)};width:${size}px;height:${size}px">${a.emoji ? `<span class="emo" style="font-size:${Math.round(size * 0.5)}px">${esc(a.emoji)}</span>` : ic(a.icon)}</span>`;
MW.appIcon = appIcon;

/* =====================================================================
 *  BOOT
 * ===================================================================== */
async function boot() {
  applyTheme();
  await initBackend();
  if (MW.mode === 'cloud') {
    MW.sb.auth.onAuthStateChange((ev, session) => {
      if (ev === 'PASSWORD_RECOVERY') { MW.nav('#/reset'); showAuth('reset'); }
      if (ev === 'SIGNED_OUT') { MW.user = null; }
    });
    const s = await Auth.session().catch(() => null);
    if (location.hash.startsWith('#/reset') && s) return showAuth('reset');
    if (!s) return showAuth('login');
    MW.user = s.user;
  }
  await afterLogin();
}

async function afterLogin() {
  try { await loadProfile(); } catch (e) { return showFatal(errMsg(e)); }
  await loadSettings();
  if (MW.profile.prefs && MW.profile.prefs.lang && !LS.get('lang', null)) setLang(MW.profile.prefs.lang);
  applyTheme();
  if (MW.mode === 'cloud' && MW.profile.status !== 'active') return showPending();
  renderShell();
  startRealtime(); flushOutbox();
  window.addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => { });
}

function showFatal(msg) {
  document.body.innerHTML = `<div class="auth"><div class="auth-card"><div class="auth-logo">${brandMark(64)}</div><h2>${L('Could not start', 'চালু করা যায়নি')}</h2><p class="muted">${esc(msg)}</p><div class="row gap"><button class="btn pri" onclick="location.reload()">${L('Retry', 'আবার চেষ্টা')}</button><button class="btn ghost" id="fxLocal">${L('Connection settings', 'সংযোগ সেটিংস')}</button></div></div></div>`;
  $('#fxLocal').onclick = () => connSheet();
}

function brandMark(size = 40) {
  const logo = MW.sys && MW.sys.company && MW.sys.company.logo;
  return logo ? `<img class="brand-img" src="${esc(logo)}" style="width:${size}px;height:${size}px" alt="">` : `<img class="brand-img" src="./assets/img/icon-192.png" style="width:${size}px;height:${size}px" alt="">`;
}
MW.brandMark = brandMark;

/* =====================================================================
 *  AUTH SCREENS
 * ===================================================================== */
function showAuth(mode) {
  applyTheme();
  const appName = (window.MW_CONFIG && window.MW_CONFIG.APP_NAME) || 'My Workspace';
  const forms = {
    login: `<h2>${L('Sign in', 'লগইন করুন')}</h2>
      <label class="fld"><span>${L('Email', 'ইমেইল')}</span><input class="inp" name="email" type="email" autocomplete="email" required></label>
      <label class="fld"><span>${L('Password', 'পাসওয়ার্ড')}</span><input class="inp" name="pw" type="password" autocomplete="current-password" required></label>
      <button class="btn pri block" type="submit">${L('Sign in', 'লগইন')}</button>
      <div class="auth-links"><a href="#" data-m="forgot">${L('Forgot password?', 'পাসওয়ার্ড ভুলে গেছেন?')}</a><a href="#" data-m="signup">${L('Create account', 'নতুন অ্যাকাউন্ট')}</a></div>`,
    signup: `<h2>${L('Create account', 'নতুন অ্যাকাউন্ট')}</h2>
      <label class="fld"><span>${L('Full name', 'পূর্ণ নাম')}</span><input class="inp" name="name" required></label>
      <label class="fld"><span>${L('Mobile', 'মোবাইল')}</span><input class="inp" name="phone" type="tel" inputmode="tel"></label>
      <label class="fld"><span>${L('Email', 'ইমেইল')}</span><input class="inp" name="email" type="email" autocomplete="email" required></label>
      <label class="fld"><span>${L('Password (min 6)', 'পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)')}</span><input class="inp" name="pw" type="password" minlength="6" autocomplete="new-password" required></label>
      <button class="btn pri block" type="submit">${L('Create account', 'অ্যাকাউন্ট খুলুন')}</button>
      <div class="auth-links"><a href="#" data-m="login">${L('Have an account? Sign in', 'অ্যাকাউন্ট আছে? লগইন')}</a></div>`,
    forgot: `<h2>${L('Reset password', 'পাসওয়ার্ড রিসেট')}</h2><p class="muted">${L('We will email you a reset link.', 'ইমেইলে রিসেট লিংক যাবে।')}</p>
      <label class="fld"><span>${L('Email', 'ইমেইল')}</span><input class="inp" name="email" type="email" required></label>
      <button class="btn pri block" type="submit">${L('Send link', 'লিংক পাঠান')}</button>
      <div class="auth-links"><a href="#" data-m="login">${L('Back to sign in', 'লগইনে ফিরুন')}</a></div>`,
    reset: `<h2>${L('Set a new password', 'নতুন পাসওয়ার্ড দিন')}</h2>
      <label class="fld"><span>${L('New password', 'নতুন পাসওয়ার্ড')}</span><input class="inp" name="pw" type="password" minlength="6" autocomplete="new-password" required></label>
      <button class="btn pri block" type="submit">${L('Save password', 'সেভ করুন')}</button>`
  };
  document.body.className = '';
  document.body.innerHTML = `<div class="auth"><div class="auth-bg"></div><form class="auth-card" novalidate>
    <div class="auth-logo">${brandMark(64)}<div><b>${esc(appName)}</b><small>${L('All your work in one place', 'সব কাজ এক জায়গায়')}</small></div></div>
    ${forms[mode]}<p class="err" hidden></p>
    <div class="auth-foot"><button type="button" class="chip" id="aLang">${MW.lang === 'bn' ? 'English' : 'বাংলা'}</button><button type="button" class="chip" id="aConn">${ic('db')} ${L('Connection', 'সংযোগ')}</button></div>
  </form></div>`;
  const f = $('.auth-card'), err = $('.err', f);
  $$('[data-m]', f).forEach(a => a.onclick = (e) => { e.preventDefault(); showAuth(a.dataset.m); });
  $('#aLang').onclick = () => { setLang(MW.lang === 'bn' ? 'en' : 'bn'); showAuth(mode); };
  $('#aConn').onclick = () => connSheet();
  f.onsubmit = async (e) => {
    e.preventDefault(); err.hidden = true; const fd = Object.fromEntries(new FormData(f)); const btn = $('button[type=submit]', f); btn.disabled = true;
    try {
      if (mode === 'login') { const r = await Auth.signIn(fd.email.trim(), fd.pw); MW.user = r.user; document.body.innerHTML = ''; await afterLogin(); return; }
      if (mode === 'signup') {
        const r = await Auth.signUp(fd.email.trim(), fd.pw, fd.name.trim(), (fd.phone || '').trim());
        if (r.session) { MW.user = r.user; document.body.innerHTML = ''; await afterLogin(); return; }
        f.innerHTML = `<div class="auth-logo">${brandMark(64)}</div><h2>${L('Check your email', 'ইমেইল দেখুন')}</h2><p class="muted">${L('Open the confirmation link we sent, then sign in.', 'পাঠানো কনফার্মেশন লিংকে ক্লিক করে তারপর লগইন করুন।')}</p><button type="button" class="btn pri block" id="toLogin">${L('Sign in', 'লগইন')}</button>`;
        $('#toLogin').onclick = () => showAuth('login'); return;
      }
      if (mode === 'forgot') { await Auth.reset(fd.email.trim()); toast(L('Reset link sent', 'রিসেট লিংক পাঠানো হয়েছে'), 'ok'); showAuth('login'); return; }
      if (mode === 'reset') { await Auth.setPassword(fd.pw); toast(L('Password changed', 'পাসওয়ার্ড বদলানো হয়েছে'), 'ok'); MW.nav('#/'); const s = await Auth.session(); MW.user = s.user; document.body.innerHTML = ''; await afterLogin(); return; }
    } catch (ex) { err.textContent = /Invalid login/i.test(ex.message) ? L('Wrong email or password', 'ইমেইল বা পাসওয়ার্ড ভুল') : errMsg(ex); err.hidden = false; }
    btn.disabled = false;
  };
}

function showPending() {
  document.body.innerHTML = `<div class="auth"><div class="auth-bg"></div><div class="auth-card"><div class="auth-logo">${brandMark(64)}</div>
    <h2>${L('Waiting for approval', 'অনুমোদনের অপেক্ষায়')}</h2>
    <p class="muted">${L('Your account was created. An admin must approve it from Settings → Users.', 'আপনার অ্যাকাউন্ট তৈরি হয়েছে। অ্যাডমিন সেটিংস → ইউজার থেকে অনুমোদন দিলে ঢুকতে পারবেন।')}</p>
    <div class="row gap"><button class="btn pri" onclick="location.reload()">${L('Check again', 'আবার দেখুন')}</button><button class="btn ghost" id="pOut">${L('Sign out', 'লগআউট')}</button></div></div></div>`;
  $('#pOut').onclick = () => Auth.signOut();
}

/* Supabase সংযোগ (ফাইল এডিট ছাড়াই) */
export function connSheet() {
  const c = connConfig();
  const s = sheet({
    title: L('Supabase connection', 'Supabase সংযোগ'),
    body: `<p class="muted">${L('Paste your Project URL and Publishable key (Supabase → Project Settings → API). Leave empty to use local mode (data stays only in this browser).', 'Supabase → Project Settings → API থেকে Project URL আর Publishable key বসান। ফাঁকা রাখলে লোকাল মোড (ডাটা শুধু এই ব্রাউজারে)।')}</p>
      <label class="fld"><span>Project URL</span><input class="inp" id="cUrl" placeholder="https://xxxx.supabase.co" value="${esc(c.url)}"></label>
      <label class="fld"><span>Publishable key</span><input class="inp mono" id="cKey" placeholder="sb_publishable_..." value="${esc(c.key)}"></label>
      <p class="muted small">${c.fromFile ? L('Currently from assets/config.js', 'এখন assets/config.js থেকে নেওয়া') : c.override ? L('Saved in this browser', 'এই ব্রাউজারে সেভ করা') : L('Not connected (local mode)', 'সংযোগ নেই (লোকাল মোড)')}</p>`,
    foot: `<button class="btn ghost" id="cClr">${L('Use local mode', 'লোকাল মোড')}</button><button class="btn pri" id="cSave">${L('Save & reload', 'সেভ করে রিলোড')}</button>`
  });
  s.$('#cSave').onclick = () => { const u = s.$('#cUrl').value.trim(), k = s.$('#cKey').value.trim(); if (u && !/^https:\/\/.+/.test(u)) return toast('URL must start with https://', 'er'); LS.del('forceLocal'); if (u) LS.set('conn', { url: u, key: k }); else LS.del('conn'); location.reload(); };
  s.$('#cClr').onclick = () => { LS.set('conn', { url: '', key: '' }); LS.del('conn'); if (window.MW_CONFIG) { window.MW_CONFIG.SUPABASE_URL = ''; } LS.set('forceLocal', true); location.reload(); };
}
MW.connSheet = connSheet;

/* =====================================================================
 *  SHELL
 * ===================================================================== */
function renderShell() {
  document.body.className = 'app';
  document.body.innerHTML = `
  <aside id="side"></aside>
  <div id="mainCol">
    <header id="top"><div class="tin">
      <button class="ibtn" id="tBack" hidden aria-label="Back">${ic('back')}</button>
      <a class="tbrand" href="#/" id="tBrand">${brandMark(34)}</a>
      <div class="ttl"><b id="tTitle"></b><small id="tSub"></small></div>
      <div class="tacts" id="tActs"></div>
      <span id="netBadge" class="net on"></span>
      <button class="ibtn hide-sm" id="tSearch" aria-label="Search" title="${L('Search', 'খুঁজুন')}">${ic('search')}</button>
      <button class="ibtn" id="tGear" aria-label="Settings" title="${L('Settings', 'সেটিংস')}">${ic('gear')}</button>
      <button class="ibtn" id="tMore" aria-label="Menu" title="${L('Menu', 'মেনু')}">${ic('more')}</button>
    </div></header>
    ${MW.mode === 'local' && !LS.get('hideLocalBanner', false) ? `<div class="localbar">${ic('info')} <span>${L('Local mode: data is saved only in this browser.', 'লোকাল মোড: ডাটা শুধু এই ব্রাউজারে সেভ হচ্ছে।')}</span> <a href="#/settings/connection">${L('Connect Supabase', 'Supabase যুক্ত করুন')}</a><button class="ibtn sm" id="hideLB">${ic('x')}</button></div>` : ''}
    <main id="view"></main>
  </div>
  <nav id="bnav"></nav>`;
  renderSide(); renderBnav(); updateNetBadge();
  $('#tSearch').onclick = globalSearch;
  const hb = $('#hideLB'); if (hb) hb.onclick = () => { LS.set('hideLocalBanner', true); $('.localbar').remove(); };
  onData((ev) => { if (ev.type === 'settings' && ev.key === 'system') { applyTheme(); renderSide(); if (!current) route(); } if (ev.type === 'profile') renderSide(); });
}
MW.renderShell = () => { renderSide(); renderBnav(); };

function renderSide() {
  const el = $('#side'); if (!el) return;
  const sys = MW.sys, h = location.hash || '#/';
  el.innerHTML = `<a class="sbrand" href="#/">${brandMark(40)}<div><b>${esc(sys.appName || 'My Workspace')}</b><small>${esc(sys.company.name || '')}</small></div></a>
  <nav class="snav">
    <a href="#/" class="${h === '#/' || h === '#' ? 'on' : ''}">${ic('home')}<span>${L('Home', 'হোম')}</span></a>
    <a href="#/app/docs" class="${h === '#/app/docs' || h.startsWith('#/app/docs/doc') ? 'on' : ''}">${ic('file')}<span>${L('All documents', 'সব ডকুমেন্ট')}</span></a>
    <div class="slabel">${L('Create new', 'নতুন তৈরি')}</div>
    ${DT.map(t => `<a href="#/app/docs/new/${t[0]}" class="${h.startsWith('#/app/docs/new/' + t[0]) ? 'on' : ''}">${appIcon({ color: t[2], icon: t[1] }, 26)}<span>${esc(t[3])}</span></a>`).join('')}
    <div class="slabel">${L('Accounts', 'হিসাব')}</div>
    <a href="#/app/projects" class="${h.startsWith('#/app/projects') ? 'on' : ''}">${ic('briefcase')}<span>${L('Projects & accounts', 'প্রজেক্ট ও হিসাব')}</span></a>
    ${appList().filter(a => a.link).map(a => `<a href="${esc(a.link)}" target="_blank" rel="noopener">${appIcon(a, 26)}<span>${esc(a.name)}</span></a>`).join('')}
    <div class="slabel">${L('Settings', 'সেটিংস')}</div>
    <a href="#/app/docs/headers" class="${h.startsWith('#/app/docs/headers') ? 'on' : ''}">${ic('text')}<span>${L('Headers', 'হেডার')}</span></a>
    <a href="#/app/docs/settings" class="${h.startsWith('#/app/docs/settings') ? 'on' : ''}">${ic('receipt')}<span>${L('Document settings', 'ডকুমেন্ট সেটিংস')}</span></a>
    <a href="#/settings" class="${h.startsWith('#/settings') ? 'on' : ''}">${ic('gear')}<span>${L('System Settings', 'সিস্টেম সেটিংস')}</span></a>
  </nav>
  <div class="sfoot"><button class="suser" id="sUser">${avatar(MW.profile, 34)}<div><b>${esc(MW.profile.full_name || L('My profile', 'আমার প্রোফাইল'))}</b><small>${esc(MW.mode === 'local' ? L('Local mode', 'লোকাল মোড') : (MW.profile.email || ''))}</small></div></button>
  <button class="ibtn" id="sTheme" title="Theme">${ic(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button></div>`;
  $('#sUser').onclick = profileMenu;
  $('#sTheme').onclick = toggleTheme;
}
function toggleTheme() { LS.set('theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); applyTheme(); renderSide(); }

function renderBnav() {
  const el = $('#bnav'); if (!el) return; const h = location.hash || '#/';
  const it = (href, icon, label, on) => `<a href="${href}" class="${on ? 'on' : ''}">${ic(icon)}<span>${label}</span></a>`;
  el.innerHTML = it('#/', 'home', L('Home', 'হোম'), h === '#/' || h === '#') +
    it('#/app/docs', 'file', L('Documents', 'ডকুমেন্ট'), h.startsWith('#/app/docs')) +
    `<button class="bplus" id="bNew" aria-label="New">${ic('plus')}</button>` +
    it('#/app/projects', 'briefcase', L('Projects', 'প্রজেক্ট'), h.startsWith('#/app/projects')) +
    `<a href="#" id="bSearch">${ic('search')}<span>${L('Search', 'খুঁজুন')}</span></a>`;
  $('#bNew').onclick = quickNew; $('#bSearch').onclick = (e) => { e.preventDefault(); globalSearch(); };
}

function profileMenu() {
  menu([
    { icon: 'user', label: L('My profile', 'আমার প্রোফাইল'), run: () => MW.nav('#/settings/profile') },
    { icon: 'gear', label: L('System Settings', 'সিস্টেম সেটিংস'), run: () => MW.nav('#/settings') },
    { icon: document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon', label: L('Toggle dark mode', 'ডার্ক / লাইট মোড'), run: toggleTheme },
    { icon: 'words', label: MW.lang === 'bn' ? 'English' : 'বাংলা', run: () => { setLang(MW.lang === 'bn' ? 'en' : 'bn'); refreshDT(); renderShell(); route(); } },
    '-',
    MW.mode === 'cloud' ? { icon: 'logout', label: L('Sign out', 'লগআউট'), danger: true, run: () => Auth.signOut() } : null
  ], MW.profile.full_name || '');
}

/* নতুন কিছু তৈরি (+ বাটন) */
function quickNew() {
  const items = DT.map(t => ({ icon: t[1], label: t[3], run: () => MW.nav('#/app/docs/new/' + t[0]) }));
  items.push('-', { icon: 'briefcase', label: L('Project / expense entry', 'প্রজেক্ট / খরচের এন্ট্রি'), run: () => MW.nav('#/app/projects') });
  menu(items, L('Create new', 'নতুন তৈরি করুন'));
}

/* ডকুমেন্ট টাইপ: [key, icon, color, name] */
const DT_RAW = [['quotation', 'receipt', '#e5007d', 'Quotation', 'কোটেশন'], ['workorder', 'clipboard', '#2563eb', 'Work Order', 'ওয়ার্ক অর্ডার'], ['bill', 'cash', '#d97706', 'Bill', 'বিল'], ['measurement', 'ruler', '#0891b2', 'Measurement', 'মেজারমেন্ট'], ['letter', 'file', '#7c3aed', 'Letter / General', 'চিঠি / সাধারণ']];
let DT = []; const refreshDT = () => { DT = DT_RAW.map(t => [t[0], t[1], t[2], L(t[3], t[4])]); }; refreshDT();

/* ⚙️ — গুরুত্বপূর্ণ সেটিংস (দ্রুত) */
function quickSettings() {
  const dark = document.documentElement.dataset.theme === 'dark';
  const cfg = getSetting('app:docs', {});
  const hs = cfg.headers || []; const dh = hs.find(h => h.default);
  const row = (icon, title, sub, id, right = ic('next')) => `<button class="qs-row" id="${id}">${ic(icon)}<div><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>${right}</button>`;
  const s = sheet({ title: L('Settings', 'সেটিংস'), body: `<div class="qs">
    <div class="qs-grp">
      ${row('words', L('Language', 'ভাষা'), MW.lang === 'bn' ? 'বাংলা' : 'English', 'qsLang', `<span class="chip sm">${MW.lang === 'bn' ? 'English' : 'বাংলা'}</span>`)}
      ${row(dark ? 'sun' : 'moon', L('Dark mode', 'ডার্ক মোড'), dark ? L('On', 'চালু') : L('Off', 'বন্ধ'), 'qsTheme', `<span class="sw ${dark ? 'on' : ''}"></span>`)}
      ${row('palette', L('Theme color', 'থিমের রং'), '', 'qsColor', `<input type="color" id="qsAcc" value="${esc(LS.get('accent', null) || MW.sys.accent || '#e5007d')}">`)}
    </div>
    <div class="qs-grp">
      ${row('text', L('Headers', 'হেডার'), hs.length ? L('Default', 'ডিফল্ট') + ': ' + esc(dh ? dh.name : L('none', 'নেই')) + ' · ' + hs.length : L('No header yet', 'এখনো কোনো হেডার নেই'), 'qsHdr')}
      ${row('receipt', L('Document settings', 'ডকুমেন্ট সেটিংস'), L('Numbering, VAT, page, terms', 'নম্বর, ভ্যাট, পেজ, শর্তাবলী'), 'qsDoc')}
      ${row('building', L('Company & branding', 'কোম্পানি ও ব্র্যান্ডিং'), esc(MW.sys.company.name || ''), 'qsBrand')}
      ${row('user', L('My profile & picture', 'আমার প্রোফাইল ও ছবি'), esc(MW.profile.full_name || ''), 'qsProf')}
    </div>
    <div class="qs-grp">${row('gear', L('All system settings', 'সব সিস্টেম সেটিংস'), '', 'qsAll')}</div></div>` });
  const go = (h) => () => { s.close(); MW.nav(h); };
  s.$('#qsLang').onclick = () => { s.close(); setLang(MW.lang === 'bn' ? 'en' : 'bn'); refreshDT(); renderShell(); route(); };
  s.$('#qsTheme').onclick = () => { toggleTheme(); s.close(); quickSettings(); };
  s.$('#qsColor').onclick = (e) => { if (e.target.id !== 'qsAcc') s.$('#qsAcc').click(); };
  s.$('#qsAcc').oninput = (e) => { LS.set('accent', e.target.value); applyTheme(); };
  s.$('#qsHdr').onclick = go('#/app/docs/headers'); s.$('#qsDoc').onclick = go('#/app/docs/settings');
  s.$('#qsBrand').onclick = go('#/settings/branding'); s.$('#qsProf').onclick = go('#/settings/profile'); s.$('#qsAll').onclick = go('#/settings');
}
/* ⋮ — বাড়তি অপশন */
function mainMenu() {
  menu([
    { icon: 'search', label: L('Search everything', 'সব জায়গায় খুঁজুন'), run: globalSearch },
    { icon: 'plus', label: L('Create new…', 'নতুন তৈরি…'), run: quickNew },
    '-',
    { icon: 'user', label: L('My profile', 'আমার প্রোফাইল'), run: () => MW.nav('#/settings/profile') },
    { icon: 'users', label: L('Users & approval', 'ইউজার ও অনুমোদন'), run: () => MW.nav('#/settings/users') },
    { icon: 'db', label: L('Backup & data', 'ব্যাকআপ ও ডাটা'), run: () => MW.nav('#/settings/data') },
    { icon: 'cloud', label: L('Database connection', 'ডাটাবেস সংযোগ'), run: () => MW.nav('#/settings/connection') },
    { icon: 'grid', label: L('Extra links / apps', 'বাড়তি লিংক / অ্যাপ'), run: () => MW.nav('#/settings/apps') },
    { icon: 'info', label: L('About & install app', 'অ্যাপ সম্পর্কে ও ইনস্টল'), run: () => MW.nav('#/settings/about') },
    '-',
    MW.mode === 'cloud' ? { icon: 'logout', label: L('Sign out', 'লগআউট'), danger: true, run: () => Auth.signOut() } : null
  ], MW.profile.full_name || MW.sys.appName || '');
}

/* সব অ্যাপে খোঁজা */
async function globalSearch() {
  const s = sheet({ title: L('Search everything', 'সব জায়গায় খুঁজুন'), wide: true, body: `<div class="searchbox">${ic('search')}<input class="inp" id="gq" placeholder="${L('Number, title, company, project…', 'নম্বর, বিষয়, কোম্পানি, প্রজেক্ট…')}" autocomplete="off"></div><div id="gres" class="glist"></div>` });
  const inp = s.$('#gq'); setTimeout(() => inp.focus(), 100);
  let all = [];
  try { for (const a of APPS) { const rows = await DB.list(a.key); rows.forEach(r => all.push(Object.assign({ _app: a }, r))); } } catch (e) { s.$('#gres').innerHTML = `<p class="muted">${esc(errMsg(e))}</p>`; }
  const draw = () => {
    const q = inp.value.trim().toLowerCase();
    const res = (q ? all.filter(r => [r.ref_no, r.title, r.folder, r.subfolder].join(' ').toLowerCase().includes(q)) : all.filter(r => r.kind !== 'entry')).filter(r => r.kind !== 'entry').slice(0, 60);
    s.$('#gres').innerHTML = res.length ? res.map(r => `<a class="gitem" href="#/app/${r.app}/${r.kind === 'project' ? 'p/' : 'doc/'}${r.id}">${r.kind === 'project' ? appIcon({ color: '#059669', icon: 'briefcase' }, 34) : appIcon((t => ({ color: t[2], icon: t[1] }))(DT.find(t => t[0] === ((r.data && r.data.dtype) || 'letter')) || DT[4]), 34)}<div><b>${esc(r.title || r.ref_no || '—')}</b><small>${esc([r.ref_no, r.folder, r.subfolder].filter(Boolean).join(' · '))}</small></div><span class="muted small">${fmtDate(r.doc_date || r.updated_at)}</span></a>`).join('') : `<p class="muted center">${L('Nothing found', 'কিছু পাওয়া যায়নি')}</p>`;
    s.$$('.gitem').forEach(a => a.onclick = () => s.close());
  };
  inp.oninput = draw; draw();
}

/* =====================================================================
 *  ROUTER   #/ , #/apps , #/app/<key>/... , #/settings/<section>
 * ===================================================================== */
async function route() {
  const h = (location.hash || '#/').slice(1);
  const parts = h.split('/').filter(Boolean);
  renderSide(); renderBnav();
  setTop({ title: '', sub: '', back: null, actions: '', gear: null, more: null });
  if (current && current.unmount) { try { current.unmount(); } catch (e) { } }
  current = null;
  const v = view(); v.className = ''; v.scrollTop = 0; window.scrollTo(0, 0);
  if (!parts.length) return home();
  if (parts[0] === 'apps') return appsPage();
  if (parts[0] === 'settings') return loadModule('settings', v, { params: parts.slice(1), key: 'settings' });
  if (parts[0] === 'app') {
    const a = appList({ all: true }).find(x => x.key === parts[1]);
    if (!a) { v.innerHTML = `<div class="empty">${L('App not found', 'অ্যাপ পাওয়া যায়নি')}</div>`; return; }
    return loadModule(a.module, v, { app: a, params: parts.slice(2), key: a.key });
  }
  home();
}
MW.route = route;

async function loadModule(name, el, ctx) {
  el.innerHTML = '<div class="pad"><div class="skel"></div><div class="skel"></div><div class="skel short"></div></div>';
  try {
    if (!modules[name]) modules[name] = await import(`./apps/${name}.js?v=${window.MW_VERSION || 1}`);
    const token = {}; current = token;
    const api = Object.assign({}, ctx, { el, setTop, go: (p) => { MW.nav(p); } });
    const r = await modules[name].mount(el, api);
    if (current === token) current = Object.assign(token, { key: ctx.key, unmount: r && r.unmount });
  } catch (e) { console.error(e); el.innerHTML = `<div class="empty">${ic('info')}<b>${L('Could not open', 'খোলা যায়নি')}</b><p>${esc(errMsg(e))}</p><button class="btn" onclick="location.reload()">${L('Reload', 'রিলোড')}</button></div>`; }
}

/** টপ বার: title, sub, back (hash), actions (html) */
export function setTop({ title, sub, back, actions, onActions, gear, more } = {}) {
  const t = $('#tTitle'); if (!t) return;
  const g = $('#tGear'), m = $('#tMore');
  if (g && gear !== undefined) g.onclick = () => (gear || quickSettings)();
  if (m && more !== undefined) m.onclick = () => (more || mainMenu)();
  if (title !== undefined) { t.textContent = title || MW.sys.appName || 'My Workspace'; document.title = (title ? title + ' · ' : '') + (MW.sys.appName || 'My Workspace'); }
  if (sub !== undefined) $('#tSub').textContent = sub || '';
  if (back !== undefined) { const b = $('#tBack'); b.hidden = !back; $('#tBrand').hidden = !!back; b.onclick = () => { if (typeof back === 'function') back(); else MW.nav(back); }; $('#top').classList.toggle('sub', !!back); }
  if (actions !== undefined) { $('#tActs').innerHTML = actions || ''; onActions && onActions($('#tActs')); }
}
MW.setTop = setTop;

/* =====================================================================
 *  HOME PAGE
 * ===================================================================== */
async function home() {
  const v = view(); const sys = MW.sys; const p = MW.profile;
  setTop({ title: sys.appName || 'My Workspace', sub: sys.company.name || '' });
  const hr = new Date().getHours();
  const greet = hr < 12 ? L('Good morning', 'শুভ সকাল') : hr < 17 ? L('Good afternoon', 'শুভ অপরাহ্ন') : L('Good evening', 'শুভ সন্ধ্যা');
  const links = appList().filter(a => a.link);
  v.innerHTML = `<div class="home">
    ${sys.showGreeting !== false ? `<section class="hero">
      <div class="hero-l">${avatar(p, 56)}<div><small>${greet}${p.full_name ? ',' : ''}</small><h1>${esc(p.full_name || L('Welcome', 'স্বাগতম'))}</h1><p>${esc(sys.tagline || '')}</p></div></div>
      <div class="hero-r">${brandMark(54)}<div><b>${esc(sys.company.name || '')}</b><small>${esc(sys.company.slogan || '')}</small></div></div>
    </section>` : ''}
    <div class="sec-h"><h2>${L('Create new', 'নতুন তৈরি করুন')}</h2><a class="btn sm ghost" href="#/app/docs">${L('All documents', 'সব ডকুমেন্ট')} ${ic('next')}</a></div>
    <div class="typegrid home-types">${DT.map(t => `<a class="tcard" href="#/app/docs/new/${t[0]}" style="--c:${t[2]}">${appIcon({ color: t[2], icon: t[1] }, 46)}<b>${esc(t[3])}</b><small class="cnt" data-cnt="${t[0]}"></small></a>`).join('')}
      <a class="tcard" href="#/app/projects" style="--c:#059669">${appIcon({ color: '#059669', icon: 'briefcase' }, 46)}<b>${L('Projects & accounts', 'প্রজেক্ট ও হিসাব')}</b><small class="cnt" data-cnt="projects"></small></a></div>
    <div class="stats home-stats" id="hStats"></div>
    ${links.length ? `<div class="sec-h"><h2>${L('Links', 'লিংক')}</h2></div><div class="apps list">${links.map(a => `<a class="app-tile" href="${esc(a.link)}" target="_blank" rel="noopener">${appIcon(a, 42)}<div class="at-t"><b>${esc(a.name)}</b><small>${esc(a.desc || '')}</small></div></a>`).join('')}</div>` : ''}
    <div class="sec-h"><h2>${L('Recent', 'সাম্প্রতিক')}</h2></div>
    <div id="recent" class="recent"><div class="skel"></div><div class="skel"></div></div>
  </div>`;
  try {
    const docs = (await DB.list('docs')).filter(r => r.kind === 'doc');
    const projs = (await DB.list('projects')).filter(r => r.kind === 'project');
    const cnt = {}; docs.forEach(d => { const t = (d.data && d.data.dtype) || 'letter'; cnt[t] = (cnt[t] || 0) + 1; }); cnt.projects = projs.length;
    Object.entries(cnt).forEach(([k, n]) => { const c = $(`[data-cnt="${k}"]`, v); if (c) c.textContent = n + ' ' + L('saved', 'টি'); });
    const m = new Date().toISOString().slice(0, 7); const dm = docs.filter(d => (d.doc_date || '').startsWith(m));
    const sum = (t) => dm.filter(d => ((d.data && d.data.dtype) || 'letter') === t).reduce((s, d) => s + (+d.amount || 0), 0);
    const H = $('#hStats', v); if (H) H.innerHTML = `<div class="stat"><small>${L('Documents this month', 'এই মাসের ডকুমেন্ট')}</small><b>${dm.length}</b></div><div class="stat"><small>${L('Quoted this month', 'এই মাসে কোটেশন')}</small><b>${money(sum('quotation'))}</b></div><div class="stat"><small>${L('Billed this month', 'এই মাসে বিল')}</small><b>${money(sum('bill'))}</b></div><div class="stat"><small>${L('Running projects', 'চলমান প্রজেক্ট')}</small><b>${projs.filter(x => x.status !== 'completed').length}</b></div>`;
    const ti = Object.fromEntries(DT.map(t => [t[0], t]));
    const rec = [...docs.map(r => Object.assign({ _t: ti[(r.data && r.data.dtype) || 'letter'] || ti.letter }, r)), ...projs.map(r => Object.assign({ _t: ['projects', 'briefcase', '#059669', L('Project', 'প্রজেক্ট')] }, r))]
      .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
    const R = $('#recent', v); if (!R) return;
    R.innerHTML = rec.length ? rec.slice(0, 10).map(r => `<a class="ritem" href="#/app/${r.app}/${r.kind === 'project' ? 'p' : 'doc'}/${r.id}">${appIcon({ color: r._t[2], icon: r._t[1] }, 38)}<div class="ri-t"><b>${esc(r.title || r.ref_no || '—')}</b><small>${esc([r._t[3], r.ref_no, r.folder].filter(Boolean).join(' · '))}</small></div><div class="ri-r">${r.amount ? `<b>${money(r.amount)}</b>` : ''}<small>${fmtDate(r.updated_at)}</small></div></a>`).join('') : `<div class="empty sm">${ic('file')}<p>${L('Nothing yet. Tap a type above to create your first document.', 'এখনো কিছু নেই। উপরের যেকোনো টাইপে চাপ দিয়ে প্রথম ডকুমেন্ট তৈরি করুন।')}</p></div>`;
  } catch (e) { const R = $('#recent', v); if (R) R.innerHTML = `<div class="empty sm"><p>${esc(errMsg(e))}</p></div>`; }
}

function appsPage() { MW.nav('#/'); }

if (LS.get('forceLocal', false) && window.MW_CONFIG && !LS.get('conn', null)) { window.MW_CONFIG.SUPABASE_URL = ''; }
boot().catch(e => { console.error(e); showFatal(errMsg(e)); });
