/* =====================================================================
 *  My Workspace — হোম পেজ (SCS Management পোর্টালের মতো ডিজাইন)
 *  লগইন শুধু ইমেইলে: পাসওয়ার্ড, ইমেইল কোড, অ্যাকাউন্ট খোলা, পাসওয়ার্ড রিসেট।
 *  সেটিংস / ইউজার / প্রোফাইল / সংযোগ: app.html#/settings
 * ===================================================================== */
import { MW, initBackend, Auth, loadProfile, loadSettings, getSetting, LS, esc, L, setLang } from './core.js';

const $ = (id) => document.getElementById(id);
const VIEWS = ['vLoading', 'vAuth', 'vPending', 'vHome'];
const show = (v) => VIEWS.forEach(x => $(x).classList.toggle('hidden', x !== v));
let tt = null;
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.remove('hidden'); clearTimeout(tt); tt = setTimeout(() => e.classList.add('hidden'), 3200); }
function msg(text, type) { $('authMsg').innerHTML = text ? `<div class="msg ${type || 'info'}">${esc(text)}</div>` : ''; }
function i18n() { document.querySelectorAll('[data-t]').forEach(e => { const [en, bn] = e.getAttribute('data-t').split('|'); e.textContent = L(en, bn); }); document.documentElement.lang = MW.lang; }
function errText(e) {
  const m = String((e && (e.message || e.error_description)) || e || '');
  if (/invalid login credentials/i.test(m)) return L('Wrong email or password.', 'ইমেইল বা পাসওয়ার্ড ভুল।');
  if (/email not confirmed/i.test(m)) return L('Email not verified yet. Log in with an email code, or create the account again to get a new code.', 'ইমেইল এখনো যাচাই হয়নি। ইমেইল কোড দিয়ে লগইন করুন।');
  if (/expired|invalid.*(otp|token)|token.*(expired|invalid)/i.test(m)) return L('The code is wrong or expired. Send a new code.', 'কোড ভুল বা মেয়াদ শেষ। নতুন কোড নিন।');
  if (/signups? not allowed|user not found|no user/i.test(m)) return L('No account with this email. Create an account first.', 'এই ইমেইলে কোনো অ্যাকাউন্ট নেই। আগে অ্যাকাউন্ট খুলুন।');
  if (/already registered|already exists/i.test(m)) return L('This email already has an account. Log in instead.', 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে। লগইন করুন।');
  if (/rate limit|too many|security purposes/i.test(m)) return L('Too many tries. Wait a minute and try again.', 'অনেকবার চেষ্টা হয়েছে। এক মিনিট পরে আবার চেষ্টা করুন।');
  if (/smtp|sending.*email|error sending/i.test(m)) return L('The email could not be sent. Check the SMTP settings in Supabase.', 'ইমেইল পাঠানো যায়নি। Supabase এর SMTP সেটিং দেখুন।');
  return m || L('Something went wrong.', 'কিছু একটা সমস্যা হয়েছে।');
}
function busy(form, on) { form.querySelectorAll('button').forEach(b => { b.disabled = on; }); }

/* ---------------- উপরের বার ---------------- */
const IC = {
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>'
};
function avatarSrc() { return (MW.profile && MW.profile.avatar_url) || './assets/img/icon-192.png'; }
function topBar(loggedIn) {
  const lang = `<button type="button" class="chip" id="tLang">${MW.lang === 'bn' ? 'EN' : 'বাং'}</button>`;
  const calc = loggedIn ? '' : `<a class="chip" href="./apps/calculator/" title="${L('Calculator — no login needed', 'ক্যালকুলেটর — লগইন লাগে না')}">🧮 ${L('Calculator', 'ক্যালকুলেটর')}</a>`;
  $('topAct').innerHTML = calc + lang + (loggedIn ? `${isAdm() ? `<a class="chip" href="./app.html#/settings" title="${L('Settings', 'সেটিংস')}">${IC.gear}</a>` : ''}<button type="button" class="chip" id="tMenu" title="${L('Menu', 'মেনু')}"><img class="av-s" src="${esc(avatarSrc())}" alt="">${IC.more}</button>` : '');
  $('tLang').onclick = () => { setLang(MW.lang === 'bn' ? 'en' : 'bn'); location.reload(); };
  if (loggedIn) $('tMenu').onclick = (e) => { e.stopPropagation(); menu(); };
}
const isAdm = () => !!MW.profile && (MW.profile.role === 'admin' || MW.mode === 'local');
/** সুপার অ্যাডমিন সব অ্যাপ দেখে; সাধারণ ইউজার শুধু যা তাকে দেওয়া হয়েছে */
const canApp = (k) => isAdm() || (!!MW.profile && Array.isArray(MW.profile.apps) && MW.profile.apps.includes(k));
function menu() {
  const old = document.querySelector('.mwmenu'); if (old) { old.remove(); return; }
  const admin = MW.profile && (MW.profile.role === 'admin' || MW.mode === 'local');
  const m = document.createElement('div'); m.className = 'mwmenu';
  m.innerHTML = `<div class="who"><b>${esc(MW.profile.full_name || L('My profile', 'আমার প্রোফাইল'))}</b>${esc(MW.mode === 'local' ? L('Local mode', 'লোকাল মোড') : (MW.profile.email || ''))}${admin ? ' · ' + L('Super admin', 'সুপার অ্যাডমিন') : ''}</div>
    <a href="./app.html#/settings/profile">👤 ${L('My profile & picture', 'আমার প্রোফাইল ও ছবি')}</a>
    ${admin ? `<a href="./app.html#/settings/users">👥 ${L('Users & permissions', 'ইউজার ও অনুমতি')}</a>` : ''}
    ${admin ? `<a href="./app.html#/settings/connection">🔌 ${L('Database connection', 'ডাটাবেস সংযোগ')}</a>
    <a href="./app.html#/settings">⚙️ ${L('All settings', 'সব সেটিংস')}</a>` : ''}
    ${MW.mode === 'cloud' ? `<button type="button" class="danger" data-logout>⎋ ${L('Log out', 'লগআউট')}</button>` : ''}`;
  document.body.appendChild(m);
  const close = (e) => { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', close); } };
  setTimeout(() => document.addEventListener('click', close), 0);
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-logout]')) { e.preventDefault(); MW.sb.auth.signOut().finally(() => location.replace('./')); } });

/* ---------------- হোম ---------------- */
function appsList() {
  const sys = getSetting('system', {}) || {};
  const ov = sys.apps || {};
  const own = (window.MW_APPS || []).filter(a => !(ov[a.key] && ov[a.key].hidden) && canApp(a.key)).map(a => ({ key: a.key,
    name: (ov[a.key] && ov[a.key].name) || (MW.lang === 'bn' && a.name_bn ? a.name_bn : a.name),
    desc: MW.lang === 'bn' && a.desc_bn ? a.desc_bn : a.desc, color: (ov[a.key] && ov[a.key].color) || a.color, icon: (ov[a.key] && ov[a.key].emoji) || a.icon, href: a.path, ext: /^https?:/i.test(a.path || '')
  }));
  const links = (sys.links || []).filter(l => !l.hidden && l.url && canApp('link:' + l.id)).map(l => ({ key: 'link:' + l.id, name: l.name, desc: String(l.url).replace(/^https?:\/\//, '').slice(0, 40), color: l.color || '#475569', icon: l.emoji || '🔗', href: l.url, ext: true }));
  return own.concat(links);
}
let clockT = null;
function tickClock() {
  const tz = (window.MW_CONFIG && MW_CONFIG.TIMEZONE) || 'Asia/Dhaka';
  const draw = () => {
    const d = new Date(), loc = MW.lang === 'bn' ? 'bn-BD' : 'en-GB';
    const t = document.querySelector('[data-ck="t"]'), s = document.querySelector('[data-ck="d"]');
    if (t) t.textContent = new Intl.DateTimeFormat(loc, { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(d);
    if (s) s.textContent = new Intl.DateTimeFormat(loc, { timeZone: tz, weekday: 'short' }).format(d);
  };
  draw(); clearInterval(clockT); clockT = setInterval(draw, 20000);
}
function renderHome() {
  const p = MW.profile || {}, h = new Date().getHours();
  const greet = h < 12 ? L('Good morning', 'শুভ সকাল') : h < 17 ? L('Good afternoon', 'শুভ অপরাহ্ন') : L('Good evening', 'শুভ সন্ধ্যা');
  const first = String(p.full_name || '').trim().split(/\s+/)[0];
  $('hello').textContent = greet + (first ? ', ' + first : '');
  $('hDate').textContent = new Intl.DateTimeFormat(MW.lang === 'bn' ? 'bn-BD' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  $('hAvatar').src = avatarSrc();
  const apps = appsList(), admin = p.role === 'admin' || MW.mode === 'local';
  $('hStats').innerHTML = `<span>🧩 ${apps.length} ${L('apps', 'টি অ্যাপ')}</span>` + (MW.mode === 'local' ? `<span>💻 ${L('Local mode', 'লোকাল মোড')}</span>` : admin ? '<span>★ Super Admin</span>' : `<span>👤 ${L('User', 'ইউজার')}</span>`);
  const cnt = $('appCount'); if (cnt) cnt.textContent = apps.length ? String(apps.length) : '';
  $('appGrid').innerHTML = apps.map(a => `<a class="mwt" style="--c:${esc(a.color)}" href="${esc(a.href)}"${a.ext ? ' target="_blank" rel="noopener"' : ''}>
      <span class="mwt-ic">${esc(a.icon)}</span><span class="mwt-bd"><b>${esc(a.name)}</b><small>${esc(a.desc || '')}</small></span><span class="mwt-ft"><span class="mwt-open">${a.ext ? L('Open link', 'লিংক খুলুন') : L('Open', 'খুলুন')}</span><span class="mwt-go">${a.ext ? '↗' : '→'}</span></span></a>`).join('') +
    (!apps.length ? `<div class="card" style="grid-column:1/-1;padding:22px;text-align:center"><b>${L('No app has been given to you yet.', 'আপনাকে এখনো কোনো অ্যাপ দেওয়া হয়নি।')}</b><p style="margin:6px 0 0;opacity:.75">${L('Ask the super admin to give you access.', 'সুপার অ্যাডমিনকে অ্যাপের অনুমতি দিতে বলুন।')}</p></div>` : '');
  if (MW.mode === 'local') { const n = $('localNote'); n.classList.remove('hidden'); n.innerHTML = `${L('Local mode: data stays only in this browser.', 'লোকাল মোড: ডাটা শুধু এই ব্রাউজারে থাকছে।')} <a href="./app.html#/settings/connection">${L('Connect Supabase', 'Supabase যুক্ত করুন')}</a>`; }
  tickClock();
  show('vHome');
}

/* ---------------- লগইন ---------------- */
const FORMS = ['fLogin', 'fOtp', 'fSignup', 'fForgot', 'fCode'];
const CODE = { email: '', type: 'email' };
function go(name) {
  const f = { login: 'fLogin', otp: 'fOtp', signup: 'fSignup', forgot: 'fForgot', code: 'fCode' }[name];
  FORMS.forEach(x => $(x).classList.toggle('hidden', x !== f));
  document.querySelectorAll('#authTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  $('authTabs').classList.toggle('hidden', !(name === 'login' || name === 'signup'));
  msg('');
}
function toCode(email, type) {
  CODE.email = email; CODE.type = type; go('code');
  $('codeInfo').textContent = L('We sent a 6-digit code to ', 'কোড পাঠানো হয়েছে: ') + email + L('. Check spam too.', '। স্প্যাম ফোল্ডারও দেখুন।');
  $('cdPassBox').classList.toggle('hidden', type !== 'recovery');
  $('cdPass').required = $('cdPass2').required = type === 'recovery';
  $('cdCode').value = ''; setTimeout(() => $('cdCode').focus(), 50);
}
function bindAuth() {
  document.querySelectorAll('#authTabs [data-tab]').forEach(b => b.onclick = () => go(b.dataset.tab));
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  const run = (id, fn) => { $(id).onsubmit = async (e) => { e.preventDefault(); const f = $(id); busy(f, true); msg(''); try { await fn(); } catch (er) { msg(errText(er), 'bad'); } busy(f, false); }; };
  run('fLogin', async () => { await Auth.signIn($('liEmail').value.trim(), $('liPass').value); await start(); });
  run('fOtp', async () => { const em = $('otEmail').value.trim(); await Auth.sendCode(em); toCode(em, 'email'); });
  run('fSignup', async () => {
    if ($('suPass').value !== $('suPass2').value) throw new Error(L('The two passwords do not match.', 'দুটো পাসওয়ার্ড মিলছে না।'));
    const em = $('suEmail').value.trim();
    const r = await Auth.signUp(em, $('suPass').value, $('suName').value.trim(), '');
    if (r && r.session) return start();
    toCode(em, 'signup');
  });
  run('fForgot', async () => { const em = $('fgEmail').value.trim(); await Auth.reset(em); toCode(em, 'recovery'); });
  run('fCode', async () => {
    if (CODE.type === 'recovery' && $('cdPass').value !== $('cdPass2').value) throw new Error(L('The two passwords do not match.', 'দুটো পাসওয়ার্ড মিলছে না।'));
    await Auth.verifyCode(CODE.email, $('cdCode').value, CODE.type);
    if (CODE.type === 'recovery') { await Auth.setPassword($('cdPass').value); toast(L('New password saved', 'নতুন পাসওয়ার্ড সেভ হয়েছে')); }
    await start();
  });
  $('resend').onclick = async () => {
    try {
      if (CODE.type === 'signup') await Auth.resendSignup(CODE.email); else if (CODE.type === 'recovery') await Auth.reset(CODE.email); else await Auth.sendCode(CODE.email);
      msg(L('A new code was sent.', 'নতুন কোড পাঠানো হয়েছে।'), 'ok');
    } catch (er) { msg(errText(er), 'bad'); }
  };
}

/* ---------------- চালু ---------------- */
let live = null;
async function start() {
  show('vLoading');
  if (MW.mode === 'cloud') {
    const { data } = await MW.sb.auth.getSession();
    if (!data || !data.session) { topBar(false); go('login'); show('vAuth'); return; }
    MW.user = data.session.user;
  }
  await loadProfile();
  await loadSettings().catch(() => {});
  topBar(true);
  if (MW.mode === 'cloud' && MW.profile.status !== 'active') {
    const off = MW.profile.status === 'disabled';
    $('pendTitle').textContent = off ? L('Account disabled', 'অ্যাকাউন্ট বন্ধ') : L('Waiting for approval', 'অনুমোদনের অপেক্ষায়');
    $('pendText').textContent = off ? L('A super admin has turned this account off.', 'একজন সুপার অ্যাডমিন এই অ্যাকাউন্ট বন্ধ রেখেছেন।') : L('Your account is ready. It opens as soon as a super admin approves it.', 'আপনার অ্যাকাউন্ট তৈরি হয়েছে। সুপার অ্যাডমিন অনুমোদন দিলেই খুলে যাবে।');
    $('pendWho').textContent = MW.profile.email || MW.user.email || '';
    show('vPending');
  } else renderHome();
  // লাইভ: নিজের অনুমতি বা হোমের অ্যাপ/লিংক অন্য ডিভাইস থেকে বদলালে সাথে সাথে
  if (MW.mode === 'cloud' && !live) {
    try {
      live = MW.sb.channel('mw-home-' + Math.random().toString(36).slice(2, 8))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'mw_profiles', filter: 'id=eq.' + MW.user.id }, (x) => { const n = x.new || {}; if (n.status !== MW.profile.status || n.role !== MW.profile.role || String(n.apps || '') !== String(MW.profile.apps || '')) location.reload(); })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'mw_settings' }, async () => { await loadSettings().catch(() => {}); if (!$('vHome').classList.contains('hidden')) renderHome(); })
        .subscribe();
    } catch (e) { /* লাইভ না চললেও হোম চলে */ }
  }
}

(async function boot() {
  i18n(); bindAuth();
  try {
    await initBackend();
    if (MW.mode === 'cloud') MW.sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') location.replace('./'); });
    await start();
  } catch (e) {
    console.error(e); topBar(false); show('vAuth'); go('login'); msg(errText(e), 'bad');
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
  // ক্যালকুলেটর লগইন ছাড়াই অফলাইনে চলার জন্য: হোম একবার খুললেই ওটার ফাইল ফোনে নেমে যায়
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./apps/calculator/sw.js', { scope: './apps/calculator/' }).catch(() => {});
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./apps/notes/sw.js', { scope: './apps/notes/' }).catch(() => {});
})();
