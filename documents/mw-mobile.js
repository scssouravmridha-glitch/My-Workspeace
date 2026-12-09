/* =====================================================================
 *  My Doc — মোবাইল লেআউট (৭৬০px এর ছোট স্ক্রিনে; ডেস্কটপে কিছুই বদলায় না)
 *   - উপরে: এক সারির টুলবার — সব টুল, আঙুলে ডানে-বামে সরিয়ে দেখা; ⚙ ও ⋮ ডানে স্থির
 *   - নিচে একটা বদলানোর বার:  🧩 এলিমেন্ট · 🎛 প্রপার্টি · ✥ সরান · ▾ লুকান
 *     যেটা চাপবেন নিচের জায়গায় সেটাই আসে (বার টেনে জায়গা ছোট-বড় করা যায়)
 *   - ছোট বক্স সরানো সহজ: বড় হাতল (জুম যাই হোক একই মাপ) + তীর-প্যাড (চেপে ধরলে চলতে থাকে)
 *   - পেজ পুরো চওড়ায়, দুই আঙুলে জুম
 * ===================================================================== */
(function () {
  'use strict';
  var MQ = '(max-width:760px)';
  var mq = window.matchMedia(MQ);
  var LL = function (en, bn) { var l = (window.S && S.lang) || 'en'; return l === 'bn' ? bn : en; };
  function $(id) { return document.getElementById(id); }
  function small() { return mq.matches; }

  var css = '@media ' + MQ + '{' +
    /* উপরের বার */
    'header.top{padding:4px 8px!important;padding-top:calc(4px + env(safe-area-inset-top,0px))!important;gap:6px!important;flex-wrap:nowrap!important;overflow:hidden}' +
    'header.top .brand{padding:3px 8px 3px 4px!important;min-width:0;flex:0 1 auto}' +
    'header.top .brand img{width:24px!important;height:24px!important}' +
    'header.top .brand b{font-size:14px!important;white-space:nowrap}' +
    'header.top .mwb-home{width:34px!important;height:34px!important;margin-right:0!important}' +
    'header.top .grow{flex:1 1 0;min-width:0}#saveState .t{display:none!important}' +
    /* এডিটর পুরো স্ক্রিন */
    'body.mw-ed #vBuilder.on{position:fixed;left:0;right:0;top:var(--mw-top,48px);bottom:0;height:auto!important;z-index:40;background:var(--bg,#f1f5f9)}' +
    /* টুলবার: সব টুল এক সারিতে, আঙুলে সরে; ⚙ ⋮ ডানে স্থির */
    '#vBuilder #tools{overflow-x:auto!important;overflow-y:hidden!important;flex-wrap:nowrap!important;padding:6px 0 6px 8px!important;gap:6px!important;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}' +
    '#vBuilder #tools::-webkit-scrollbar{display:none}' +
    '#vBuilder #tools .btn,#vBuilder #tools select,#vBuilder #tools input{flex:0 0 auto;height:38px!important;min-width:38px;padding:0 9px!important;border-radius:11px!important}' +
    '#vBuilder #tools select{min-width:0;padding:0 4px!important}' +
    '#vBuilder #tools .btn svg{width:18px!important;height:18px!important}' +
    '#vBuilder #tools .sep{flex:0 0 1px;height:24px}' +
    '#vBuilder #tbSave{background:#e5007d!important;color:#fff!important;border-color:#e5007d!important}' +
    '#vBuilder #scsPin{position:sticky;right:0;z-index:4;background:var(--card);padding:0 8px 0 6px;margin-left:auto;box-shadow:-10px 0 12px -8px rgba(15,23,42,.35);align-self:stretch;align-items:center}' +
    /* কাজের জায়গা */
    '#vBuilder .work{flex-direction:column!important}' +
    '#vBuilder .stage{order:1;flex:1 1 auto;min-height:0;padding:10px 0 70px!important}' +
    '#vBuilder .fab,#vBuilder .props .pull,#vBuilder .props .pclose{display:none!important}' +
    /* বদলানোর বার */
    '#mwSw{order:2;flex:0 0 auto;display:flex;align-items:stretch;gap:4px;padding:5px 6px;background:var(--card);border-top:1px solid var(--line);box-shadow:0 -4px 14px rgba(15,23,42,.07);touch-action:none;position:relative;z-index:6}' +
    '#mwSw .gr{position:absolute;left:50%;top:2px;transform:translateX(-50%);width:40px;height:4px;border-radius:3px;background:#cbd5e1}' +
    '#mwSw button{flex:1 1 0;min-width:0;height:40px;margin-top:3px;border:1px solid var(--line);background:var(--card);color:inherit;border-radius:11px;font:inherit;font-size:12.5px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap;overflow:hidden}' +
    '#mwSw button.on{background:#e5007d;color:#fff;border-color:#e5007d}' +
    '#mwSw button.x{flex:0 0 44px}' +
    /* নিচের জায়গা: একসাথে একটাই */
    '#vBuilder .leftbar,#vBuilder .props,#mwMove{order:3;display:none!important}' +
    'body.mw-t-el #vBuilder .leftbar{display:grid!important}' +
    'body.mw-t-pr #vBuilder .props{display:block!important}' +
    'body.mw-t-mv #mwMove{display:flex!important}' +
    '#vBuilder .leftbar{position:relative!important;width:auto!important;height:var(--mw-sh,30vh)!important;max-height:none!important;grid-template-columns:repeat(auto-fill,minmax(68px,1fr))!important;grid-auto-rows:60px!important;align-content:start;gap:6px!important;overflow-y:auto!important;overflow-x:hidden!important;padding:8px 8px calc(8px + env(safe-area-inset-bottom,0px))!important;border:0!important;background:var(--card);flex:0 0 auto}' +
    '#vBuilder .leftbar .lbcols,#vBuilder #lbMore,#lbOvf{display:none!important}' +
    '#vBuilder .leftbar .lbb{width:auto!important;height:60px!important;min-height:0;padding:4px 2px!important;font-size:11px!important;line-height:1.15;gap:3px!important;border-radius:12px!important;justify-content:center}' +
    '#vBuilder .leftbar .lbb svg{width:21px!important;height:21px!important}' +
    '#vBuilder .leftbar .lbb span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}' +
    '#vBuilder .props{position:relative!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;width:auto!important;max-width:none!important;height:var(--mw-sh,30vh)!important;max-height:none!important;transform:none!important;border-radius:0!important;border:0!important;box-shadow:none!important;padding:8px 12px calc(14px + env(safe-area-inset-bottom,0px))!important;overflow-y:auto!important;overscroll-behavior:contain;z-index:5!important;flex:0 0 auto;transition:none!important}' +
    '#vBuilder .props .inp,#vBuilder .props select,#vBuilder .props input{min-height:38px;font-size:15px}' +
    '#vBuilder .props .btn{min-height:38px}' +
    '#mwMove{flex:0 0 auto;height:var(--mw-sh,30vh);background:var(--card);flex-direction:column;align-items:stretch;justify-content:flex-start;gap:6px;padding:8px 10px calc(8px + env(safe-area-inset-bottom,0px));overflow:auto}#mwMove .mwm-b{display:flex;gap:10px;align-items:flex-start;justify-content:center}#mwMove .mwm-r{display:flex;flex-direction:column;gap:6px}' +
    '#mwMove .pad{display:grid;grid-template-columns:repeat(3,52px);grid-template-rows:repeat(3,46px);gap:5px;flex:0 0 auto}' +
    '#mwMove .pad button{height:100%;min-height:0;padding:0}#mwMove .pad button,#mwMove .row button{border:1px solid var(--line);background:var(--card);color:inherit;border-radius:12px;font:inherit;font-size:20px;font-weight:800;touch-action:none;user-select:none;-webkit-user-select:none}' +
    '#mwMove .pad button:active,#mwMove .row button:active{background:#fde7f3;border-color:#e5007d}' +
    '#mwMove .pad .c{font-size:12px;font-weight:700;color:var(--ink2);border-style:dashed}' +
    '#mwMove .row{display:flex;gap:5px;flex-wrap:wrap;align-items:center}#mwMove .row button{height:34px;padding:0 10px;font-size:12.5px}' +
    '#mwMove .row button.on{background:#e5007d;color:#fff;border-color:#e5007d}#mwMove .mwm-h{font-size:12px;color:var(--ink2);text-align:center}#mwMove .mwm-l{font-size:12px;color:var(--ink2)}' +
    /* জুম ও পেজ বার */
    '#vBuilder .zoombar,#vBuilder .pagebar{top:auto!important;position:absolute!important;padding:3px!important;gap:3px!important;border-radius:12px!important}' +
    '#vBuilder .zoombar{right:8px!important;left:auto!important}#vBuilder .pagebar{left:8px!important;right:auto!important}' +
    '#vBuilder .zoombar .btn,#vBuilder .pagebar .btn{height:32px!important;min-width:32px!important;padding:0 8px!important}' +
    '#vBuilder .zoombar span,#vBuilder .pagebar span{font-size:12px!important;min-width:0!important;padding:0 4px!important}' +
    /* বড় হাতল: জুম যতই ছোট হোক, আঙুলের মাপে */
    '#pages .el .grip{width:40px!important;height:38px!important;left:-20px!important;top:-44px!important;transform:scale(var(--mw-inv,1));transform-origin:100% 100%;touch-action:none}' +
    '#pages .el .grip svg{width:20px!important;height:20px!important}' +
    '#pages .el .elbar{top:-44px!important;left:24px!important;transform:scale(var(--mw-inv,1));transform-origin:0 100%}' +
    '#pages .el .rh{transform:scale(var(--mw-inv,1));touch-action:none}#pages .el .rb{transform:scale(var(--mw-inv,1));transform-origin:0 0;touch-action:none}' +
    /* বাকি পাতা */
    '#companiesBody,#archiveBody,#importBody,#adminBody{padding-left:10px!important;padding-right:10px!important}' +
    '}' +
    '@media (min-width:761px){#mwSw,#mwMove{display:none!important}}';
  var st = document.createElement('style'); st.id = 'mw-mobile-css'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  /* ---------- উচ্চতা, এডিটর অবস্থা, জুম ---------- */
  function setTop() {
    var h = document.querySelector('header.top');
    if (h) document.documentElement.style.setProperty('--mw-top', Math.round(h.getBoundingClientRect().bottom) + 'px');
  }
  function edState() {
    var v = $('vBuilder'), on = !!(v && v.classList.contains('on')) && small();
    var was = document.body.classList.contains('mw-ed');
    if (on !== was) { document.body.classList.toggle('mw-ed', on); setTop(); refit(); }
  }
  function refit() {
    if (!small()) return;
    setTimeout(function () {
      try { if (window.S && S.doc && typeof fitScale === 'function') { fitScale(); applyScale(); updateBars(); } } catch (e) {}
      placeBars(); inv();
    }, 60);
  }
  function inv() { var p = $('pages'); if (p && window.S && S.scale) p.style.setProperty('--mw-inv', String(Math.max(1, 1 / S.scale))); }
  function placeBars() {
    if (!small()) return;
    var w = document.querySelector('#vBuilder .work'), stg = $('stage'); if (!w || !stg) return;
    var b = w.clientHeight - (stg.offsetTop + stg.offsetHeight) + 8;
    ['zoombar', 'pagebar'].forEach(function (id) { var x = $(id); if (x) x.style.setProperty('bottom', b + 'px', 'important'); });
  }

  /* ---------- নিচের বদলানোর বার ---------- */
  var TAB = 'el', H = { el: 30, pr: 40, mv: 30 };
  try { var sv = JSON.parse(localStorage.getItem('mw_mob_tab') || 'null'); if (sv) { TAB = sv.t || TAB; H = Object.assign(H, sv.h || {}); } } catch (e) {}
  function keep() { try { localStorage.setItem('mw_mob_tab', JSON.stringify({ t: TAB, h: H })); } catch (e) {} }
  function setTab(k) {
    TAB = k; keep();
    ['el', 'pr', 'mv', 'none'].forEach(function (x) { document.body.classList.toggle('mw-t-' + x, x === k); });
    if (H[k]) document.documentElement.style.setProperty('--mw-sh', H[k] + 'vh');
    var sw = $('mwSw'); if (sw) [].forEach.call(sw.querySelectorAll('[data-t]'), function (b) { b.classList.toggle('on', b.getAttribute('data-t') === k); });
    var x = sw && sw.querySelector('.x'); if (x) x.textContent = k === 'none' ? '▴' : '▾';
    if (k === 'mv') moveHint();
    setTimeout(placeBars, 30);
  }
  function buildSwitch() {
    var w = document.querySelector('#vBuilder .work'); if (!w || $('mwSw')) return;
    var sw = document.createElement('div'); sw.id = 'mwSw';
    sw.innerHTML = '<span class="gr"></span><button type="button" data-t="el">🧩 ' + LL('Elements', 'এলিমেন্ট') + '</button><button type="button" data-t="pr">🎛 ' + LL('Properties', 'প্রপার্টি') + '</button><button type="button" data-t="mv">✥ ' + LL('Move', 'সরান') + '</button><button type="button" class="x" title="' + LL('Hide / show', 'লুকান / দেখান') + '">▾</button>';
    w.appendChild(sw);
    var mv = document.createElement('div'); mv.id = 'mwMove'; w.appendChild(mv); buildMove(mv);
    var drag = { on: false, moved: false };
    sw.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || drag.moved) return;
      if (b.classList.contains('x')) { setTab(TAB === 'none' ? (sw._last || 'el') : 'none'); return; }
      var k = b.getAttribute('data-t'); sw._last = k; setTab(TAB === k ? 'none' : k);
    });
    /* বার টেনে নিচের জায়গা ছোট-বড় */
    sw.addEventListener('touchstart', function (e) { if (TAB === 'none') return; drag = { on: true, moved: false, y0: e.touches[0].clientY, h0: (H[TAB] || 30) * window.innerHeight / 100 }; }, { passive: true });
    sw.addEventListener('touchmove', function (e) {
      if (!drag.on) return; var dy = e.touches[0].clientY - drag.y0; if (Math.abs(dy) > 8) drag.moved = true; if (!drag.moved) return;
      e.preventDefault();
      var vh = Math.max(12, Math.min(75, (drag.h0 - dy) / window.innerHeight * 100));
      H[TAB] = Math.round(vh); document.documentElement.style.setProperty('--mw-sh', H[TAB] + 'vh'); placeBars();
    }, { passive: false });
    sw.addEventListener('touchend', function () { if (drag.on) { drag.on = false; keep(); setTimeout(function () { drag.moved = false; }, 50); } });
    setTab(TAB);
  }

  /* ---------- ✥ সরান: তীর-প্যাড ---------- */
  var STEP = 5;
  function selIds() { if (!window.S || !S.doc) return []; return (S.multi && S.multi.length > 1) ? S.multi.slice() : (S.sel ? [S.sel] : []); }
  function moveHint() { var h = document.querySelector('#mwMove .mwm-h'); if (!h) return; var n = selIds().length; h.textContent = n ? (n + LL(' selected — tap or hold an arrow', 'টি সিলেক্টেড — তীর চাপুন বা চেপে ধরুন')) : LL('Tap a box on the page first, then move it with the arrows', 'আগে পেজে বক্সটায় একবার চাপ দিন, তারপর তীর দিয়ে সরান'); }
  function nudge(dx, dy) {
    var ids = selIds(); if (!ids.length || S.ro) return false;
    var locked = false;
    ids.forEach(function (id) {
      var el = findEl(id); if (!el) return; if (el.lock) { locked = true; return; }
      el.x = Math.max(0, Math.min(PW - (el.w || 20), (el.x || 0) + dx));
      el.y = Math.max(0, (el.y || 0) + dy);
    });
    if (locked) toast(LL('Locked boxes do not move (unlock in Properties)', 'লক করা বক্স সরে না (প্রপার্টি থেকে আনলক করুন)'), 'er', 2500);
    try { refresh({ noProps: true }); } catch (e) {}
    return true;
  }
  function buildMove(box) {
    box.innerHTML = '<div class="mwm-h"></div><div class="mwm-b"><div class="pad">' +
      '<span></span><button data-mv="0,-1">▲</button><span></span>' +
      '<button data-mv="-1,0">◀</button><button class="c" data-mvc>' + LL('Center', 'মাঝে') + '</button><button data-mv="1,0">▶</button>' +
      '<span></span><button data-mv="0,1">▼</button><span></span></div><div class="mwm-r">' +
      '<div class="row"><span class="mwm-l">' + LL('Step', 'ধাপ') + '</span><button data-st="1">1</button><button data-st="5" class="on">5</button><button data-st="20">20</button></div>' +
      '<div class="row"><button data-al="alL">⇤ ' + LL('Left', 'বামে') + '</button><button data-al="alR">' + LL('Right', 'ডানে') + ' ⇥</button></div>' +
      '<div class="row"><button data-al="alT">⤒ ' + LL('Top', 'উপরে') + '</button><button data-al="alB">⤓ ' + LL('Bottom', 'নিচে') + '</button></div></div></div>';
    var timer = 0, moved = false;
    var stop = function () { if (timer) { clearInterval(timer); timer = 0; } if (moved) { moved = false; try { commit(); } catch (e) {} } };
    box.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('[data-mv]'); if (!b) return; e.preventDefault();
      var v = b.getAttribute('data-mv').split(',').map(Number);
      if (!selIds().length) { moveHint(); toast(LL('Tap a box on the page first', 'আগে পেজে একটা বক্স বাছুন'), 'er', 2000); return; }
      moved = nudge(v[0] * STEP, v[1] * STEP);
      var n = 0; timer = setInterval(function () { n++; if (n > 3) moved = nudge(v[0] * STEP, v[1] * STEP) || moved; }, 90);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { box.addEventListener(ev, stop); });
    box.addEventListener('click', function (e) {
      var s = e.target.closest('[data-st]'); if (s) { STEP = +s.getAttribute('data-st'); [].forEach.call(box.querySelectorAll('[data-st]'), function (x) { x.classList.toggle('on', x === s); }); return; }
      var a = e.target.closest('[data-al]'); if (a) { if (!selIds().length) { moveHint(); return; } DO[a.getAttribute('data-al')](); return; }
      if (e.target.closest('[data-mvc]')) { if (!selIds().length) { moveHint(); return; } DO.alC(); }
    });
    moveHint();
  }

  /* ---------- দুই আঙুলে জুম ---------- */
  function pinch() {
    var stg = $('stage'); if (!stg || stg._mwPinch) return; stg._mwPinch = true;
    var d0 = 0, s0 = 1, raf = 0, next = 0;
    var dist = function (t) { var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy); };
    stg.addEventListener('touchstart', function (e) { if (e.touches.length === 2 && window.S) { d0 = dist(e.touches); s0 = S.scale || 1; } }, { passive: true });
    stg.addEventListener('touchmove', function (e) {
      if (e.touches.length !== 2 || !d0 || typeof setScale !== 'function') return;
      e.preventDefault(); next = s0 * dist(e.touches) / d0;
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; try { setScale(next); inv(); } catch (x) {} });
    }, { passive: false });
    stg.addEventListener('touchend', function (e) { if (e.touches.length < 2) d0 = 0; }, { passive: true });
  }
  if (typeof window.applyScale === 'function') { var _as = window.applyScale; window.applyScale = function () { var r = _as.apply(this, arguments); inv(); return r; }; try { applyScale = window.applyScale; } catch (e) {} }

  /* ---------- টুলবারে "সেভ" সবার আগে ---------- */
  if (typeof window.renderTools === 'function') {
    var _rt = window.renderTools;
    window.renderTools = function () {
      var r = _rt.apply(this, arguments);
      if (small()) { var tb = $('tools'), sv = $('tbSave'), bk = $('tbBack'); if (tb && sv && bk && bk.nextSibling && sv.parentNode === tb) tb.insertBefore(sv, bk.nextSibling); }
      return r;
    };
    try { renderTools = window.renderTools; } catch (e) {}
  }

  /* ---------- নতুন কিছু বাছলে প্রপার্টি দেখানো ---------- */
  var lastSel = null;
  function selWatch() {
    if (!small() || !window.S) return;
    var cur = S.sel || null;
    if (cur && cur !== lastSel && TAB === 'el') setTab('pr');
    if (cur !== lastSel && TAB === 'mv') moveHint();
    lastSel = cur;
  }

  function tick() { edState(); buildSwitch(); pinch(); placeBars(); inv(); selWatch(); }
  function start() {
    setTop(); tick();
    var t = 0;
    try { new MutationObserver(function () { if (!t) t = setTimeout(function () { t = 0; tick(); }, 80); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    window.addEventListener('resize', function () { setTop(); edState(); placeBars(); if (window.S && S.fit) refit(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
