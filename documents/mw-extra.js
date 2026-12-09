/* =====================================================================
 *  My Workspace — My Doc: ব্যক্তিগত লেখার টেমপ্লেট
 *  "নতুন ডকুমেন্ট" চাপলে বাছাই: ফাঁকা পেজ · দরখাস্ত · Application · চিঠি · CV
 *  সব টেমপ্লেটে একই এডিটর আর একই সব টুল (টেবিল, ফর্মুলা, হেডার, সই, সিল, PDF/Word …)।
 * ===================================================================== */
(function () {
  'use strict';
  if (typeof S === 'undefined' || typeof newDocument !== 'function' || typeof mkHeader !== 'function') return;
  var LL = function (en, bn) { return S.lang === 'bn' ? bn : en; };
  var F = function (k, l, v, s, b) { return { id: uid('f'), k: k, l: l, v: v, s: s, b: b ? 1 : 0 }; };
  var Hc = function (s) { return mkCell(s, { v: 'm', a: 'c', b: 1 }); };
  var C0 = function (s, o) { return mkCell(s == null ? '' : s, Object.assign({ v: 'm', a: 'c' }, o || {})); };
  var merged = function (txt, span, o) { var a = [mkCell(txt, Object.assign({ v: 'm', cs: span }, o || {}))]; for (var i = 1; i < span; i++) a.push(mkCell('', { m: 1 })); return a; };
  var W = function (doc) { return PW - 2 * doc.m.s; };
  function setTitle(doc, html, intro) {
    var els = doc.els || [];
    var t = els.filter(function (e) { return e.type === 'text'; });
    if (t[0]) t[0].html = html;
    if (t[1] && intro != null) t[1].html = intro;
  }

  /* ---------- Bill (বিল) ---------- */
  function buildBill(doc, name, proj) {
    var w = W(doc), hdr = mkHeader(doc, w);
    hdr.fields = [F('qno', 'Bill No:', '', 'f', 1), F('date', 'Date:', fmtDate(doc.dateISO), 'f', 1), F('client', '', proj || name || 'Client Name', 'f', 1), F('loc', '', 'Address', 'f', 1)];
    var title = mkTextEl(doc, w, '<b>BILL</b>', 22, 'c');
    var subj = Object.assign(mkTextEl(doc, w, '<b>Subject: …… Bill.</b>', 13, 'l'), { subj: 1 });
    var d = w - 42 - 58 - 58 - 72 - 100 - 108, cols = [42, d, 58, 58, 72, 100, 108];
    var rows = [{ h: 30, cells: [Hc('Sl.'), Hc('Description'), Hc('Unit'), Hc('Qty'), Hc('Rate'), Hc('Amount'), Hc('Total Amount')] }];
    for (var i = 1; i <= 3; i++) { var r = i + 1; rows.push({ h: 30, cells: [C0(('0' + i).slice(-2)), C0('', { a: 'l' }), C0(''), C0(''), C0('', { n: 1 }), C0('=D' + r + '*E' + r, { n: 1 }), C0('=F' + r, { n: 1, b: 1 })] }); }
    rows.push({ h: 28, cells: merged('Grand Total =', 6, { a: 'r', b: 1 }).concat([C0('=AUTOSUM()', { n: 1, b: 1 })]) });
    var tbl = { id: uid('e'), type: 'table', x: doc.m.s, y: 0, w: w, z: 2, fs: 12, t: { cols: cols, rows: rows, hr: 1, dec: S.cfg.dec === 0 ? 0 : 2, nb: 0 } };
    var inw = mkWordsEl(doc, w, tbl.id, rows[rows.length - 1].cells[6].id); inw.lang = 'en';
    doc.kind = 'bill'; doc.els = [title, hdr, subj, tbl, inw, mkSigEl(doc, w)]; doc.sealPending = true; S.tidy = true;
  }
  /* ---------- Measurement (মেজারমেন্ট, ফুট-ইঞ্চি) ---------- */
  function buildMeas(doc, name, proj) {
    var w = W(doc);
    var title = mkTextEl(doc, w, '<b>' + esc(proj || name || 'Client / Project Name') + '</b>', 20, 'c');
    var sub = mkTextEl(doc, w, '<b>Measurement</b>', 15, 'c');
    var hdr = mkHeader(doc, w);
    hdr.fields = [F('qno', 'Meas. No:', '', 'l', 1), F('date', 'Date:', fmtDate(doc.dateISO), 'r', 1)];
    var d = w - 38 - 74 - 74 - 48 - 54 - 40 - 92, cols = [38, d, 74, 74, 48, 54, 40, 92];
    var rows = [{ h: 32, cells: [Hc('SL'), Hc('Description / Item'), Hc('Length (ft-in)'), Hc('Width (ft-in)'), Hc('Nos'), Hc('Qty (Pcs)'), Hc('Op'), Hc('Area (Sft)')] }];
    var sec = function (txt) { rows.push({ h: 26, cells: merged(txt, 8, { a: 'l', b: 1 }) }); };
    var item = function (n, op) { var r = rows.length + 1; rows.push({ h: 26, cells: [C0(n), C0('', { a: 'l' }), C0(''), C0(''), C0(''), C0(''), C0(op || '+', { b: 1 }), C0('=C' + r + '*D' + r + '*IFZERO(E' + r + ',1)*IFZERO(F' + r + ',1)', { n: 1 })] }); };
    sec('1. ……'); item('(i)'); item('(ii)'); item('(iii)');
    sec('2. ……'); item('(i)'); item('(ii)', '−');
    rows.push({ h: 28, cells: merged('GRAND TOTAL (Sft) =', 7, { a: 'r', b: 1 }).concat([C0('=AUTORUNOP()', { n: 1, b: 1 })]) });
    var tbl = { id: uid('e'), type: 'table', x: doc.m.s, y: 0, w: w, z: 2, fs: 12, t: { cols: cols, rows: rows, hr: 1, dec: 2, nb: 0 } };
    doc.kind = 'meas'; doc.els = [title, sub, hdr, tbl, mkSigEl(doc, w)]; doc.sealPending = true; S.tidy = true;
  }
  window.SCSB_build = { bill: buildBill, meas: buildMeas };

  /* ---------- Letter (চিঠি / আবেদন) ---------- */
  function buildLetter(doc) {
    var w = W(doc), hdr = mkHeader(doc, w);
    hdr.fields = [F('qno', 'Ref No:', '', 'l', 1), F('date', 'Date:', fmtDate(doc.dateISO), 'r'), F('to', 'To,', '', 'f'), F('attn', '', 'Designation', 'f'), F('client', '', 'Organization Name', 'f', 1), F('loc', '', 'Address', 'f')];
    var subj = Object.assign(mkTextEl(doc, w, '<b>Subject: ……</b>', 13, 'l'), { subj: 1 });
    var body = mkTextEl(doc, w, 'Dear Sir / Madam,<br><br>Write your letter here…<br><br>Thank you.', 13, 'l');
    var sig = mkSigEl(doc, w); sig.count = 1;
    doc.kind = 'letter'; doc.els = [hdr, subj, body, sig]; S.tidy = true;
  }
  /* ---------- CV / Resume (সিভি) ---------- */
  function buildCV(doc) {
    var w = W(doc);
    var name = mkTextEl(doc, w, '<b>YOUR FULL NAME</b>', 24, 'c');
    var contact = mkTextEl(doc, w, 'Address · Mobile: 01XXXXXXXXX · Email: you@example.com', 12, 'c');
    var sec = function (t) { return mkTextEl(doc, w, '<b><u>' + t + '</u></b>', 14, 'l'); };
    var obj = mkTextEl(doc, w, 'A short summary of your goal and strengths…', 12.5, 'l');
    var tb = function (head, n) {
      var cw = Math.floor(w / head.length), cols = head.map(function () { return cw; }); cols[cols.length - 1] = w - cw * (head.length - 1);
      var rows = [{ h: 28, cells: head.map(function (h) { return Hc(h); }) }];
      for (var i = 0; i < n; i++) rows.push({ h: 26, cells: head.map(function () { return C0(''); }) });
      return { id: uid('e'), type: 'table', x: doc.m.s, y: 0, w: w, z: 2, fs: 12, t: { cols: cols, rows: rows, hr: 1, dec: 2, nb: 0 } };
    };
    var exp = mkTextEl(doc, w, '<b>Job Title</b> — Organization (Year – Year)<br>• Responsibility / achievement<br>• Responsibility / achievement', 12.5, 'l');
    var skills = mkTextEl(doc, w, '• Skill one<br>• Skill two<br>• Computer: MS Office, …<br>• Language: Bangla, English', 12.5, 'l');
    var pers = tb(['Item', 'Details'], 0);
    pers.t.rows = pers.t.rows.concat([{ h: 26, cells: [C0("Father's Name", { a: 'l' }), C0('', { a: 'l' })] }, { h: 26, cells: [C0("Mother's Name", { a: 'l' }), C0('', { a: 'l' })] }, { h: 26, cells: [C0('Date of Birth', { a: 'l' }), C0('', { a: 'l' })] }, { h: 26, cells: [C0('Nationality', { a: 'l' }), C0('Bangladeshi', { a: 'l' })] }, { h: 26, cells: [C0('Permanent Address', { a: 'l' }), C0('', { a: 'l' })] }]);
    pers.t.cols = [Math.round(w * 0.32), w - Math.round(w * 0.32)];
    var decl = mkTextEl(doc, w, 'I hereby declare that the information given above is true and correct to the best of my knowledge.', 12.5, 'l');
    var sig = mkSigEl(doc, w); sig.count = 1; if (sig.list && sig.list[0]) { sig.list[0].title = ''; sig.list[0].name = 'YOUR NAME'; sig.list[0].designation = ''; sig.list[0].org = ''; }
    doc.kind = 'cv'; doc.els = [name, contact, sec('Career Objective'), obj, sec('Educational Qualification'), tb(['Exam / Degree', 'Institution', 'Board / University', 'Year', 'Result'], 3), sec('Work Experience'), exp, sec('Skills'), skills, sec('Personal Information'), pers, sec('Declaration'), decl, sig];
    S.tidy = true;
  }


  /* ---------- দরখাস্ত (বাংলা) ---------- */
  function buildDarkhast(doc) {
    var w = W(doc);
    var date = mkTextEl(doc, w, 'তারিখ: ' + fmtDate(doc.dateISO), 13, 'l');
    var to = mkTextEl(doc, w, 'বরাবর,<br>প্রধান শিক্ষক / ব্যবস্থাপক<br>প্রতিষ্ঠানের নাম<br>ঠিকানা', 14, 'l');
    var subj = Object.assign(mkTextEl(doc, w, '<b>বিষয়: ……………………… এর জন্য আবেদন।</b>', 14, 'l'), { subj: 1 });
    var body = mkTextEl(doc, w, 'জনাব,<br>বিনীত নিবেদন এই যে, আমি ……………………………………………………………………………<br><br>অতএব, মহোদয়ের নিকট আকুল আবেদন, ……………………………………………… দিয়ে বাধিত করবেন।', 14, 'l');
    var end = mkTextEl(doc, w, 'নিবেদক,<br><br><br>নাম: ………………<br>ঠিকানা: ………………<br>মোবাইল: ………………', 14, 'l');
    doc.kind = 'darkhast'; doc.els = [date, to, subj, body, end]; S.tidy = true;
  }
  /* ---------- Application (English) ---------- */
  function buildApplication(doc) {
    var w = W(doc);
    var date = mkTextEl(doc, w, 'Date: ' + fmtDate(doc.dateISO), 13, 'l');
    var to = mkTextEl(doc, w, 'To<br>The Manager / Principal<br>Organization Name<br>Address', 13, 'l');
    var subj = Object.assign(mkTextEl(doc, w, '<b>Subject: Application for ……………………</b>', 13, 'l'), { subj: 1 });
    var body = mkTextEl(doc, w, 'Dear Sir / Madam,<br><br>With due respect, I would like to state that ……………………………………………………………<br><br>I therefore request you to kindly ……………………………………… and oblige thereby.', 13, 'l');
    var end = mkTextEl(doc, w, 'Yours faithfully,<br><br><br>Name: ………………<br>Address: ………………<br>Mobile: ………………', 13, 'l');
    doc.kind = 'application'; doc.els = [date, to, subj, body, end]; S.tidy = true;
  }

  var TPL = {
    blank:       { ic: '📄', en: 'Blank page', bn: 'ফাঁকা পেজ', den: 'Start from an empty page and add anything', dbn: 'খালি পেজে নিজের মতো লিখুন' },
    darkhast:    { ic: '📝', en: 'Darkhast (Bangla application)', bn: 'দরখাস্ত (বাংলা)', den: 'To, subject, body, applicant — in Bangla', dbn: 'বরাবর, বিষয়, মূল লেখা, নিবেদক' },
    application: { ic: '🗂️', en: 'Application (English)', bn: 'Application (ইংরেজি)', den: 'Job / leave / any application in English', dbn: 'চাকরি, ছুটি বা যেকোনো আবেদন — ইংরেজিতে' },
    letter:      { ic: '✉️', en: 'Letter', bn: 'চিঠি', den: 'Header, to, subject, body, signature', dbn: 'হেডার, প্রাপক, বিষয়, মূল লেখা, স্বাক্ষর' },
    cv:          { ic: '👤', en: 'CV / Resume', bn: 'সিভি / রেজিউমি', den: 'Objective, education, experience, skills, personal info', dbn: 'উদ্দেশ্য, শিক্ষা, অভিজ্ঞতা, দক্ষতা, ব্যক্তিগত তথ্য' }
  };
  window.MW_TPL_NEXT = null;
  var _newDoc = newDocument;
  newDocument = function (tpl, name, proj) {
    var want = tpl;
    if (tpl === 'std' && window.MW_TPL_NEXT) { want = window.MW_TPL_NEXT; window.MW_TPL_NEXT = null; }
    if (want === 'bill' || want === 'meas' || want === 'letter' || want === 'cv' || want === 'darkhast' || want === 'application') {
      var d = _newDoc('blank');
      ({ bill: buildBill, meas: buildMeas, letter: buildLetter, cv: buildCV, darkhast: buildDarkhast, application: buildApplication })[want](d, name, proj);
      return d;
    }
    if (want === 'quotation' || want === 'workorder') {
      var q = _newDoc('std'); q.kind = want;
      if (want === 'quotation') setTitle(q, '<b><u>QUOTATION</u></b>', 'Dear Sir,<br>With reference to your inquiry, we are pleased to submit our quotation for the following work:');
      else setTitle(q, '<b><u>WORK ORDER</u></b>', 'Dear Sir,<br>We are pleased to issue this work order for the following work as per the terms below:');
      return q;
    }
    var o = _newDoc(want === 'std' ? 'std' : want); o.kind = want === 'std' ? 'doc' : (o.kind || 'doc');
    return o;
  };

  /* ---------- "নতুন ডকুমেন্ট": আগে ধরন, তারপর কোথায় ---------- */
  var css = document.createElement('style');
  css.textContent = '.mwtpl{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;margin-top:10px}' +
    '.mwtpl button{display:flex;gap:10px;align-items:flex-start;text-align:left;border:1px solid var(--line);background:var(--card);border-radius:14px;padding:10px 12px;cursor:pointer}' +
    '.mwtpl button:hover{border-color:var(--pink);background:var(--pink-50)}.mwtpl .e{font-size:22px;line-height:1}.mwtpl b{display:block;font-size:14px}.mwtpl small{color:var(--ink2);font-size:11.5px;line-height:1.35}' +
    '.mwwhere{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center}.mwwhere label{font-weight:700}';
  document.head.appendChild(css);
  function create(k) {
    showLoad('…');
    api('peekNextNo').then(function (no) { S.info = S.info || {}; S.info.nextNo = no; }).catch(function () {}).then(function () {
      hideLoad(); S.tidy = false; window.MW_TPL_NEXT = null; var d = newDocument(k); loadDoc(d, false);
    });
  }
  startNew = function () {
    var go = function () {
      var h = '<h3>' + esc(LL('New document', 'নতুন ডকুমেন্ট')) + '</h3><div class="muted">' + esc(LL('Choose how to start — every one has the same full set of tools.', 'কীভাবে শুরু করবেন বাছুন — সবগুলোতে একই সব টুল থাকে।')) + '</div><div class="mwtpl">' +
        Object.keys(TPL).map(function (k) { var x = TPL[k]; return '<button data-mwt="' + k + '"><span class="e">' + x.ic + '</span><span><b>' + esc(LL(x.en, x.bn)) + '</b><small>' + esc(LL(x.den, x.dbn)) + '</small></span></button>'; }).join('') +
        '</div><div class="mwwhere"><label><input type="checkbox" id="mwInFolder"> ' + esc(LL('Put it inside a folder / sub-folder', 'ফোল্ডার / সাব-ফোল্ডারের ভেতরে রাখুন')) + '</label></div>' +
        '<div class="foot"><button class="btn" data-mwt="">' + esc(t('cancel')) + '</button></div>';
      var m = modal(h);
      m.box.addEventListener('click', function (e) {
        var b = e.target.closest('[data-mwt]'); if (!b) return;
        var k = b.getAttribute('data-mwt'), inF = m.box.querySelector('#mwInFolder'); inF = inF && inF.checked;
        m.close(); if (!k) return;
        if (inF) { window.MW_TPL_NEXT = k === 'std' ? null : k; return pickCompanyForNew(); }
        create(k);
      });
    };
    if (S.dirty) confirmBox(t('confirmNew'), t('cont')).then(function (ok) { if (ok) go(); }); else go();
  };
})();
