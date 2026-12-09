/* =====================================================================
 *  My Doc — সাজানো মেনু, পেজের মাপ, পেছনের ছবি, হেডার/ফুটার লাইব্রেরি
 *   1. উপরের বারে: 📁 ফাইল মেনু (নতুন, খুলুন, সেভ, প্রিন্ট, শেয়ার, ডাউনলোড …),
 *      ⚙ সেটিংস (আগের "অ্যাডমিন"), 👤 অ্যাকাউন্ট (প্রোফাইল, ডার্ক, ভাষা, সাইন আউট)
 *   2. পেজের মাপ: A3, A4, A5, B5, Letter, Legal, Folio, Executive, Tabloid + নিজের মাপ (mm / inch)
 *   3. পেছনে যেকোনো মাপের ছবি (কাগজ/প্যাড) — পেজ ছবির মাপ নেয়
 *   4. হেডার ও ফুটার: শুরুতে ফাঁকা; নিজের বানানো একাধিক সেভ, যেটা দরকার সেটা বসানো, একটা ডিফল্ট
 * ===================================================================== */
(function () {
  'use strict';
  if (typeof S === 'undefined' || typeof DO === 'undefined' || typeof PGSZ === 'undefined') return;
  var LL = function (en, bn) { return S.lang === 'bn' ? bn : en; };
  var $i = function (id) { return document.getElementById(id); };

  /* ------------------------------------------------------------------
   * 1. পেজের মাপ
   * ------------------------------------------------------------------ */
  var MM = 96 / 25.4;
  function reg(k, w, h, n) {
    if (!PGSZ[k]) PGSZ[k] = { w: Math.round(w * MM), h: Math.round(h * MM), mmw: w, mmh: h, css: w + 'mm ' + h + 'mm', tw: Math.round(w * 56.6929), th: Math.round(h * 56.6929), n: n };
    return k;
  }
  reg('a3', 297, 420, 'A3 (297×420 mm)');
  reg('a5', 148, 210, 'A5 (148×210 mm)');
  reg('b5', 176, 250, 'B5 (176×250 mm)');
  reg('folio', 215.9, 330.2, 'Folio / Long (8.5×13 in)');
  reg('executive', 184.2, 266.7, 'Executive (7.25×10.5 in)');
  reg('tabloid', 279.4, 431.8, 'Tabloid (11×17 in)');
  var STD = ['a4', 'a3', 'a5', 'b5', 'letter', 'legal', 'folio', 'executive', 'tabloid'];
  var r1 = function (x) { return Math.round(x * 10) / 10; };
  function custom(w, h) { w = r1(w); h = r1(h); return reg('cu' + w + 'x' + h, w, h, LL('Custom ', 'নিজের মাপ ') + w + '×' + h + ' mm'); }
  function ensure(k) { var m = /^cu([\d.]+)x([\d.]+)$/.exec(k || ''); if (m) custom(+m[1], +m[2]); return k; }

  /* পেছনের ছবির মাপ দেখে পেজ */
  var BGK = {};
  function bgKind(doc) {
    var u = doc.bg, key = doc.id + '|' + u.length;
    if (BGK[key]) return BGK[key] === 'x' ? null : BGK[key];
    BGK[key] = 'x';
    var im = new Image();
    im.onload = function () {
      var r = im.naturalHeight / Math.max(1, im.naturalWidth), w = r >= 1 ? 210 : 297;
      BGK[key] = custom(w, w * r);
      if (S.doc && S.doc.id === doc.id && typeof scheduleRender === 'function') scheduleRender(20);
    };
    im.src = u; return null;
  }
  var _dpk = docPageKind;
  docPageKind = function (doc) {
    if (doc && doc.pgk) ensure(doc.pgk);
    if (doc && doc.psz && /^cu/.test(doc.psz)) return ensure(doc.psz);
    if (doc && doc.bg && !doc.psz) { var k = bgKind(doc); if (k) return k; }
    return _dpk.apply(this, arguments);
  };
  /* লেটারহেড/প্যাডের ছবি: A4/Letter/Legal এর কাছাকাছি না হলে ছবির মাপেই পেজ */
  var PK = {};
  detectPadKind = function (u) {
    if (!u) return null;
    if (PK[u]) return PK[u] === 'x' ? null : PK[u];
    PK[u] = 'x';
    var im = new Image();
    im.onload = function () {
      var r = im.naturalHeight / Math.max(1, im.naturalWidth);
      PK[u] = Math.abs(r - 1.414) < 0.03 ? 'a4' : Math.abs(r - 1.294) < 0.03 ? 'letter' : Math.abs(r - 1.647) < 0.04 ? 'legal' : Math.abs(r - 1.529) < 0.03 ? 'folio' : custom(r >= 1 ? 210 : 297, (r >= 1 ? 210 : 297) * r);
      if (S.doc && typeof scheduleRender === 'function') scheduleRender(20);
    };
    im.onerror = function () { PK[u] = 'a4'; };
    im.src = u; return null;
  };
  /* পেছনের ছবি দেখানো ও প্রিন্ট/PDF/Word এ */
  var _pu = padUrlFor, _pd = padDataFor;
  padUrlFor = function (doc) { return doc && doc.bg ? doc.bg : _pu.apply(this, arguments); };
  padDataFor = function (doc) { return doc && doc.bg ? doc.bg : _pd.apply(this, arguments); };

  /* ডান প্যানেলে: মাপ বাছাই + পেছনের ছবি */
  var _pb = padBlock;
  padBlock = function () {
    var h = _pb.apply(this, arguments); if (!S.doc) return h;
    var cur = S.doc.psz || '', auto = docPageKind(Object.assign({}, S.doc, { psz: '' }));
    var o = '<option value=""' + (!cur ? ' selected' : '') + '>📐 ' + esc(LL('Page: Auto (', 'পেজ: অটো (')) + esc(S.doc.bg ? LL('picture size', 'ছবির মাপ') : (PGSZ[auto] || PGSZ.a4).n.split(' (')[0]) + ')</option>' +
      STD.map(function (k) { return '<option value="' + k + '"' + (cur === k ? ' selected' : '') + '>📐 ' + esc(PGSZ[k].n) + '</option>'; }).join('') +
      (/^cu/.test(cur) ? '<option value="' + esc(cur) + '" selected>📐 ' + esc(PGSZ[ensure(cur)].n) + '</option>' : '') +
      '<option value="__custom">✏️ ' + esc(LL('Custom size…', 'নিজের মাপ দিন…')) + '</option>';
    h = h.replace(/<select class="inp" id="pgSel"([^>]*)>[\s\S]*?<\/select>/, '<select class="inp" id="pgSel"$1>' + o + '</select>');
    var bg = '<div class="grp mwbg"><div class="btns">' +
      '<button class="btn sm" data-do="mwBgPick">🖼 ' + esc(S.doc.bg ? LL('Change background picture', 'পেছনের ছবি বদলান') : LL('Background picture (paper)', 'পেছনে ছবি (কাগজ / প্যাড)')) + '</button>' +
      (S.doc.bg ? '<button class="btn sm dn" data-do="mwBgDel">✕ ' + esc(LL('Remove picture', 'ছবি সরান')) + '</button>' : '') +
      '</div><div class="muted" style="font-size:11.5px;margin-top:3px">' + esc(LL('Any size picture — the page takes its shape. Or pick a paper size above.', 'যেকোনো মাপের ছবি — পেজ ছবির মাপ নেবে। অথবা উপরে কাগজের মাপ বাছুন।')) + '</div></div>';
    return S.ro ? h : h + bg;
  };
  function askSize() {
    var p = PGSZ[docPageKind(S.doc)] || PGSZ.a4;
    var m = modal('<h3>✏️ ' + esc(LL('Custom paper size', 'নিজের কাগজের মাপ')) + '</h3>' +
      '<div class="rowx" style="grid-template-columns:1fr 1fr 90px;gap:8px;margin-top:10px;align-items:end"><div><label class="lab">' + esc(LL('Width', 'চওড়া')) + '</label><input class="inp" id="mwW" type="number" step="0.1" min="20" value="' + r1(p.mmw) + '"></div>' +
      '<div><label class="lab">' + esc(LL('Height', 'লম্বা')) + '</label><input class="inp" id="mwH" type="number" step="0.1" min="20" value="' + r1(p.mmh) + '"></div>' +
      '<div><label class="lab">' + esc(LL('Unit', 'একক')) + '</label><select class="inp" id="mwU"><option value="mm">mm</option><option value="in">inch</option><option value="cm">cm</option></select></div></div>' +
      '<div class="btns" style="margin-top:8px"><button class="btn sm" id="mwRot">⟲ ' + esc(LL('Swap (landscape / portrait)', 'আড়াআড়ি / খাড়া')) + '</button></div>' +
      '<div class="foot"><button class="btn" data-x>' + esc(t('cancel')) + '</button><button class="btn pk" data-ok>' + esc(LL('Use this size', 'এই মাপ নিন')) + '</button></div>');
    var W = m.box.querySelector('#mwW'), H = m.box.querySelector('#mwH'), U = m.box.querySelector('#mwU'), unit = 'mm';
    var f = { mm: 1, cm: 10, in: 25.4 };
    U.onchange = function () { var a = f[unit] / f[U.value]; W.value = r1(W.value * a * 100) / 100; H.value = r1(H.value * a * 100) / 100; unit = U.value; };
    m.box.querySelector('#mwRot').onclick = function () { var x = W.value; W.value = H.value; H.value = x; };
    m.box.querySelector('[data-x]').onclick = function () { m.close(); refresh(); };
    m.box.querySelector('[data-ok]').onclick = function () {
      var w = W.value * f[unit], h = H.value * f[unit];
      if (!(w >= 20 && h >= 20 && w <= 2000 && h <= 2000)) { toast(LL('Size must be 20–2000 mm', 'মাপ ২০ থেকে ২০০০ mm এর মধ্যে দিন'), 'er'); return; }
      m.close(); S.doc.psz = custom(w, h); commit(); refresh();
      toast(LL('Page size: ', 'পেজের মাপ: ') + PGSZ[S.doc.psz].n, 'ok', 3000);
    };
  }
  document.addEventListener('change', function (e) {
    if (!e.target || e.target.id !== 'pgSel' || e.target.value !== '__custom') return;
    e.stopImmediatePropagation(); if (S.doc && !S.ro) askSize();
  }, true);
  DO.mwPageSize = function () { if (S.doc && !S.ro) askSize(); };

  function pickImage(cb) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var im = new Image();
        im.onload = function () {
          var mx = 2000, sc = Math.min(1, mx / Math.max(im.naturalWidth, im.naturalHeight));
          var c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * sc); c.height = Math.round(im.naturalHeight * sc);
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
          cb(c.toDataURL('image/jpeg', 0.86));
        };
        im.onerror = function () { toast(LL('Could not read this picture', 'ছবিটা পড়া যায়নি'), 'er'); };
        im.src = rd.result;
      };
      rd.readAsDataURL(f);
    };
    inp.click();
  }
  DO.mwBgPick = function () {
    if (!S.doc || S.ro) return;
    pickImage(function (d) { S.doc.bg = d; delete S.doc.psz; commit(); refresh(); toast(LL('Background picture set — page follows its size', 'পেছনের ছবি বসানো হয়েছে — পেজ ছবির মাপ নিয়েছে'), 'ok', 3000); });
  };
  DO.mwBgDel = function () { if (!S.doc || S.ro) return; delete S.doc.bg; commit(); refresh(); };

  /* ------------------------------------------------------------------
   * 2. হেডার ও ফুটার লাইব্রেরি
   * ------------------------------------------------------------------ */
  var HF = null;
  function hfLoad() { return HF ? Promise.resolve(HF) : api('mwHfList').then(function (a) { HF = Array.isArray(a) ? a : []; return HF; }).catch(function () { HF = []; return HF; }); }
  function hfSave() { return api('mwHfSave', JSON.stringify(HF)); }
  function freshIds(el) {
    el.id = uid('e');
    if (el.t && el.t.rows) el.t.rows.forEach(function (r) { (r.cells || []).forEach(function (c) { c.id = uid('c'); }); });
    if (el.fields) el.fields.forEach(function (f) { f.id = uid('f'); });
    return el;
  }
  function nodeH(id, el) { var n = document.querySelector('#pages .el[data-id="' + id + '"]'); return n ? n.offsetHeight : (el.lh || el.h || 40); }
  function pinLocked(o) { if (o.lock && S.lockPos) S.lockPos[S.doc.id + '|' + o.id] = { x: o.x, y: o.y }; }
  /* বসানো: হেডার = প্রথম পেজের একদম উপরে (বাকি সব নিচে সরে), ফুটার = শেষ পেজের একদম নিচে */
  function insertHF(item, quiet) {
    var doc = S.doc; if (!doc || S.ro || !item) return;
    var Gm = geomOf(doc), kind = item.kind, h = item.h || 40;
    var old = doc.els.filter(function (o) { return o.hf === kind; });
    var oldH = old.length ? (old[0].hfh || 0) : 0;
    doc.els = doc.els.filter(function (o) { return o.hf !== kind; });
    var els = clone(item.els || []).map(freshIds);
    if (kind === 'header') {
      var d = (h + 12) - oldH;
      if (d) doc.els.forEach(function (o) { o.y = Math.max(0, (o.y || 0) + d); pinLocked(o); });
      els.forEach(function (e) { e.hf = 'header'; e.hfh = h + 12; });
      doc.els = els.concat(doc.els);
    } else {
      var last = 0; doc.els.forEach(function (o) { last = Math.max(last, Math.floor((o.y || 0) / Gm.Hs)); });
      var base = (last + 1) * Gm.Hs - h;
      els.forEach(function (e) { e.y = Math.max(0, base + (e.y || 0)); e.hf = 'footer'; e.hfh = h; });
      doc.els = doc.els.concat(els);
    }
    S.sel = null; if (S.multi) S.multi = [];
    commit(); refresh();
    if (!quiet) toast((kind === 'header' ? LL('Header', 'হেডার') : LL('Footer', 'ফুটার')) + ': ' + item.name, 'ok', 2200);
  }
  function removeHF(kind) {
    var doc = S.doc; if (!doc || S.ro) return;
    var old = doc.els.filter(function (o) { return o.hf === kind; }); if (!old.length) return;
    var oldH = old[0].hfh || 0;
    doc.els = doc.els.filter(function (o) { return o.hf !== kind; });
    if (kind === 'header' && oldH) doc.els.forEach(function (o) { o.y = Math.max(0, (o.y || 0) - oldH); pinLocked(o); });
    S.sel = null; commit(); refresh();
  }
  function saveSel(kind, cb) {
    var ids = (S.multi && S.multi.length > 1) ? S.multi.slice() : (S.sel ? [S.sel] : []);
    if (!ids.length) { toast(LL('First select the part on the page (tap it; to pick several use "Select all" or Ctrl+click)', 'আগে পেজে অংশটা সিলেক্ট করুন (চাপ দিন; কয়েকটা নিতে "সব সিলেক্ট" বা Ctrl+ক্লিক)'), 'er', 5000); return; }
    var els = ids.map(function (id) { var e = findEl(id); return e ? { e: clone(e), h: nodeH(id, e) } : null; }).filter(Boolean);
    var minY = Math.min.apply(null, els.map(function (x) { return x.e.y || 0; }));
    var maxY = Math.max.apply(null, els.map(function (x) { return (x.e.y || 0) + x.h; }));
    var list = els.map(function (x) { var e = x.e; e.y = (e.y || 0) - minY; delete e.hf; delete e.hfh; return e; });
    var nm = prompt(kind === 'header' ? LL('Name for this header', 'এই হেডারের নাম') : LL('Name for this footer', 'এই ফুটারের নাম'), (kind === 'header' ? LL('Header ', 'হেডার ') : LL('Footer ', 'ফুটার ')) + (HF.filter(function (x) { return x.kind === kind; }).length + 1));
    if (nm == null) return;
    var item = { id: uid('h'), kind: kind, name: String(nm).trim() || kind, h: Math.round(maxY - minY), els: list, def: !HF.some(function (x) { return x.kind === kind && x.def; }) };
    HF.push(item);
    showLoad('…');
    hfSave().then(function () { hideLoad(); toast(LL('Saved', 'সেভ হয়েছে'), 'ok'); if (cb) cb(); })
      .catch(function (e) { HF.pop(); hideLoad(); toast((e && e.message) || t('errGeneric'), 'er', 6000); });
  }
  function hfDialog() {
    hfLoad().then(function () {
      var row = function (x) {
        return '<div class="mwhf-r"><button class="mwhf-star' + (x.def ? ' on' : '') + '" data-hdef="' + x.id + '" title="' + esc(LL('Default for new documents', 'নতুন ডকুমেন্টে ডিফল্ট')) + '">' + (x.def ? '★' : '☆') + '</button><b>' + esc(x.name) + '</b>' +
          (S.doc && !S.ro ? '<button class="btn sm pk" data-hput="' + x.id + '">' + esc(LL('Use', 'বসান')) + '</button>' : '') +
          '<button class="btn sm" data-hren="' + x.id + '">✏️</button><button class="btn sm dn" data-hdel="' + x.id + '">✕</button></div>';
      };
      var sec = function (kind, title) {
        var l = HF.filter(function (x) { return x.kind === kind; });
        return '<div class="mwhf-s"><h4>' + title + '</h4>' + (l.length ? l.map(row).join('') : '<div class="muted">' + esc(LL('None yet — the document stays empty here.', 'এখনো নেই — ডকুমেন্টে এই জায়গা ফাঁকা থাকবে।')) + '</div>') +
          '<div class="btns">' + (S.doc && !S.ro ? '<button class="btn sm" data-hsave="' + kind + '">＋ ' + esc(LL('Save the selected part as ', 'সিলেক্ট করা অংশ সেভ করুন: ') + (kind === 'header' ? LL('header', 'হেডার') : LL('footer', 'ফুটার'))) + '</button>' +
          '<button class="btn sm" data-hrm="' + kind + '">' + esc(LL('Remove from this document', 'এই ডকুমেন্ট থেকে সরান')) + '</button>' : '') + '</div></div>';
      };
      var m = modal('<h3>🧾 ' + esc(LL('Headers & footers', 'হেডার ও ফুটার')) + '</h3><div class="muted" style="margin-bottom:6px">' +
        esc(LL('New documents start empty. Make a header/footer on the page (text, picture, line, table…), select it, and save it here. ★ = put automatically in every new document.', 'নতুন ডকুমেন্ট শুরুতে ফাঁকা থাকে। পেজে নিজের মতো হেডার/ফুটার বানান (লেখা, ছবি, লাইন, টেবিল…), সিলেক্ট করে এখানে সেভ করুন। ★ দিলে প্রতিটা নতুন ডকুমেন্টে নিজে থেকে বসবে।')) + '</div>' +
        sec('header', '⬆ ' + esc(LL('Headers', 'হেডার'))) + sec('footer', '⬇ ' + esc(LL('Footers', 'ফুটার'))) +
        '<div class="foot"><button class="btn" data-hx>' + esc(LL('Close', 'বন্ধ')) + '</button></div>');
      var redo = function () { m.close(); hfDialog(); };
      var save = function () { showLoad('…'); return hfSave().then(function () { hideLoad(); redo(); }).catch(function (e) { hideLoad(); toast((e && e.message) || t('errGeneric'), 'er', 6000); }); };
      m.box.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        var g = function (a) { return b.getAttribute(a); }, it = function (id) { return HF.filter(function (x) { return x.id === id; })[0]; };
        if (b.hasAttribute('data-hx')) m.close();
        else if (g('data-hput')) { m.close(); insertHF(it(g('data-hput'))); }
        else if (g('data-hsave')) { m.close(); saveSel(g('data-hsave'), hfDialog); }
        else if (g('data-hrm')) { m.close(); removeHF(g('data-hrm')); }
        else if (g('data-hdef')) { var x = it(g('data-hdef')); var on = !x.def; HF.forEach(function (y) { if (y.kind === x.kind) y.def = false; }); x.def = on; save(); }
        else if (g('data-hren')) { var y = it(g('data-hren')); var n = prompt(LL('New name', 'নতুন নাম'), y.name); if (n == null) return; y.name = String(n).trim() || y.name; save(); }
        else if (g('data-hdel')) { var z = it(g('data-hdel')); confirmBox(LL('Delete "', '"') + z.name + LL('"?', '" মুছবেন?'), LL('Delete', 'মুছুন')).then(function (ok) { if (!ok) return; HF = HF.filter(function (q) { return q !== z; }); save(); }); }
      });
    });
  }
  DO.mwHF = hfDialog;
  var hcss = document.createElement('style');
  hcss.textContent = '.mwhf-s{border:1px solid var(--line);border-radius:12px;padding:8px 10px;margin-top:8px}.mwhf-s h4{margin:0 0 6px;font-size:14px}' +
    '.mwhf-r{display:flex;align-items:center;gap:6px;padding:5px 0;border-bottom:1px dashed var(--line)}.mwhf-r b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.mwhf-star{border:0;background:none;font-size:20px;cursor:pointer;color:#94a3b8;padding:0 2px}.mwhf-star.on{color:#f59e0b}';
  document.head.appendChild(hcss);

  /* নতুন ডকুমেন্ট: ডিফল্ট হেডার/ফুটার (না থাকলে ফাঁকা) */
  var _nd = newDocument;
  newDocument = function () { var d = _nd.apply(this, arguments); if (d) d.__mwNew = 1; return d; };
  var _ld = loadDoc;
  loadDoc = function (doc) {
    var r = _ld.apply(this, arguments);
    if (doc && doc.__mwNew) {
      delete doc.__mwNew;
      hfLoad().then(function (list) {
        var h = list.filter(function (x) { return x.kind === 'header' && x.def; })[0], f = list.filter(function (x) { return x.kind === 'footer' && x.def; })[0];
        if (!h && !f) return;
        setTimeout(function () { if (S.doc !== doc) return; if (h) insertHF(h, true); if (f) insertHF(f, true); }, 450);
      });
    }
    return r;
  };

  /* ------------------------------------------------------------------
   * 3. উপরের বার: 📁 ফাইল · ⚙ সেটিংস · 👤 অ্যাকাউন্ট (আগের মেনু-সারি আর লাগে না)
   * ------------------------------------------------------------------ */
  var css = document.createElement('style');
  css.textContent =
    'main#app>nav.nav{display:none!important}' +
    'header.top #btnLang,header.top #btnDark,header.top #btnSync,header.top #btnOut{display:none!important}' +
    '.mwfile{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:10px;border:0;background:rgba(255,255,255,.2);color:#fff;font:inherit;font-weight:800;font-size:14px;cursor:pointer;flex:0 0 auto;white-space:nowrap}' +
    '.mwfile:hover,.mwacct:hover,.mwset:hover{background:rgba(255,255,255,.32)}' +
    '.mwacct,.mwset{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;border:0;background:rgba(255,255,255,.2);color:#fff;cursor:pointer;flex:0 0 auto;padding:0}' +
    '.mwacct svg,.mwset svg,.mwfile svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.mwacct img{width:28px;height:28px;border-radius:50%;object-fit:cover}' +
    '#mwMenu{position:fixed;z-index:3000;min-width:230px;max-width:calc(100vw - 16px);max-height:calc(100vh - 70px);overflow:auto;background:var(--card,#fff);color:var(--ink,#0f172a);border:1px solid var(--line,#e2e8f0);border-radius:14px;box-shadow:0 18px 44px rgba(15,23,42,.25);padding:6px;display:none}' +
    '#mwMenu.on{display:block}#mwMenu .who{padding:8px 10px 10px;border-bottom:1px solid var(--line);margin-bottom:4px}#mwMenu .who b{display:block;font-size:14px}#mwMenu .who small{opacity:.65;font-size:12px}' +
    '#mwMenu button{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;color:inherit;font:inherit;font-size:14px;text-align:left;padding:10px;border-radius:9px;cursor:pointer}' +
    '#mwMenu button:hover{background:var(--pink-50,#fdf2f8)}#mwMenu button .e{width:22px;text-align:center}#mwMenu button small{margin-left:auto;opacity:.6;font-size:12px}#mwMenu hr{border:0;border-top:1px solid var(--line);margin:4px 0}#mwMenu .dn{color:#be123c}' +
    '#mwMenu button[disabled]{opacity:.4;cursor:default}' +
    '@media (max-width:760px){.mwfile{padding:0 10px}}';
  document.head.appendChild(css);
  var IC = {
    file: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    down: '<svg viewBox="0 0 24 24" style="width:14px;height:14px"><path d="M6 9l6 6 6-6"/></svg>'
  };
  function menuAt(anchor, html, right) {
    var m = $i('mwMenu'); if (!m) { m = document.createElement('div'); m.id = 'mwMenu'; document.body.appendChild(m); }
    if (m.classList.contains('on') && m._a === anchor) { m.classList.remove('on'); return null; }
    m.innerHTML = html; m._a = anchor; m.classList.add('on');
    var r = anchor.getBoundingClientRect(), w = m.offsetWidth;
    m.style.top = (r.bottom + 6) + 'px';
    m.style.left = Math.max(8, Math.min(right ? r.right - w : r.left, window.innerWidth - w - 8)) + 'px';
    return m;
  }
  function closeMenu() { var m = $i('mwMenu'); if (m) m.classList.remove('on'); }
  document.addEventListener('pointerdown', function (e) { if (!e.target.closest('#mwMenu,.mwfile,.mwacct')) closeMenu(); }, true);
  var item = function (k, e, tx, sub, cls, dis) { return '<button data-mw="' + k + '"' + (cls ? ' class="' + cls + '"' : '') + (dis ? ' disabled' : '') + '><span class="e">' + e + '</span>' + esc(tx) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>'; };
  var click = function (sel) { var x = document.querySelector(sel); if (x) { x.click(); return true; } return false; };
  var doc = function () { return !!(S.doc); }, edit = function () { return !!(S.doc && !S.ro); };
  function back2doc() { if (S.doc && S.view !== 'Builder') showView('Builder'); }

  var FILE = {
    new: function () { startNew(); },
    open: function () { showView('Companies'); },
    cur: function () { back2doc(); },
    save: function () { back2doc(); DO.tbSave(); },
    print: function () { back2doc(); DO.tbPrint(); },
    share: function () { back2doc(); (DO.tbPrintShare || DO.tbShare)(); },
    pdf: function () { back2doc(); downloadPdf(); },
    wordx: function () { back2doc(); downloadDocx('exact'); },
    worde: function () { back2doc(); downloadDocx('edit'); },
    page: function () { back2doc(); askSize(); },
    bg: function () { back2doc(); DO.mwBgPick(); },
    hf: function () { hfDialog(); },
    imp: function () { showView('Import'); },
    hist: function () { showView('Archive'); },
    final: function () { back2doc(); DO.tbFinal && DO.tbFinal(); },
    close: function () { if (S.view !== 'Builder') back2doc(); DO.tbBack ? DO.tbBack() : DO.tbClose(); }
  };
  function fileMenu(btn) {
    var h = item('new', '➕', LL('New document', 'নতুন ডকুমেন্ট')) + item('open', '📂', LL('Open / all documents', 'খুলুন / সব ডকুমেন্ট')) +
      (doc() && S.view !== 'Builder' ? item('cur', '✏️', LL('Back to the open document', 'খোলা ডকুমেন্টে ফিরুন')) : '') +
      '<hr>' + item('save', '💾', LL('Save', 'সেভ'), 'Ctrl+S', '', !edit()) +
      item('print', '🖨', LL('Print', 'প্রিন্ট'), '', '', !doc()) + item('share', '📤', LL('Share (WhatsApp, Email…)', 'শেয়ার (হোয়াটসঅ্যাপ, ইমেইল…)'), '', '', !doc()) +
      item('pdf', '⬇', LL('Download PDF', 'PDF ডাউনলোড'), '', '', !doc()) + item('wordx', '⬇', LL('Download Word — exact look', 'Word ডাউনলোড — হুবহু'), '', '', !doc()) + item('worde', '⬇', LL('Download Word — editable', 'Word ডাউনলোড — এডিটযোগ্য'), '', '', !doc()) +
      '<hr>' + item('page', '📐', LL('Paper size…', 'কাগজের মাপ…'), '', '', !edit()) + item('bg', '🖼', LL('Background picture (paper)', 'পেছনে ছবি (কাগজ)'), '', '', !edit()) + item('hf', '🧾', LL('Headers & footers', 'হেডার ও ফুটার')) +
      '<hr>' + item('imp', '📥', LL('Import', 'ইমপোর্ট')) + item('hist', '🕘', LL('History', 'হিস্টোরি')) +
      (doc() ? '<hr>' + item('close', '✕', LL('Close document', 'ডকুমেন্ট বন্ধ')) : '');
    var m = menuAt(btn, h, false); if (!m) return;
    m.onclick = function (e) { var b = e.target.closest('[data-mw]'); if (!b || b.disabled) return; closeMenu(); var f = FILE[b.getAttribute('data-mw')]; if (f) f(); };
  }
  function me() { var s = window.SCS || {}; return s.me || {}; }
  function acctMenu(btn) {
    var u = me(), dark = document.body.classList.contains('dark'), bn = (S.lang === 'bn');
    var h = '<div class="who"><b>' + esc(u.name || LL('My account', 'আমার অ্যাকাউন্ট')) + '</b><small>' + esc(u.email || (window.SCS && SCS.local ? LL('Local mode — this browser only', 'লোকাল মোড — শুধু এই ব্রাউজারে') : '')) + '</small></div>' +
      item('prof', '👤', LL('My profile', 'আমার প্রোফাইল')) +
      item('dark', dark ? '☀️' : '🌙', dark ? LL('Light mode', 'লাইট মোড') : LL('Dark mode', 'ডার্ক মোড')) +
      item('lang', '🌐', bn ? 'English' : 'বাংলা', bn ? 'EN' : 'বাং') +
      (window.SCS && !SCS.local ? item('sync', '🔄', LL('Sync / refresh', 'সিঙ্ক / রিফ্রেশ')) : '') +
      item('home', '🏠', 'My Workspace') +
      (window.SCS && !SCS.local ? '<hr>' + item('out', '⎋', LL('Sign out', 'সাইন আউট'), '', 'dn') : '');
    var m = menuAt(btn, h, true); if (!m) return;
    m.onclick = function (e) {
      var b = e.target.closest('[data-mw]'); if (!b) return; closeMenu();
      var k = b.getAttribute('data-mw'), root = (window.SCS && SCS.url) ? SCS.url('') : '../../';
      if (k === 'prof') location.href = root + 'app.html#/settings/profile';
      else if (k === 'dark') click('#btnDark');
      else if (k === 'lang') click('#btnLang');
      else if (k === 'sync') click('#btnSync');
      else if (k === 'home') location.href = root;
      else if (k === 'out') { if (S.dirty) confirmBox(t('confirmNew'), LL('Sign out', 'সাইন আউট')).then(function (ok) { if (ok) click('#btnOut'); }); else click('#btnOut'); }
    };
  }
  function openSettings() { closeMenu(); var b = $i('tbSetBtn'); if (b && S.view === 'Builder') { b.click(); return; } showView('Admin'); }
  function build() {
    var top = document.querySelector('header.top'); if (!top || top.querySelector('.mwfile')) return;
    var brand = top.querySelector('.brand');
    var f = document.createElement('button'); f.type = 'button'; f.className = 'mwfile'; f.innerHTML = IC.file + '<span class="l">' + esc(LL('File', 'ফাইল')) + '</span>' + IC.down;
    f.title = LL('File', 'ফাইল'); f.onclick = function (e) { e.stopPropagation(); fileMenu(f); };
    brand.parentNode.insertBefore(f, brand.nextSibling);
    var s = document.createElement('button'); s.type = 'button'; s.className = 'mwset'; s.innerHTML = IC.gear; s.title = LL('Settings', 'সেটিংস');
    s.onclick = function (e) { e.stopPropagation(); openSettings(); };
    var a = document.createElement('button'); a.type = 'button'; a.className = 'mwacct'; a.title = LL('Account', 'অ্যাকাউন্ট');
    var ph = me().photo; a.innerHTML = ph ? '<img alt="" src="' + esc(ph) + '">' : IC.user;
    a.onclick = function (e) { e.stopPropagation(); acctMenu(a); };
    top.appendChild(s); top.appendChild(a);
  }
  /* ভাষা বদলালে লেখাগুলো নতুন করে */
  var _sl = typeof setLang === 'function' ? setLang : null;
  if (_sl) setLang = function () { var r = _sl.apply(this, arguments); var f = document.querySelector('.mwfile .l'); if (f) f.textContent = LL('File', 'ফাইল'); return r; };
  /* Ctrl+S = সেভ */
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S') && edit()) { e.preventDefault(); DO.tbSave(); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  window.MW_DOC = { insertHF: insertHF, hfDialog: hfDialog, askSize: askSize, fileMenu: fileMenu };
})();
