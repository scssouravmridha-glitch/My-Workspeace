/* =====================================================================
 *  My Doc — মোবাইল লেআউট (৭৬০px এর ছোট স্ক্রিনে)
 *   - উপরের বার এক লাইনে, এডিটরে উপরের মেনু-সারি লুকানো (✕ দিয়ে ফেরা যায়)
 *   - টুলবার আঙুলে স্ক্রল হয়, কিছু কেটে যায় না
 *   - বাম পাশের টুল -> নিচে টুল-ডক (পাশে স্ক্রল)
 *   - প্রপার্টি = নিচের শিট: টেনে ছোট/বড়/বন্ধ করা যায়, পেজ উপরে দেখা যায়
 *   - পেজ পুরো চওড়ায়, দুই আঙুলে জুম
 *  ডেস্কটপে কিছুই বদলায় না।
 * ===================================================================== */
(function () {
  'use strict';
  var MQ = '(max-width:760px)';
  var mq = window.matchMedia(MQ);
  var L = function (en, bn) { var l = 'en'; try { l = localStorage.getItem('scsw_lang') || 'en'; } catch (e) {} return l === 'bn' ? bn : en; };

  var css = '@media ' + MQ + '{' +
    /* উপরের বার */
    'header.top{padding:4px 8px!important;padding-top:calc(4px + env(safe-area-inset-top,0px))!important;gap:6px!important;flex-wrap:nowrap!important;min-height:0!important;overflow:hidden}' +
    'header.top .brand{padding:3px 10px 3px 4px!important;min-width:0;flex:0 1 auto}' +
    'header.top .brand img{width:24px!important;height:24px!important}' +
    'header.top .brand b{font-size:15px!important;white-space:nowrap}' +
    'header.top .tbtn{height:34px!important;min-width:34px!important;width:34px;padding:0!important;justify-content:center;flex:0 0 auto}' +
    'header.top .tbtn>span,#saveState .t{display:none!important}' +
    'header.top .mwb-home{width:34px!important;height:34px!important;margin-right:0!important}' +
    'header.top .grow{flex:1 1 0;min-width:0}' +
    /* অ্যাপের মেনু সারি (ওয়ার্কস্পেস / নতুন / ইমপোর্ট …) */
    '.nav{padding:6px 8px!important;gap:6px!important;overflow-x:auto!important;flex-wrap:nowrap!important;scroll-snap-type:x proximity}' +
    '.nav .pill{flex:0 0 auto;height:34px!important;padding:0 12px!important;font-size:13px!important;white-space:nowrap}' +
    /* এডিটর খোলা থাকলে: মেনু সারি লুকানো, এডিটর পুরো স্ক্রিন */
    'body.mw-ed .nav{display:none!important}' +
    'body.mw-ed #vBuilder.on{position:fixed;left:0;right:0;top:var(--mw-top,48px);bottom:0;height:auto!important;z-index:40;background:var(--bg,#f1f5f9)}' +
    /* টুলবার: এক সারি, আঙুলে স্ক্রল */
    '#vBuilder .tools{overflow-x:auto!important;overflow-y:hidden!important;flex-wrap:nowrap!important;padding:6px 8px!important;gap:6px!important;scrollbar-width:none;-webkit-overflow-scrolling:touch}' +
    '#vBuilder .tools::-webkit-scrollbar{display:none}' +
    '#vBuilder .tools .btn{flex:0 0 auto;height:38px!important;min-width:36px;padding:0 8px!important;border-radius:11px!important}#vBuilder #tbSave{background:#e5007d!important;color:#fff!important;border-color:#e5007d!important}' +
    '#vBuilder .tools .btn svg{width:18px!important;height:18px!important}' +
    '#vBuilder .tools .sep{flex:0 0 1px;height:24px}' +
    /* কাজের জায়গা: উপরে পেজ, নিচে টুল-ডক */
    '#vBuilder .work{flex-direction:column!important}' +
    '#vBuilder .stage{order:1;flex:1 1 auto;min-height:0;padding:10px 0 84px!important}' +
    '#vBuilder .work:has(.props.open) .stage{padding-bottom:52vh!important}' +
    '#vBuilder .leftbar{order:2;position:relative!important;width:auto!important;height:auto!important;max-height:none!important;display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;gap:6px!important;overflow-x:auto!important;overflow-y:hidden!important;padding:6px 8px calc(6px + env(safe-area-inset-bottom,0px))!important;border-right:0!important;border-top:1px solid var(--line);background:var(--card);box-shadow:0 -4px 14px rgba(15,23,42,.06);flex:0 0 auto;scrollbar-width:none;touch-action:pan-x}' +
    '#vBuilder .leftbar::-webkit-scrollbar{display:none}' +
    '#vBuilder .leftbar .lbcols{display:none!important}' +
    '#vBuilder .leftbar .lbb{flex:0 0 66px;width:66px;height:54px;min-height:0;padding:4px 2px!important;font-size:10.5px!important;line-height:1.15;gap:3px!important;border-radius:12px!important;touch-action:pan-x;justify-content:center}' +
    '#vBuilder .leftbar .lbb svg{width:20px!important;height:20px!important}' +
    '#vBuilder .leftbar .lbb span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:62px}' +
    '#vBuilder .leftbar .mw-pbtn{background:#e5007d!important;color:#fff!important;border-color:#e5007d!important}' +
    /* জুম ও পেজ বার: ডকের ঠিক উপরে, ছোট */
    '#vBuilder .zoombar,#vBuilder .pagebar{bottom:auto!important;top:auto!important;position:absolute!important;padding:3px!important;gap:3px!important;border-radius:12px!important}' +
    '#vBuilder .zoombar{right:8px!important;left:auto!important}#vBuilder .pagebar{left:8px!important;right:auto!important}' +
    '#vBuilder .zoombar .btn,#vBuilder .pagebar .btn{height:32px!important;min-width:32px!important;padding:0 8px!important}' +
    '#vBuilder .zoombar span,#vBuilder .pagebar span{font-size:12px!important;min-width:0!important;padding:0 4px!important}' +
    '#vBuilder .fab{display:none!important}' +
    /* প্রপার্টি: নিচের শিট */
    '#vBuilder .props{position:fixed!important;left:0!important;right:0!important;bottom:0!important;top:auto!important;width:auto!important;max-width:none!important;height:var(--mw-sh,46vh)!important;max-height:92vh!important;border-radius:18px 18px 0 0!important;padding:0 12px calc(14px + env(safe-area-inset-bottom,0px))!important;overflow-y:auto!important;overscroll-behavior:contain;z-index:80!important;transform:translateY(105%)!important;transition:transform .22s ease,height .18s ease!important;box-shadow:0 -12px 34px rgba(15,23,42,.22)!important;border-top:1px solid var(--line)}' +
    '#vBuilder .props.open{transform:none!important}' +
    '#vBuilder .props.mw-drag{transition:none!important}' +
    '#vBuilder .props .pull{display:none!important}' +
    '#vBuilder .props .pclose{display:none!important}' +
    '.mw-shh{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:8px;margin:0 -12px 8px;padding:6px 10px 8px;background:var(--card);border-bottom:1px solid var(--line);touch-action:none;cursor:grab}' +
    '.mw-shh .gr{position:absolute;left:50%;top:5px;transform:translateX(-50%);width:42px;height:5px;border-radius:3px;background:#cbd5e1}' +
    '.mw-shh b{flex:1;font-size:14px;padding-top:8px}' +
    '.mw-shh button{margin-top:8px;height:34px;min-width:34px;border:1px solid var(--line);background:var(--card);color:inherit;border-radius:10px;font:inherit;font-weight:700;display:inline-flex;align-items:center;justify-content:center;padding:0 10px}' +
    '#vBuilder .props .inp,#vBuilder .props select,#vBuilder .props input{min-height:38px;font-size:15px}' +
    '#vBuilder .props .btn{min-height:38px}' +
    /* বাকি পাতাগুলো (তালিকা, ইতিহাস) */
    '#companiesBody,#archiveBody,#importBody,#adminBody{padding-left:10px!important;padding-right:10px!important}' +
    '}' +
    '@media (min-width:761px){#leftbar .mw-pbtn,#props .mw-shh{display:none!important}}';
  var st = document.createElement('style'); st.id = 'mw-mobile-css'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  function $(id) { return document.getElementById(id); }
  function small() { return mq.matches; }

  /* উপরের বারের উচ্চতা -> এডিটরের শুরু */
  function setTop() {
    var h = document.querySelector('header.top');
    if (h) document.documentElement.style.setProperty('--mw-top', Math.round(h.getBoundingClientRect().bottom) + 'px');
  }
  /* এডিটর খোলা কিনা */
  function edState() {
    var v = $('vBuilder'), on = !!(v && v.classList.contains('on')) && small();
    var was = document.body.classList.contains('mw-ed');
    document.body.classList.toggle('mw-ed', on);
    if (on !== was) { setTop(); refit(); }
  }
  /* পেজ পুরো চওড়ায় */
  function refit() {
    if (!small()) return;
    setTimeout(function () {
      try { if (window.S && S.doc && typeof fitScale === 'function' && typeof applyScale === 'function') { fitScale(); applyScale(); if (typeof updateBars === 'function') updateBars(); } } catch (e) {}
      placeBars();
    }, 60);
  }
  /* জুম/পেজ বার টুল-ডকের ঠিক উপরে */
  function placeBars() {
    if (!small()) return;
    var w = document.querySelector('#vBuilder .work'), lb = $('leftbar');
    if (!w) return;
    var dock = lb && lb.style.display !== 'none' ? lb.offsetHeight : 0;
    ['zoombar', 'pagebar'].forEach(function (id) { var b = $(id); if (b) b.style.setProperty('bottom', (dock + 8) + 'px', 'important'); });
  }

  /* টুল-ডকের শুরুতে "প্রপার্টি" বাটন (আগের গোল বাটনের বদলে) */
  function dockBtn() {
    var lb = $('leftbar'); if (!lb || lb.querySelector('.mw-pbtn')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'lbb mw-pbtn';
    b.innerHTML = '<svg class="i" viewBox="0 0 24 24"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg><span>' + L('Properties', 'প্রপার্টি') + '</span>';
    b.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); var p = $('props'); if (!p) return; if (p.classList.contains('open')) p.classList.remove('open'); else { setSheet('half'); p.classList.add('open'); } });
    lb.insertBefore(b, lb.firstChild);
    placeBars();
  }

  /* প্রপার্টি শিট: মাথার হাতল, টেনে ছোট-বড় */
  var SIZES = { min: 22, half: 46, full: 88 };
  var cur = 'half';
  function setSheet(k) { cur = k; document.documentElement.style.setProperty('--mw-sh', SIZES[k] + 'vh'); var x = document.querySelector('.mw-shh [data-mwsz]'); if (x) x.innerHTML = k === 'full' ? '▾' : '▴'; }
  function sheetHead() {
    var p = $('props'); if (!p || p.querySelector('.mw-shh')) return;
    var h = document.createElement('div'); h.className = 'mw-shh';
    h.innerHTML = '<span class="gr"></span><b>' + L('Properties', 'প্রপার্টি') + '</b><button type="button" data-mwsz>▴</button><button type="button" data-mwx>✕</button>';
    p.insertBefore(h, p.firstChild);
    h.querySelector('[data-mwx]').onclick = function (e) { e.stopPropagation(); p.classList.remove('open'); };
    h.querySelector('[data-mwsz]').onclick = function (e) { e.stopPropagation(); setSheet(cur === 'full' ? 'half' : 'full'); };
    var y0 = 0, h0 = 0, drag = false;
    h.addEventListener('touchstart', function (e) { if (e.target.closest('button')) return; drag = true; y0 = e.touches[0].clientY; h0 = p.getBoundingClientRect().height; p.classList.add('mw-drag'); }, { passive: true });
    h.addEventListener('touchmove', function (e) {
      if (!drag) return; e.preventDefault();
      var nh = Math.max(60, Math.min(window.innerHeight * 0.92, h0 - (e.touches[0].clientY - y0)));
      p.style.setProperty('height', nh + 'px', 'important');
    }, { passive: false });
    h.addEventListener('touchend', function () {
      if (!drag) return; drag = false; p.classList.remove('mw-drag');
      var vh = p.getBoundingClientRect().height / window.innerHeight * 100; p.style.removeProperty('height');
      if (vh < 14) { p.classList.remove('open'); setSheet('half'); }
      else setSheet(vh < 34 ? 'min' : vh < 68 ? 'half' : 'full');
    });
  }

  /* দুই আঙুলে জুম */
  function pinch() {
    var stg = $('stage'); if (!stg || stg._mwPinch) return; stg._mwPinch = true;
    var d0 = 0, s0 = 1, raf = 0, next = 0;
    var dist = function (t) { var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy); };
    stg.addEventListener('touchstart', function (e) { if (e.touches.length === 2 && window.S) { d0 = dist(e.touches); s0 = S.scale || 1; } }, { passive: true });
    stg.addEventListener('touchmove', function (e) {
      if (e.touches.length !== 2 || !d0 || typeof setScale !== 'function') return;
      e.preventDefault();
      next = s0 * dist(e.touches) / d0;
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; try { setScale(next); } catch (x) {} });
    }, { passive: false });
    stg.addEventListener('touchend', function (e) { if (e.touches.length < 2) d0 = 0; }, { passive: true });
  }

  /* টুলবারে "সেভ" সবসময় সামনে (ছোট স্ক্রিনে বাকি টুল ⋮ এ চলে যায়) */
  if (typeof window.renderTools === 'function') {
    var _rt = window.renderTools;
    window.renderTools = function () {
      var r = _rt.apply(this, arguments);
      if (small()) { var tb = $('tools'), sv = $('tbSave'), bk = $('tbBack'); if (tb && sv && bk && bk.nextSibling && sv.parentNode === tb) tb.insertBefore(sv, bk.nextSibling); }
      return r;
    };
    try { renderTools = window.renderTools; } catch (e) {}
  }

  function tick() { edState(); dockBtn(); sheetHead(); pinch(); placeBars(); }
  function start() {
    setSheet('half'); setTop(); tick();
    var t = 0;
    try { new MutationObserver(function () { if (!t) t = setTimeout(function () { t = 0; tick(); }, 80); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] }); } catch (e) {}
    window.addEventListener('resize', function () { setTop(); edState(); placeBars(); if (window.S && S.fit) refit(); });
    // উপাদান বেছে নিলে শিট খোলা থাকলেও পেজ দেখা যায়; নতুন উপাদান বাছলে শিট আপনা থেকে খোলে না (আগের মতো বাটনে খোলে)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
