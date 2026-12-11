/* =====================================================================
 *  My Workspace — অ্যাপ শেল: লগইন, হোম পেজ, নেভিগেশন, রাউটার
 * ===================================================================== */
import { MW, $, $$, esc, ic, L, toast, errMsg, sheet, menu, initBackend, Auth, loadProfile, loadSettings, applyTheme, setLang, startRealtime, flushOutbox, updateNetBadge, DB, onData, avatar, fmtDate, money, isAdmin, canApp, connConfig, LS, getSetting } from './core.js';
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
  return list.filter(a => all || (!a.hidden && canApp(a.key))).sort((a, b) => a.order - b.order);
}
MW.appList = appList;
/** অ্যাপ টাইলের ঠিকানা: আলাদা পেজ (href), বাইরের লিংক (link) অথবা ভেতরের অংশ (#/app/key) */
export const appHref = (a) => a.link || a.href || ('#/app/' + a.key);
MW.appHref = appHref;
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
    if (!s) { location.replace('./'); return; }   // লগইন হয় হোম পেজে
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
      <button class="btn block ghost" type="button" data-m="otp">${ic('send')} ${L('Sign in with an email code', 'ইমেইলে কোড নিয়ে লগইন')}</button>
      <div class="auth-links"><a href="#" data-m="forgot">${L('Forgot password?', 'পাসওয়ার্ড ভুলে গেছেন?')}</a><a href="#" data-m="signup">${L('Create account', 'নতুন অ্যাকাউন্ট')}</a></div>`,
    otp: `<h2>${L('Sign in with code', 'কোড দিয়ে লগইন')}</h2><p class="muted">${L('We will email you a login code.', 'আপনার ইমেইলে একটা লগইন কোড যাবে।')}</p>
      <label class="fld"><span>${L('Email', 'ইমেইল')}</span><input class="inp" name="email" type="email" autocomplete="email" required value="${esc(MW._authEmail || '')}"></label>
      <button class="btn pri block" type="submit">${L('Send code', 'কোড পাঠান')}</button>
      <div class="auth-links"><a href="#" data-m="login">${L('Sign in with password', 'পাসওয়ার্ড দিয়ে লগইন')}</a></div>`,
    code: `<h2>${L('Enter the code', 'কোডটা দিন')}</h2><p class="muted">${L('Code sent to', 'কোড পাঠানো হয়েছে')}: <b>${esc(MW._authEmail || '')}</b>. ${L('Check inbox and spam.', 'ইনবক্স ও স্প্যাম দেখুন।')}</p>
      <label class="fld"><span>${L('Code', 'কোড')}</span><input class="inp otp" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" required></label>
      ${MW._authType === 'recovery' ? `<label class="fld"><span>${L('New password', 'নতুন পাসওয়ার্ড')}</span><input class="inp" name="pw" type="password" minlength="6" autocomplete="new-password" required></label>` : ''}
      <button class="btn pri block" type="submit">${MW._authType === 'recovery' ? L('Save password & sign in', 'পাসওয়ার্ড সেভ করে লগইন') : L('Verify & continue', 'যাচাই করে ঢুকুন')}</button>
      <div class="auth-links"><a href="#" id="reCode">${L('Send again', 'আবার পাঠান')}</a><a href="#" data-m="login">${L('Back to sign in', 'লগইনে ফিরুন')}</a></div>`,
    signup: `<h2>${L('Create account', 'নতুন অ্যাকাউন্ট')}</h2>
      <label class="fld"><span>${L('Full name', 'পূর্ণ নাম')}</span><input class="inp" name="name" required></label>
      <label class="fld"><span>${L('Mobile', 'মোবাইল')}</span><input class="inp" name="phone" type="tel" inputmode="tel"></label>
      <label class="fld"><span>${L('Email', 'ইমেইল')}</span><input class="inp" name="email" type="email" autocomplete="email" required></label>
      <label class="fld"><span>${L('Password (min 6)', 'পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)')}</span><input class="inp" name="pw" type="password" minlength="6" autocomplete="new-password" required></label>
      <button class="btn pri block" type="submit">${L('Create account', 'অ্যাকাউন্ট খুলুন')}</button>
      <div class="auth-links"><a href="#" data-m="login">${L('Have an account? Sign in', 'অ্যাকাউন্ট আছে? লগইন')}</a></div>`,
    forgot: `<h2>${L('Reset password', 'পাসওয়ার্ড রিসেট')}</h2><p class="muted">${L('We will email you a reset code (and link).', 'ইমেইলে রিসেট কোড (ও লিংক) যাবে।')}</p>
      <label class="fld"><span>${L('Email', 'ইমেইল')}</span><input class="inp" name="email" type="email" required></label>
      <button class="btn pri block" type="submit">${L('Send code', 'কোড পাঠান')}</button>
      <div class="auth-links"><a href="#" data-m="login">${L('Back to sign in', 'লগইনে ফিরুন')}</a></div>`,
    reset: `<h2>${L('Set a new password', 'নতুন পাসওয়ার্ড দিন')}</h2>
      <label class="fld"><span>${L('New password', 'নতুন পাসওয়ার্ড')}</span><input class="inp" name="pw" type="password" minlength="6" autocomplete="new-password" required></label>
      <button class="btn pri block" type="submit">${L('Save password', 'সেভ করুন')}</button>`
  };
  document.body.className = '';
  document.body.innerHTML = `<div class="auth"><div class="auth-bg"></div><form class="auth-card" novalidate>
    <div class="auth-logo">${brandMark(64)}<div><b>${esc(appName)}</b><small>${L('All your work in one place', 'সব কাজ এক জায়গায়')}</small></div></div>
    ${forms[mode]}<p class="err" hidden></p>
    <div class="auth-foot"><button type="button" class="chip" id="aLang">${MW.lang === 'bn' ? 'English' : 'বাংলা'}</button><button type="button" class="chip" id="aConn">${ic('db')} ${L('Connection', 'সংযোগ')}</button><a class="chip" href="./apps/calculator/">${L('Calculator (no login)', 'ক্যালকুলেটর (লগইন ছাড়া)')}</a></div>
  </form></div>`;
  const f = $('.auth-card'), err = $('.err', f);
  $$('[data-m]', f).forEach(a => a.onclick = (e) => { e.preventDefault(); showAuth(a.dataset.m); });
  $('#aLang').onclick = () => { setLang(MW.lang === 'bn' ? 'en' : 'bn'); showAuth(mode); };
  $('#aConn').onclick = () => connSheet();
  const rc = $('#reCode'); if (rc) rc.onclick = async (e) => { e.preventDefault(); try { const em = MW._authEmail; if (MW._authType === 'signup') await Auth.resendSignup(em); else if (MW._authType === 'recovery') await Auth.reset(em); else await Auth.sendCode(em); toast(L('Code sent again', 'আবার কোড পাঠানো হয়েছে'), 'ok'); } catch (ex) { toast(errMsg(ex), 'er'); } };
  const ci = $('input.otp', f); if (ci) setTimeout(() => ci.focus(), 50);
  const enter = async (r) => { MW.user = (r && r.user) || (await Auth.session()).user; document.body.innerHTML = ''; await afterLogin(); };
  f.onsubmit = async (e) => {
    e.preventDefault(); err.hidden = true; const fd = Object.fromEntries(new FormData(f)); const btn = $('button[type=submit]', f); btn.disabled = true;
    try {
      if (mode === 'login') { const r = await Auth.signIn(fd.email.trim(), fd.pw); MW.user = r.user; document.body.innerHTML = ''; await afterLogin(); return; }
      if (mode === 'signup') {
        const r = await Auth.signUp(fd.email.trim(), fd.pw, fd.name.trim(), (fd.phone || '').trim());
        if (r.session) { MW.user = r.user; document.body.innerHTML = ''; await afterLogin(); return; }
        MW._authEmail = fd.email.trim(); MW._authType = 'signup'; toast(L('Verification code sent to your email', 'ইমেইলে যাচাইয়ের কোড পাঠানো হয়েছে'), 'ok'); return showAuth('code');
      }
      if (mode === 'otp') { MW._authEmail = fd.email.trim(); MW._authType = 'email'; await Auth.sendCode(MW._authEmail); toast(L('Code sent', 'কোড পাঠানো হয়েছে'), 'ok'); return showAuth('code'); }
      if (mode === 'code') {
        const r = await Auth.verifyCode(MW._authEmail, fd.code, MW._authType || 'email');
        if (MW._authType === 'recovery') { await Auth.setPassword(fd.pw); toast(L('Password changed', 'পাসওয়ার্ড বদলানো হয়েছে'), 'ok'); }
        MW._authType = ''; return enter(r);
      }
      if (mode === 'forgot') { MW._authEmail = fd.email.trim(); MW._authType = 'recovery'; await Auth.reset(MW._authEmail); toast(L('Reset code sent', 'রিসেট কোড পাঠানো হয়েছে'), 'ok'); return showAuth('code'); }
      if (mode === 'reset') { await Auth.setPassword(fd.pw); toast(L('Password changed', 'পাসওয়ার্ড বদলানো হয়েছে'), 'ok'); MW.nav('#/'); const s = await Auth.session(); MW.user = s.user; document.body.innerHTML = ''; await afterLogin(); return; }
    } catch (ex) { const m = ex.message || ''; err.textContent = /Invalid login/i.test(m) ? L('Wrong email or password', 'ইমেইল বা পাসওয়ার্ড ভুল') : /expired|invalid.*(otp|token)|token.*(expired|invalid)/i.test(m) ? L('Wrong or expired code. Send again.', 'কোড ভুল বা মেয়াদ শেষ। আবার পাঠান।') : /Signups not allowed|user not found/i.test(m) ? L('No account with this email. Create an account first.', 'এই ইমেইলে অ্যাকাউন্ট নেই। আগে অ্যাকাউন্ট খুলুন।') : /Email not confirmed/i.test(m) ? L('Email not verified yet — sign in with an email code to verify.', 'ইমেইল এখনো যাচাই হয়নি — “ইমেইলে কোড নিয়ে লগইন” দিয়ে যাচাই করুন।') : /rate limit|security purposes/i.test(m) ? L('Too many requests. Wait a minute and try again.', 'অনেকবার চেষ্টা হয়েছে। এক মিনিট পর আবার চেষ্টা করুন।') : errMsg(ex); err.hidden = false; }
    btn.disabled = false;
  };
}

let _homeT = null; function homeLater() { clearTimeout(_homeT); _homeT = setTimeout(() => { if (!current && ['#/', '#', ''].includes(location.hash)) home(); }, 400); }

function showPending() {
  // অনুমোদন হলে সাথে সাথে (রিফ্রেশ ছাড়াই) অ্যাপে ঢুকে যাবে
  try { startRealtime(); onData((ev) => { if (ev.type === 'profile' && MW.profile && MW.profile.status === 'active') location.reload(); }); } catch (e) { }
  document.body.innerHTML = `<div class="auth"><div class="auth-bg"></div><div class="auth-card"><div class="auth-logo">${brandMark(64)}</div>
    <h2>${L('Waiting for approval', 'অনুমোদনের অপেক্ষায়')}</h2>
    <p class="muted">${L('Your account was created. A super admin must approve it from Settings → Users. This page opens the app automatically once approved.', 'আপনার অ্যাকাউন্ট তৈরি হয়েছে। সুপার অ্যাডমিন সেটিংস → ইউজার থেকে অনুমোদন দিলে এই পেজ নিজে থেকেই অ্যাপে ঢুকে যাবে।')}</p>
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
      <a class="tbrand" href="./" id="tBrand">${brandMark(34)}</a>
      <div class="ttl"><b id="tTitle"></b><small id="tSub"></small></div>
      <div class="tacts" id="tActs"></div>
      <span id="netBadge" class="net on"></span>
      <button class="ibtn" id="tGear" aria-label="Settings" title="${L('Settings', 'সেটিংস')}">${ic('gear')}</button>
      <button class="ibtn" id="tMore" aria-label="Menu" title="${L('Menu', 'মেনু')}">${ic('more')}</button>
    </div></header>
    ${MW.mode === 'local' && !LS.get('hideLocalBanner', false) ? `<div class="localbar">${ic('info')} <span>${L('Local mode: data is saved only in this browser.', 'লোকাল মোড: ডাটা শুধু এই ব্রাউজারে সেভ হচ্ছে।')}</span> <a href="#/settings/connection">${L('Connect Supabase', 'Supabase যুক্ত করুন')}</a><button class="ibtn sm" id="hideLB">${ic('x')}</button></div>` : ''}
    <main id="view"></main>
  </div>
  <nav id="bnav"></nav>`;
  renderSide(); renderBnav(); updateNetBadge();
  const hb = $('#hideLB'); if (hb) hb.onclick = () => { LS.set('hideLocalBanner', true); $('.localbar').remove(); };
  onData((ev) => {
    if (ev.type === 'settings' && ev.key === 'system') { applyTheme(); renderSide(); if (!current) route(); }
    if (ev.type === 'profile') { if (ev.access) { toast(L('Your access was changed by a super admin', 'সুপার অ্যাডমিন আপনার অ্যাক্সেস বদলেছেন')); setTimeout(() => location.reload(), 1200); return; } renderSide(); }
    // হোম পেজ খোলা থাকলে অন্য ডিভাইসের বদল সাথে সাথে দেখাবে
    if (ev.remote && (ev.type === 'save' || ev.type === 'delete') && !current && ['#/', '#', ''].includes(location.hash)) homeLater();
  });
}
MW.renderShell = () => { renderSide(); renderBnav(); };

function renderSide() {
  const el = $('#side'); if (!el) return;
  const sys = MW.sys, h = location.hash || '#/';
  el.innerHTML = `<a class="sbrand" href="./">${brandMark(40)}<div><b>${esc(sys.appName || 'My Workspace')}</b><small>${esc(sys.company.name || '')}</small></div></a>
  <nav class="snav">
    <a href="./">${ic('home')}<span>${L('Home', 'হোম')}</span></a>
    <div class="slabel">${L('Apps', 'অ্যাপ')}</div>
    ${appList().map(a => `<a href="${esc(appHref(a))}" ${a.link ? 'target="_blank" rel="noopener"' : ''} class="${a.module && h.startsWith('#/app/' + a.key) ? 'on' : ''}">${appIcon(a, 26)}<span>${esc(a.name)}</span></a>`).join('')}
    ${isAdmin() ? `<div class="slabel">${L('Settings', 'সেটিংস')}</div>
    <a href="#/settings" class="${h.startsWith('#/settings') ? 'on' : ''}">${ic('gear')}<span>${L('System Settings', 'সিস্টেম সেটিংস')}</span></a>` : ''}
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
  el.innerHTML = it('./', 'home', L('Home', 'হোম'), false) +
    (canApp('mydoc') ? it('./apps/documents/', 'file', 'My Doc', false) : '') +
    it(isAdmin() ? '#/settings' : '#/settings/profile', isAdmin() ? 'gear' : 'user', isAdmin() ? L('Settings', 'সেটিংস') : L('My profile', 'আমার প্রোফাইল'), h.startsWith('#/settings'));
}

function profileMenu() {
  menu([
    { icon: 'user', label: L('My profile', 'আমার প্রোফাইল'), run: () => MW.nav('#/settings/profile') },
    isAdmin() ? { icon: 'gear', label: L('System Settings', 'সিস্টেম সেটিংস'), run: () => MW.nav('#/settings') } : null,
    { icon: document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon', label: L('Toggle dark mode', 'ডার্ক / লাইট মোড'), run: toggleTheme },
    { icon: 'words', label: MW.lang === 'bn' ? 'English' : 'বাংলা', run: () => { setLang(MW.lang === 'bn' ? 'en' : 'bn'); refreshDT(); renderShell(); route(); } },
    '-',
    MW.mode === 'cloud' ? { icon: 'logout', label: L('Sign out', 'লগআউট'), danger: true, run: () => Auth.signOut() } : null
  ], MW.profile.full_name || '');
}

/* নতুন কিছু তৈরি (+ বাটন) */
function quickNew() {
  const items = [{ icon: 'file', label: L('New document (quotation, bill, CV …)', 'নতুন ডকুমেন্ট (কোটেশন, বিল, সিভি …)'), run: () => { location.href = './apps/documents/?new=1'; } },
    { icon: 'briefcase', label: L('Project / expense entry', 'প্রজেক্ট / খরচের এন্ট্রি'), run: () => MW.nav('#/app/projects') }];
  menu(items, L('Create new', 'নতুন তৈরি করুন'));
}

/* ডকুমেন্ট টাইপ: [key, icon, color, name] */
const DT_RAW = [['quotation', 'receipt', '#e5007d', 'Quotation', 'কোটেশন'], ['workorder', 'clipboard', '#2563eb', 'Work Order', 'ওয়ার্ক অর্ডার'], ['bill', 'cash', '#d97706', 'Bill', 'বিল'], ['measurement', 'ruler', '#0891b2', 'Measurement', 'মেজারমেন্ট'], ['letter', 'file', '#7c3aed', 'Letter / General', 'চিঠি / সাধারণ']];
let DT = []; const refreshDT = () => { DT = DT_RAW.map(t => [t[0], t[1], t[2], L(t[3], t[4])]); }; refreshDT();

/* ⚙️ — গুরুত্বপূর্ণ সেটিংস (দ্রুত) */
function quickSettings() {
  if (!isAdmin()) { MW.nav('#/settings/profile'); return; }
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
      ${row('file', L('Documents settings', 'ডকুমেন্ট সেটিংস'), L('Headers, numbering, VAT, page, signatures — inside Documents → Admin', 'হেডার, নম্বর, ভ্যাট, পেজ, স্বাক্ষর — Documents → অ্যাডমিন'), 'qsDoc')}
      ${row('building', L('Company & branding', 'কোম্পানি ও ব্র্যান্ডিং'), esc(MW.sys.company.name || ''), 'qsBrand')}
      ${row('user', L('My profile & picture', 'আমার প্রোফাইল ও ছবি'), esc(MW.profile.full_name || ''), 'qsProf')}
    </div>
    <div class="qs-grp">${row('gear', L('All system settings', 'সব সিস্টেম সেটিংস'), '', 'qsAll')}</div></div>` });
  const go = (h) => () => { s.close(); MW.nav(h); };
  s.$('#qsLang').onclick = () => { s.close(); setLang(MW.lang === 'bn' ? 'en' : 'bn'); refreshDT(); renderShell(); route(); };
  s.$('#qsTheme').onclick = () => { toggleTheme(); s.close(); quickSettings(); };
  s.$('#qsColor').onclick = (e) => { if (e.target.id !== 'qsAcc') s.$('#qsAcc').click(); };
  s.$('#qsAcc').oninput = (e) => { LS.set('accent', e.target.value); applyTheme(); };
  s.$('#qsDoc').onclick = () => { s.close(); location.href = './apps/documents/'; };
  s.$('#qsBrand').onclick = go('#/settings/branding'); s.$('#qsProf').onclick = go('#/settings/profile'); s.$('#qsAll').onclick = go('#/settings');
}
/* ⋮ — বাড়তি অপশন */
function mainMenu() {
  menu([
    { icon: 'home', label: L('Home', 'হোম'), run: () => { location.href = './'; } },
    canApp('mydoc') ? { icon: 'file', label: 'My Doc', run: () => { location.href = './apps/documents/'; } } : null,
    '-',
    { icon: 'user', label: L('My profile', 'আমার প্রোফাইল'), run: () => MW.nav('#/settings/profile') },
    ...(isAdmin() ? [{ icon: 'users', label: L('Users & approval', 'ইউজার ও অনুমোদন'), run: () => MW.nav('#/settings/users') },
    { icon: 'db', label: L('Backup & data', 'ব্যাকআপ ও ডাটা'), run: () => MW.nav('#/settings/data') },
    { icon: 'cloud', label: L('Database connection', 'ডাটাবেস সংযোগ'), run: () => MW.nav('#/settings/connection') },
    { icon: 'grid', label: L('Extra links / apps', 'বাড়তি লিংক / অ্যাপ'), run: () => MW.nav('#/settings/apps') },
    { icon: 'info', label: L('About & install app', 'অ্যাপ সম্পর্কে ও ইনস্টল'), run: () => MW.nav('#/settings/about') }] : []),
    '-',
    MW.mode === 'cloud' ? { icon: 'logout', label: L('Sign out', 'লগআউট'), danger: true, run: () => Auth.signOut() } : null
  ], MW.profile.full_name || MW.sys.appName || '');
}

/* সব অ্যাপে খোঁজা */
async function globalSearch() {
  const s = sheet({ title: L('Search everything', 'সব জায়গায় খুঁজুন'), wide: true, body: `<div class="searchbox">${ic('search')}<input class="inp" id="gq" placeholder="${L('Number, title, company, project…', 'নম্বর, বিষয়, কোম্পানি, প্রজেক্ট…')}" autocomplete="off"></div><div id="gres" class="glist"></div>` });
  const inp = s.$('#gq'); setTimeout(() => inp.focus(), 100);
  let all = [];
  try { for (const a of APPS.filter(x => x.module)) { const rows = await DB.list(a.key); rows.forEach(r => all.push(Object.assign({ _app: a }, r))); } } catch (e) { s.$('#gres').innerHTML = `<p class="muted">${esc(errMsg(e))}</p>`; }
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
  if (!parts.length) { location.replace('./'); return; }   // হোম = index.html (পোর্টাল)
  if (parts[0] === 'apps') return appsPage();
  if (parts[0] === 'settings' && !isAdmin() && !['profile', 'appearance'].includes(parts[1])) { location.replace('#/settings/profile'); return; }
  if (parts[0] === 'settings') return loadModule('settings', v, { params: parts.slice(1), key: 'settings' });
  if (parts[0] === 'app') {
    const a = appList({ all: true }).find(x => x.key === parts[1]);
    if (!a || !canApp(a.key)) { v.innerHTML = `<div class="empty">${L('App not found', 'অ্যাপ পাওয়া যায়নি')}</div>`; return; }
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
  setTop({ title: sys.appName || 'My Workspace', sub: '' });
  const hr = new Date().getHours();
  const greet = hr < 12 ? L('Good morning', 'শুভ সকাল') : hr < 17 ? L('Good afternoon', 'শুভ অপরাহ্ন') : L('Good evening', 'শুভ সন্ধ্যা');
  const apps = appList();
  const tile = (a) => `<a class="apptile" href="${esc(appHref(a))}" ${a.link ? 'target="_blank" rel="noopener"' : ''} style="--c:${esc(a.color)}">${appIcon(a, 58)}<b>${esc(a.name)}</b><small>${esc(a.desc || '')}</small></a>`;
  v.innerHTML = `<div class="home">
    ${sys.showGreeting !== false ? `<section class="hero">
      <div class="hero-l">${avatar(p, 56)}<div><small>${greet}${p.full_name ? ',' : ''}</small><h1>${esc(p.full_name || L('Welcome', 'স্বাগতম'))}</h1><p>${esc(sys.tagline || '')}</p></div></div>
      ${sys.company.name ? `<div class="hero-r">${brandMark(54)}<div><b>${esc(sys.company.name)}</b><small>${esc(sys.company.slogan || '')}</small></div></div>` : ''}
    </section>` : ''}
    <div class="sec-h"><h2>${L('My apps', 'আমার অ্যাপ')}</h2></div>
    <div class="appgrid">${apps.map(tile).join('')}
      ${isAdmin() ? `<a class="apptile add" href="#/settings/apps">${appIcon({ color: '#94a3b8', icon: 'plus' }, 58)}<b>${L('Add app / link', 'অ্যাপ / লিংক যোগ')}</b><small>${L('Put your other apps here', 'আপনার অন্য অ্যাপগুলো এখানে রাখুন')}</small></a>` : ''}
    </div>
  </div>`;
}

function appsPage() { MW.nav('#/'); }

if (LS.get('forceLocal', false) && window.MW_CONFIG && !LS.get('conn', null)) { window.MW_CONFIG.SUPABASE_URL = ''; }
boot().catch(e => { console.error(e); showFatal(errMsg(e)); });
