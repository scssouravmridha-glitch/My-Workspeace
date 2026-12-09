/* =====================================================================
 *  My Workspace — ডকুমেন্ট ইঞ্জিনের সংযোগ (bridge)
 *  ডকুমেন্ট অ্যাপের (apps/documents/) ইঞ্জিন একটা ছোট "SCS" অবজেক্ট চায় — সেটা এখানে,
 *  My Workspace এর লগইন (Supabase Auth) আর mw_profiles দিয়ে।
 *   - Supabase সেট করা থাকলে: My Workspace এ লগইন করা অ্যাকাউন্টই এখানে চলে
 *     (লগইন না থাকলে হোম পেজে ফেরত যায়)। Super admin = ডকুমেন্টের Admin।
 *   - Supabase না থাকলে: লোকাল মোড — ডাটা এই ব্রাউজারেই থাকে।
 *  ⚠️ এখানে কোনো গোপন key নেই; শুধু config.js এর publishable key।
 * ===================================================================== */
(function () {
  'use strict';
  var ROOT = new URL('../../', location.href).href;            // My Workspace এর মূল ঠিকানা
  var BUCKET = 'mw-files';
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  var o = lsGet('mw_conn', null) || {}, c = window.MW_CONFIG || {};
  var URL_ = String(o.url || c.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  var KEY = String(o.key || c.SUPABASE_KEY || c.SUPABASE_ANON_KEY || '').trim();
  var configured = !!(URL_ && KEY && window.supabase && window.supabase.createClient);
  var lang = lsGet('mw_lang', 'bn') === 'en' ? 'en' : 'bn';
  try { if (!localStorage.getItem('scsw_lang')) localStorage.setItem('scsw_lang', lang); } catch (e) {}

  var readyResolve, readyReject;
  var SCS = window.SCS = {
    config: { SUPABASE_URL: URL_, SUPABASE_ANON_KEY: KEY, TIMEZONE: c.TIMEZONE || 'Asia/Dhaka' },
    sb: configured ? window.supabase.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }) : null,
    local: !configured,
    lang: lang, role: null, me: null, adminPin: null, logo: '', live: true, base: new URL(ROOT).pathname,
    ready: null, push: { dispatch: function () {} }, _delGuard: false
  };
  SCS.ready = new Promise(function (res, rej) { readyResolve = res; readyReject = rej; });
  SCS.ready.catch(function () {});

  SCS.t = function (en, bn) { return SCS.lang === 'bn' && bn != null ? bn : en; };
  SCS.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); };
  SCS.q = function (p) { return Promise.resolve(p).then(function (r) { if (r && r.error) throw r.error; return r ? r.data : r; }); };
  SCS.shortId = function () { return Math.random().toString(36).slice(2, 10); };
  SCS.url = function (p) { return ROOT + String(p || '').replace(/^\/+/, ''); };
  SCS.siteUrl = function () { return ROOT; };
  SCS.apiUrl = function () { return ''; };
  SCS.err = function (e) { return (e && (e.message || e.error_description)) || String(e); };
  SCS.loadScript = function (src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Load failed: ' + src)); }; document.head.appendChild(s); });
  };
  SCS.accessToken = function () {
    if (!SCS.sb) return Promise.resolve('');
    return SCS.sb.auth.getSession().then(function (r) { return (r && r.data && r.data.session && r.data.session.access_token) || ''; });
  };
  SCS.superDirect = function () { return SCS.role === 'admin' && !!SCS.adminPin; };
  /* খোলার সময়: ঘুরন্ত চাকা; কোনো ভুল হলে পরিষ্কার বার্তা (আগে পাতা খালি থাকত) */
  function startBox(html) {
    var put = function () { var el = document.querySelector('#login [data-scs-start]'); if (el) { css(); el.innerHTML = '<div class="mwb-s">' + html + '</div>'; } };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', put); else put();
  }
  SCS.startError = function (msg) {
    msg = String(msg || ''); var h;
    if (/schema cache|gas_|does not exist|PGRST20|relation/i.test(msg)) {
      h = '<h3>' + SCS.t('Database setup is not finished', 'ডাটাবেস সেটআপ বাকি আছে') + '</h3><p>' +
        SCS.t('My Doc needs its tables in Supabase. Open Supabase → SQL Editor, paste the whole file <b>supabase/schema.sql</b>, press Run, then reload this page.',
          'My Doc এর টেবিল Supabase এ এখনো তৈরি হয়নি। Supabase → <b>SQL Editor</b> খুলে <b>supabase/schema.sql</b> ফাইলের পুরো লেখা পেস্ট করে <b>Run</b> চাপুন, তারপর এই পাতা Reload করুন।') + '</p>';
    } else if (/No access|permission denied|JWT|401|403/i.test(msg)) {
      h = '<h3>' + SCS.t('No access', 'অনুমতি নেই') + '</h3><p>' + SCS.t('Sign in again from the home page.', 'হোম পেজ থেকে আবার লগইন করুন।') + '</p>';
    } else {
      h = '<h3>' + SCS.t('My Doc could not open', 'My Doc খোলা যায়নি') + '</h3><p>' + SCS.esc(msg) + '</p>';
    }
    startBox('<div class="mwb-e">⚠️</div>' + h + '<button onclick="location.reload()">' + SCS.t('Try again', 'আবার চেষ্টা করুন') + '</button> <a href="' + ROOT + '">🏠 ' + SCS.t('Home', 'হোম') + '</a>');
  };
  startBox('<div class="mwb-sp"></div><p>' + SCS.t('Opening My Doc…', 'My Doc খুলছে…') + '</p>');
  setTimeout(function () {
    var a = document.getElementById('app'), sp = document.querySelector('#login [data-scs-start] .mwb-sp');
    if (a && a.classList.contains('hide') && sp) SCS.startError(SCS.t('The server did not answer. Check the internet and try again.', 'সার্ভার থেকে উত্তর আসেনি। ইন্টারনেট দেখে আবার চেষ্টা করুন।'));
  }, 40000);
  SCS._navWatch = function () {};
  SCS.signOut = function () {
    var go = function () { location.href = ROOT; };
    if (SCS.sb) SCS.sb.auth.signOut().then(go, go); else go();
  };

  /* ---- ফাইল (Storage bucket "mw-files", প্রাইভেট) ---- */
  function needSb() { if (!SCS.sb) throw new Error(SCS.t('Files need Supabase (cloud mode).', 'ফাইল রাখতে Supabase (ক্লাউড মোড) লাগবে।')); }
  SCS.upload = function (path, blob, type) { return Promise.resolve().then(needSb).then(function () { return SCS.q(SCS.sb.storage.from(BUCKET).upload(path, blob, { contentType: type || 'application/octet-stream', upsert: true })); }); };
  SCS.download = function (path) { return Promise.resolve().then(needSb).then(function () { return SCS.q(SCS.sb.storage.from(BUCKET).download(path)); }); };
  SCS.removeFile = function (path) { return Promise.resolve().then(needSb).then(function () { return SCS.q(SCS.sb.storage.from(BUCKET).remove([path])); }); };
  SCS.signedUrl = function (path, secs) { return Promise.resolve().then(needSb).then(function () { return SCS.q(SCS.sb.storage.from(BUCKET).createSignedUrl(path, secs || 3600)).then(function (d) { return d.signedUrl; }); }); };

  /* ---- ছোট বার্তা ও প্রশ্ন ---- */
  function css() {
    if (document.getElementById('mwb-css')) return;
    var s = document.createElement('style'); s.id = 'mwb-css';
    s.textContent = '.mwb-t{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147483600;background:#0f172a;color:#fff;padding:10px 16px;border-radius:12px;font:600 13px/1.4 "Hind Siliguri",Inter,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25);pointer-events:none;max-width:90vw}' +
      '.mwb-d{position:fixed;inset:0;z-index:2147483646;background:rgba(15,23,42,.5);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '.mwb-d .bx{width:100%;max-width:400px;background:#fff;color:#0f172a;border-radius:18px;padding:20px;font:14px/1.55 "Hind Siliguri",Inter,sans-serif;box-shadow:0 30px 70px rgba(0,0,0,.3)}' +
      '.mwb-d input{width:100%;box-sizing:border-box;margin-top:12px;padding:10px 12px;border:1px solid #d9dde5;border-radius:12px;font:inherit}' +
      '.mwb-d .bt{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}.mwb-d button{border:0;border-radius:12px;padding:10px 18px;font:inherit;font-weight:700;cursor:pointer;background:#f1f5f9}.mwb-d .y{background:#e5007d;color:#fff}' +
      '.mwb-n{position:fixed;inset:0;z-index:2147483640;background:#f1f5f9;display:flex;align-items:center;justify-content:center;padding:20px;font:15px/1.6 "Hind Siliguri",Inter,sans-serif}' +
      '.mwb-n .bx{max-width:440px;background:#fff;border-radius:20px;padding:26px;text-align:center;box-shadow:0 20px 50px rgba(15,23,42,.12)}.mwb-n h2{margin:0 0 8px;font-size:20px}.mwb-n a{display:inline-block;margin-top:14px;background:#e5007d;color:#fff;padding:10px 18px;border-radius:12px;text-decoration:none;font-weight:700}' +
      '@media (max-width:640px){#onlineBadge{display:none!important}#btnSync>span,#btnLang>span{display:none}header.top .brand b{font-size:14px}header.top{gap:4px}.mwb-home{width:30px!important;height:30px!important}}' +
      (SCS.local ? '#onlineBadge,#btnOut{display:none!important}' : '') +
      '.mwb-s{max-width:460px;margin:0 auto;text-align:center;background:#fff;color:#0f172a;border-radius:18px;padding:24px;box-shadow:0 12px 34px rgba(15,23,42,.10);font:15px/1.6 "Hind Siliguri",Inter,sans-serif}.mwb-s h3{margin:6px 0;font-size:18px}.mwb-s p{margin:6px 0 14px;color:#475569}.mwb-s button,.mwb-s a{display:inline-block;border:0;border-radius:12px;padding:10px 16px;font:inherit;font-weight:700;cursor:pointer;background:#e5007d;color:#fff;text-decoration:none;margin:2px}.mwb-s a{background:#f1f5f9;color:#0f172a}.mwb-e{font-size:34px}' +
      '.mwb-sp{width:38px;height:38px;margin:0 auto 8px;border:4px solid #fbcfe8;border-top-color:#e5007d;border-radius:50%;animation:mwbspin .8s linear infinite}@keyframes mwbspin{to{transform:rotate(360deg)}}' +
      'body.dark .mwb-s{background:#1e293b;color:#e2e8f0}body.dark .mwb-s p{color:#94a3b8}' +
      '.mwb-home{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;background:rgba(255,255,255,.18);color:#fff;text-decoration:none;font-size:18px;margin-right:6px;flex:0 0 auto}';
    (document.head || document.documentElement).appendChild(s);
  }
  SCS.toast = function (msg, kind, ms) {
    css(); var d = document.createElement('div'); d.className = 'mwb-t'; d.textContent = String(msg == null ? '' : msg);
    if (kind === 'er' || kind === 'error') d.style.background = '#be123c';
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, ms || 3200);
  };
  SCS.dialog = function (kind, msg, def) {
    css();
    return new Promise(function (res) {
      var d = document.createElement('div'); d.className = 'mwb-d';
      d.innerHTML = '<div class="bx"><div class="tx" style="white-space:pre-wrap"></div>' + (kind === 'prompt' ? '<input type="text">' : '') + '<div class="bt">' + (kind === 'alert' ? '' : '<button class="n">' + SCS.t('Cancel', 'বাতিল') + '</button>') + '<button class="y">OK</button></div></div>';
      d.querySelector('.tx').textContent = String(msg == null ? '' : msg);
      var inp = d.querySelector('input'); if (inp) inp.value = def == null ? '' : String(def);
      var done = function (v) { d.remove(); res(v); };
      d.querySelector('.y').onclick = function () { done(kind === 'prompt' ? inp.value : true); };
      if (d.querySelector('.n')) d.querySelector('.n').onclick = function () { done(kind === 'prompt' ? null : false); };
      document.body.appendChild(d); setTimeout(function () { (inp || d.querySelector('.y')).focus(); }, 30);
    });
  };
  SCS.notice = function (title, html) {
    css();
    var show = function () {
      var d = document.createElement('div'); d.className = 'mwb-n';
      d.innerHTML = '<div class="bx"><h2></h2><div class="m"></div><a href="' + ROOT + '">🏠 My Workspace</a></div>';
      d.querySelector('h2').textContent = title; d.querySelector('.m').innerHTML = html || '';
      document.body.appendChild(d);
    };
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
  };

  /* ---- উপরের বারে "🏠 My Workspace" বাটন ---- */
  function homeButton() {
    var put = function () {
      var b = document.querySelector('header.top .brand');
      if (!b || document.querySelector('.mwb-home')) return;
      css(); var a = document.createElement('a'); a.className = 'mwb-home'; a.href = ROOT; a.title = 'My Workspace'; a.textContent = '⌂';
      b.parentNode.insertBefore(a, b);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', put); else put();
  }

  function adminToken() { var a = new Uint8Array(12); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 255; }); return 'mw' + Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }

  /* ---- চালু করা (host.js ডাকে) ---- */
  SCS.bootApp = function (appKey) {
    SCS.app = appKey; homeButton();
    if (!configured) {
      // লোকাল মোড: এই ব্রাউজারের মালিকই Admin
      SCS.role = 'admin'; SCS.adminPin = adminToken();
      SCS.me = { id: 'local-user', email: '', name: lsGet('mw_local_name', '') || SCS.t('Me', 'আমি'), photo: '', isSuper: true, profile: { employee_id: '' }, apps: [{ key: appKey, name: 'My Doc' }] };
      readyResolve(SCS.me); return;
    }
    SCS.sb.auth.getSession().then(function (r) {
      var ses = r && r.data && r.data.session;
      if (!ses) { location.replace(ROOT); return; }
      var u = ses.user;
      return SCS.sb.from('mw_profiles').select('*').eq('id', u.id).maybeSingle().then(function (pr) {
        var p = (pr && pr.data) || {};
        if (p.status !== 'active') {
          SCS.notice(SCS.t('Waiting for approval', 'অনুমোদনের অপেক্ষায়'), SCS.esc(SCS.t('A super admin has to approve your account first.', 'আপনার অ্যাকাউন্ট আগে একজন সুপার অ্যাডমিনকে অনুমোদন দিতে হবে।')));
          readyReject(new Error('pending')); return;
        }
        if (p.role !== 'admin' && (p.apps || []).indexOf('mydoc') < 0) {
          SCS.notice(SCS.t('No permission', 'অনুমতি নেই'), SCS.esc(SCS.t('You have not been given access to this app. Ask the super admin.', 'এই অ্যাপের অনুমতি আপনাকে দেওয়া হয়নি। সুপার অ্যাডমিনকে বলুন।')));
          readyReject(new Error('no-app')); return;
        }
        SCS.role = p.role === 'admin' ? 'admin' : 'user';
        SCS.adminPin = SCS.role === 'admin' ? adminToken() : null;
        SCS.me = { id: u.id, email: u.email, name: p.full_name || u.email, photo: p.avatar_url || '', isSuper: SCS.role === 'admin', profile: { employee_id: '' }, apps: [{ key: appKey, name: 'My Doc' }] };
        SCS.sb.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_OUT') location.href = ROOT; });
        // রোল বা স্ট্যাটাস বদলালে (অন্য ডিভাইস থেকে) সাথে সাথে নতুন করে খোলা
        try {
          SCS.sb.channel('mwdoc-me-' + SCS.shortId()).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'mw_profiles', filter: 'id=eq.' + u.id }, function (x) {
            var n = x && x.new; if (n && (n.role !== p.role || n.status !== p.status || String(n.apps || '') !== String(p.apps || ''))) location.reload();
          }).subscribe();
        } catch (e) {}
        readyResolve(SCS.me);
      });
    }).catch(function (e) {
      SCS.notice(SCS.t('Connection problem', 'সংযোগ সমস্যা'), SCS.esc(SCS.err(e)) + '<br><button onclick="location.reload()">' + SCS.t('Try again', 'আবার চেষ্টা করুন') + '</button>');
      readyReject(e);
    });
  };
})();
