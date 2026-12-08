/* =====================================================================
 *  DOCUMENTS — একটাই অ্যাপ: কোটেশন, ওয়ার্ক অর্ডার, বিল, মেজারমেন্ট, চিঠি/সাধারণ
 *  A4 পেজ, নিজের ডিজাইন করা হেডার (একাধিক, একটা ডিফল্ট), টেবিল (ফর্মুলা, ভ্যাট),
 *  কথায় টাকা, শর্তাবলী, স্বাক্ষর, সিল, ছবি — প্রিন্ট / PDF / শেয়ার, ফোল্ডার, টেমপ্লেট।
 * ===================================================================== */
import { MW, $, $$, esc, ic, L, uid, num, clone, debounce, today, fmtDate, fmtNum, money, toast, errMsg, sheet, menu, confirmBox, promptBox, DB, onData, getSetting, setSetting, pickFile, uploadImage, printHTML, download, toCSV, isAdmin, loading, LS } from '../core.js';
import { amountWords, computeTable, colName } from '../lib.js';

const APP = 'docs';
/* ---------------- document types ---------------- */
export const DTYPES = {
  quotation: { icon: 'receipt', color: '#e5007d', en: 'Quotation', bn: 'কোটেশন', prefix: 'SCSQ', fmt: '{P}{YYYY}{MM}-{N}', docTitle: 'QUOTATION', refLabel: 'Ref:', intro: 'We are pleased to submit our quotation for the work mentioned below. We hope you will find our rates reasonable.' },
  workorder: { icon: 'clipboard', color: '#2563eb', en: 'Work Order', bn: 'ওয়ার্ক অর্ডার', prefix: 'SCSWO', fmt: '{P} No:{YYYY}-{MM}-{N}', docTitle: '', refLabel: '', intro: 'With reference to the above subject, we are submitting the following for your kind consideration and work order.' },
  bill: { icon: 'cash', color: '#d97706', en: 'Bill', bn: 'বিল', prefix: 'SCSB', fmt: '{P}{YYYY}{MM}-{N}', docTitle: 'BILL', refLabel: 'Bill No:', intro: '' },
  measurement: { icon: 'ruler', color: '#0891b2', en: 'Measurement', bn: 'মেজারমেন্ট', prefix: 'SCSM', fmt: '{P}{YYYY}{MM}-{N}', docTitle: 'MEASUREMENT SHEET', refLabel: 'Ref:', intro: '' },
  letter: { icon: 'file', color: '#7c3aed', en: 'Letter / General', bn: 'চিঠি / সাধারণ', prefix: 'SCSW', fmt: '{P}{YYYY}{MM}-{N}', docTitle: '', refLabel: 'Ref:', intro: '' }
};
export const dtName = (t) => { const d = DTYPES[t] || DTYPES.letter; return L(d.en, d.bn); };
export const dtOf = (r) => (r && r.data && DTYPES[r.data.dtype]) ? r.data.dtype : 'letter';
const DEFAULT_TERMS = [
  'Price is valid for 30 days from the date of this quotation.',
  'VAT & Tax will be applicable as per government rules.',
  'Payment: 50% advance with work order, balance after completion.',
  'Work will start within 7 days of receiving the work order.'
];
const BASE_CFG = {
  vat: 0, ait: 0, decimals: 2, grouping: '', currency: 'Taka', wordsLang: 'en', wordsSys: 'bd', wordsPrefix: 'In Words:',
  termsTitle: 'Terms & Conditions', terms: DEFAULT_TERMS, signatories: null,
  margins: { t: 0.8, b: 0.8, s: 0.7 }, font: 'Hind Siliguri', fontSize: 13, lineHeight: 1.45,
  pageNo: true, autoSave: true, lockOnFinal: true, greeting: 'Dear Sir,', closing: 'Thanking you,',
  headers: [], types: {}
};
/** সব সেটিংস (একটাই অ্যাপ) */
export function docsCfg() { return getSetting('app:' + APP, BASE_CFG); }
/** নির্দিষ্ট ডকুমেন্ট টাইপের জন্য মিলানো সেটিংস */
export function appCfg(dtype) {
  const c = docsCfg(); const t = DTYPES[dtype] || DTYPES.letter; const o = (c.types || {})[dtype] || {};
  return Object.assign({}, c, { dtype, prefix: t.prefix, numFormat: t.fmt, digits: 3, startSeq: 1, docTitle: t.docTitle, refLabel: t.refLabel, intro: t.intro }, o);
}
async function saveCfg(patch) { const c = docsCfg(); await setSetting('app:' + APP, Object.assign({}, c, patch)); }

/* ---------------- headers (নিজে ডিজাইন করা) ---------------- */
export function headers() { return docsCfg().headers || []; }
export function defaultHeader() { const h = headers(); return h.find(x => x.default) || null; }
function emptyHeader(n) {
  return { id: uid().slice(0, 8), name: L('Header', 'হেডার') + ' ' + n, default: false, mode: 'design',
    logo: '', logoPos: 'left', logoH: 20, title: '', titleSize: 26, titleColor: '#111111', titleFont: 'Hind Siliguri', titleBold: true,
    sub: '', subSize: 13, subColor: '#444444', info: '', infoSize: 11, infoColor: '#333333', infoPos: 'right',
    align: 'left', line: true, lineColor: '#111111', lineW: 2, bg: '', top: 8, gap: 5,
    footer: '', footerSize: 10, footerColor: '#444444', footerLine: true,
    img: '', footImg: '', pad: '', padT: 1.7, padB: 1.0 };
}
async function saveHeaders(list) { await saveCfg({ headers: list }); }

/* ---------------- block catalogue ---------------- */
const BLOCKS = {
  header: { icon: 'clipboard', en: 'Ref, Date, To, Subject', bn: 'রেফ, তারিখ, প্রাপক, বিষয়' },
  title: { icon: 'text', en: 'Title', bn: 'শিরোনাম' },
  text: { icon: 'words', en: 'Text / Paragraph', bn: 'লেখা / প্যারাগ্রাফ' },
  table: { icon: 'table', en: 'Table (with formulas)', bn: 'টেবিল (ফর্মুলাসহ)' },
  words: { icon: 'cash', en: 'Amount in words', bn: 'কথায় টাকা' },
  terms: { icon: 'list', en: 'Terms & conditions', bn: 'শর্তাবলী' },
  sign: { icon: 'pen', en: 'Signatures', bn: 'স্বাক্ষর' },
  seal: { icon: 'stamp', en: 'Seal / Stamp', bn: 'সিল / স্ট্যাম্প' },
  image: { icon: 'image', en: 'Image', bn: 'ছবি' },
  spacer: { icon: 'space', en: 'Empty space', bn: 'ফাঁকা জায়গা' },
  pagebreak: { icon: 'file', en: 'Page break', bn: 'নতুন পেজ' }
};
const COL_TYPES = [['sl', 'SL (auto)', 'ক্রমিক (অটো)'], ['text', 'Text', 'লেখা'], ['num', 'Number', 'সংখ্যা'], ['mul', 'Multiplier (Qty/Rate/L/W/H)', 'গুণক (পরিমাণ/দর/মাপ)'], ['prod', 'Auto product (Amount/Qty)', 'অটো গুণফল (টাকা/পরিমাণ)']];
const FONTS = ['Hind Siliguri', 'Noto Sans Bengali', 'Noto Serif Bengali', 'Tiro Bangla', 'Anek Bangla', 'Inter', 'Roboto', 'Times New Roman', 'Arial', 'Georgia'];

function newBlock(type, cfg, dt) {
  const id = uid().slice(0, 8);
  switch (type) {
    case 'header': return { id, type, to: 'To\nThe Managing Director\n\n', attn: '', subject: '', showDate: true, refLabel: cfg.refLabel };
    case 'title': return { id, type, text: cfg.docTitle || 'TITLE', size: 20, align: 'center', bold: true, underline: true, boxed: false };
    case 'text': return { id, type, text: '', size: 0, align: 'justify' };
    case 'table': return tableFor(dt === 'measurement' ? 'measurement' : 'quotation', cfg, id);
    case 'words': return { id, type, prefix: cfg.wordsPrefix, lang: cfg.wordsLang, sys: cfg.wordsSys, currency: cfg.currency, suffix: 'Only', bold: true };
    case 'terms': return { id, type, title: cfg.termsTitle, items: (cfg.terms || []).slice(), style: 'num', size: 0 };
    case 'sign': return { id, type, items: defaultSigs(cfg, dt), gap: 18, line: true };
    case 'seal': return { id, type, src: (MW.sys.seals[0] && MW.sys.seals[0].url) || '', size: 32, align: 'left', x: 6, y: -30, opacity: 0.92, rotate: 0 };
    case 'image': return { id, type, src: '', width: 60, align: 'center', caption: '' };
    case 'spacer': return { id, type, h: 10 };
    case 'pagebreak': return { id, type };
  }
}
function defaultSigs(cfg, dt) {
  const s = cfg.signatories || MW.sys.signatories || [];
  if (dt === 'bill' || dt === 'measurement') return [{ label: 'Prepared By', name: '', des: '' }, { label: 'Checked By', name: '', des: '' }, { label: 'Approved By', name: '', des: '' }];
  return s.length ? clone(s).map(x => Object.assign({ label: '' }, x)) : [{ label: '', name: '', des: 'Proprietor', company: MW.sys.company.name }];
}
function tableFor(kind, cfg, id) {
  if (kind === 'measurement') return {
    id, type: 'table', size: 0,
    cols: [{ h: 'SL', t: 'sl', w: 6, a: 'c' }, { h: 'Description', t: 'text', w: 34, a: 'l' }, { h: 'No.', t: 'mul', w: 8, a: 'c' }, { h: 'Length', t: 'mul', w: 10, a: 'c' }, { h: 'Width', t: 'mul', w: 10, a: 'c' }, { h: 'Height', t: 'mul', w: 10, a: 'c' }, { h: 'Quantity', t: 'prod', w: 12, a: 'r', total: true }, { h: 'Unit', t: 'text', w: 10, a: 'c' }],
    rows: [{ c: ['', '', '', '', '', '', '', ''] }, { c: ['', '', '', '', '', '', '', ''] }],
    showSub: false, adj: [], grandLabel: 'Total Quantity', showGrand: true, hdrBg: '#f1f5f9'
  };
  const adj = []; if (num(cfg.vat)) adj.push({ label: 'VAT ' + num(cfg.vat) + '%', mode: 'pct', value: num(cfg.vat), sign: 1 });
  if (num(cfg.ait)) adj.push({ label: 'AIT ' + num(cfg.ait) + '%', mode: 'pct', value: num(cfg.ait), sign: 1 });
  return {
    id, type: 'table', size: 0,
    cols: [{ h: 'SL', t: 'sl', w: 6, a: 'c' }, { h: 'Description of Work', t: 'text', w: 44, a: 'l' }, { h: 'Unit', t: 'text', w: 9, a: 'c' }, { h: 'Qty', t: 'mul', w: 10, a: 'c' }, { h: 'Rate', t: 'mul', w: 13, a: 'r' }, { h: 'Amount (Tk)', t: 'prod', w: 18, a: 'r' }],
    rows: [{ c: ['', '', '', '', '', ''] }, { c: ['', '', '', '', '', ''] }, { c: ['', '', '', '', '', ''] }],
    showSub: adj.length > 0, adj, grandLabel: 'Grand Total', showGrand: true, hdrBg: '#f1f5f9'
  };
}
function pageDefaults(cfg) { return { header: '', margins: clone(cfg.margins), font: cfg.font, size: cfg.fontSize, lh: cfg.lineHeight, pageNo: cfg.pageNo !== false }; }
function templateDoc(dt, cfg, kind) {
  const B = (t) => newBlock(t, cfg, dt);
  const page = pageDefaults(cfg); // ডিফল্ট: কোনো হেডার নেই
  let blocks;
  if (kind === 'blank') blocks = [B('header'), Object.assign(B('text'), { text: '' }), B('sign')];
  else if (dt === 'letter') blocks = [B('header'), Object.assign(B('text'), { text: (cfg.greeting || 'Dear Sir,') + '\n\n' + 'Write your letter here…' + '\n\n' + (cfg.closing || 'Thanking you,') }), B('sign')];
  else if (dt === 'measurement') blocks = [B('title'), B('header'), B('table'), B('sign')];
  else if (dt === 'bill') blocks = [B('title'), B('header'), B('table'), B('words'), B('sign')];
  else {
    blocks = [B('header')];
    if (cfg.docTitle && dt !== 'quotation') blocks.unshift(B('title'));
    blocks.push(Object.assign(B('text'), { text: [cfg.greeting, cfg.intro].filter(Boolean).join('\n\n') }), B('table'), B('words'), B('terms'), Object.assign(B('text'), { text: cfg.closing || 'Thanking you,', align: 'left' }), B('sign'));
  }
  return { v: 2, page, blocks };
}

/* ---------------- numbering (প্রতি টাইপের আলাদা ক্রম) ---------------- */
function fmtNo(fmt, prefix, seq, digits, d) {
  const dt = d ? new Date(d + 'T00:00:00') : new Date();
  return fmt.replace('{P}', prefix).replace('{YYYY}', dt.getFullYear()).replace('{YY}', String(dt.getFullYear()).slice(-2)).replace('{MM}', String(dt.getMonth() + 1).padStart(2, '0')).replace('{N}', String(seq).padStart(digits, '0'));
}
async function nextNo(cfg, date) {
  const rows = (await DB.list(APP)).filter(r => r.kind === 'doc');
  const probe = fmtNo(cfg.numFormat, cfg.prefix, 0, 1, date);
  const pre = probe.slice(0, probe.lastIndexOf('0')); // everything before {N}
  let max = num(cfg.startSeq) - 1;
  rows.forEach(r => { const n = r.ref_no || ''; if (n.startsWith(pre)) { const m = n.slice(pre.length).match(/^(\d+)/); if (m) max = Math.max(max, +m[1]); } });
  return fmtNo(cfg.numFormat, cfg.prefix, max + 1, num(cfg.digits) || 3, date);
}

/* =====================================================================
 *  MOUNT   #/app/docs[/t/<type>] · /new[/<type>[/tpl:<id>|p:<id>]] · /doc/<id> · /settings · /headers
 * ===================================================================== */
export async function mount(el, ctx) {
  const p = ctx.params;
  if (p[0] === 'settings') return settingsView(el, ctx);
  if (p[0] === 'headers') return headersView(el, ctx);
  if (p[0] === 'new') return newDoc(el, ctx, p[1] || '', p[2] || '');
  if (p[0] === 'doc' && p[1]) return editor(el, ctx, p[1]);
  return listView(el, ctx, p[0] === 't' ? p[1] : '');
}

/* =====================================================================
 *  LIST / FOLDERS / TEMPLATES
 * ===================================================================== */
const ST = { tab: 'docs', q: '', status: '', folder: '', month: '', type: '' };
async function listView(el, ctx, typeArg) {
  const st = ST; if (typeArg !== undefined && typeArg !== '') st.type = DTYPES[typeArg] ? typeArg : '';
  const listMenu = () => menu([
    { icon: 'plus', label: L('New document', 'নতুন ডকুমেন্ট'), run: () => ctx.go('#/app/docs/new') },
    { icon: 'layers', label: L('My templates', 'আমার টেমপ্লেট'), run: () => { st.tab = 'tpl'; draw(); } },
    { icon: 'folder', label: L('Folders', 'ফোল্ডার'), run: () => { st.tab = 'folders'; draw(); } },
    { icon: 'text', label: L('Headers (design / choose)', 'হেডার (ডিজাইন / বাছাই)'), run: () => ctx.go('#/app/docs/headers') },
    '-',
    { icon: 'download', label: L('Export list (CSV / Excel)', 'তালিকা এক্সপোর্ট (CSV / এক্সেল)'), run: exportCsv },
    { icon: 'briefcase', label: L('Projects & accounts', 'প্রজেক্ট ও হিসাব'), run: () => ctx.go('#/app/projects') },
    { icon: 'gear', label: L('System settings', 'সিস্টেম সেটিংস'), run: () => ctx.go('#/settings') }
  ], L('Documents', 'ডকুমেন্ট'));
  ctx.setTop({ title: L('Documents', 'ডকুমেন্ট'), sub: MW.sys.company.name || '', back: '#/', gear: () => ctx.go('#/app/docs/settings'), more: listMenu });
  el.innerHTML = `<div class="pad docs-list">
    <div class="tabs" id="dTabs"><button data-t="docs">${ic('file')} ${L('Documents', 'ডকুমেন্ট')}</button><button data-t="folders">${ic('folder')} ${L('Folders', 'ফোল্ডার')}</button><button data-t="tpl">${ic('layers')} ${L('Templates', 'টেমপ্লেট')}</button></div>
    <div id="dBody"></div></div>
    <button class="fab" id="fabNew" aria-label="New">${ic('plus')}<span>${L('New', 'নতুন')}</span></button>`;
  $('#fabNew', el).onclick = () => ctx.go('#/app/docs/new' + (st.type ? '/' + st.type : ''));
  const tabs = $$('#dTabs button', el);
  async function draw() {
    tabs.forEach(b => b.classList.toggle('on', b.dataset.t === st.tab));
    const body = $('#dBody', el); if (!body) return;
    let rows = DB.peek(APP) || null;
    if (!rows) body.innerHTML = '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
    try { rows = await DB.list(APP); } catch (e) { if (!rows) { body.innerHTML = `<div class="empty">${esc(errMsg(e))}</div>`; return; } }
    if (st.tab === 'docs') drawDocs(body, rows.filter(r => r.kind === 'doc'), ctx, st, draw);
    else if (st.tab === 'folders') drawFolders(body, rows.filter(r => r.kind === 'doc'), ctx, st, () => { st.tab = 'docs'; draw(); });
    else drawTemplates(body, rows.filter(r => r.kind === 'tpl'), ctx, draw);
  }
  async function exportCsv() { const rows = (await DB.list(APP)).filter(r => r.kind === 'doc' && (!st.type || dtOf(r) === st.type)); download('documents-' + today() + '.csv', toCSV([['Type', 'No', 'Date', 'Subject', 'Company', 'Project', 'Amount', 'Status'], ...rows.map(r => [dtName(dtOf(r)), r.ref_no, r.doc_date, r.title, r.folder, r.subfolder, r.amount, r.status])]), 'text/csv'); }
  tabs.forEach(b => b.onclick = () => { st.tab = b.dataset.t; draw(); });
  await draw();
  const off = onData((ev) => { if (ev.remote && (ev.type === 'delete' || (ev.rec && ev.rec.app === APP))) draw(); });
  return { unmount: off };
}

function statusChip(r) { return r.status === 'final' ? `<span class="chip ok sm">${ic('lock')}${L('Final', 'ফাইনাল')}</span>` : `<span class="chip sm">${L('Draft', 'ড্রাফট')}</span>`; }
const typeBadge = (t) => { const d = DTYPES[t] || DTYPES.letter; return `<span class="tbadge" style="--c:${d.color}">${ic(d.icon)}${esc(L(d.en, d.bn))}</span>`; };

function drawDocs(body, docs, ctx, st, redraw) {
  const folders = [...new Set(docs.map(d => d.folder).filter(Boolean))].sort();
  const cnt = {}; docs.forEach(d => { const t = dtOf(d); cnt[t] = (cnt[t] || 0) + 1; });
  body.innerHTML = `<div class="chips-scroll typechips" id="fTy"><button class="chip ${!st.type ? 'on' : ''}" data-ty="">${L('All', 'সব')} <i>${docs.length}</i></button>${Object.keys(DTYPES).map(t => `<button class="chip ${st.type === t ? 'on' : ''}" data-ty="${t}" style="--c:${DTYPES[t].color}">${ic(DTYPES[t].icon)}${esc(dtName(t))} <i>${cnt[t] || 0}</i></button>`).join('')}</div>
    <div class="toolbar">
      <div class="searchbox">${ic('search')}<input class="inp" id="fq" placeholder="${L('Search number, subject, company…', 'নম্বর, বিষয়, কোম্পানি খুঁজুন…')}" value="${esc(st.q)}"></div>
      <select class="inp" id="fSt"><option value="">${L('All status', 'সব স্ট্যাটাস')}</option><option value="draft">${L('Draft', 'ড্রাফট')}</option><option value="final">${L('Final', 'ফাইনাল')}</option></select>
      <select class="inp" id="fFo"><option value="">${L('All folders', 'সব ফোল্ডার')}</option>${folders.map(f => `<option>${esc(f)}</option>`).join('')}</select>
      <input class="inp" type="month" id="fMo" value="${esc(st.month)}">
    </div>
    <div class="stats" id="fStats"></div><div id="fList" class="dlist"></div>`;
  $('#fSt', body).value = st.status; $('#fFo', body).value = st.folder;
  const render = () => {
    const q = st.q.toLowerCase();
    const list = docs.filter(d => (!st.type || dtOf(d) === st.type) && (!st.status || (st.status === 'final' ? d.status === 'final' : d.status !== 'final')) && (!st.folder || d.folder === st.folder) && (!st.month || (d.doc_date || '').startsWith(st.month)) && (!q || [d.ref_no, d.title, d.folder, d.subfolder].join(' ').toLowerCase().includes(q)))
      .sort((a, b) => (b.doc_date || '').localeCompare(a.doc_date || '') || (b.updated_at || '').localeCompare(a.updated_at || ''));
    const total = list.reduce((s, d) => s + (dtOf(d) === 'measurement' ? 0 : num(d.amount)), 0);
    $('#fStats', body).innerHTML = `<div class="stat"><small>${L('Documents', 'ডকুমেন্ট')}</small><b>${list.length}</b></div><div class="stat"><small>${L('Final', 'ফাইনাল')}</small><b>${list.filter(d => d.status === 'final').length}</b></div><div class="stat"><small>${L('Total value', 'মোট মূল্য')}</small><b>${money(total)}</b></div>`;
    $('#fList', body).innerHTML = list.length ? list.map(d => `<div class="ditem" data-id="${d.id}">
        <a class="di-main" href="#/app/docs/doc/${d.id}"><div class="di-top"><b class="mono">${esc(d.ref_no || '—')}</b>${statusChip(d)}</div>
        <div class="di-title">${esc(d.title || L('(no subject)', '(বিষয় নেই)'))}</div>
        <small>${typeBadge(dtOf(d))} ${esc([d.folder, d.subfolder].filter(Boolean).join(' › ') || '')}</small></a>
        <div class="di-r"><b>${d.amount && dtOf(d) !== 'measurement' ? money(d.amount) : ''}</b><small>${fmtDate(d.doc_date)}</small><button class="ibtn sm" data-act="${d.id}" aria-label="More">${ic('more')}</button></div></div>`).join('')
      : `<div class="empty">${ic('file')}<b>${L('No documents', 'কোনো ডকুমেন্ট নেই')}</b><p>${L('Tap “New” to create one.', '“নতুন” চেপে তৈরি করুন।')}</p></div>`;
    $$('[data-act]', body).forEach(b => b.onclick = (e) => { e.preventDefault(); docMenu(docs.find(d => d.id === b.dataset.act), ctx, redraw); });
  };
  $$('#fTy [data-ty]', body).forEach(b => b.onclick = () => { st.type = b.dataset.ty; $$('#fTy [data-ty]', body).forEach(x => x.classList.toggle('on', x === b)); render(); });
  $('#fq', body).oninput = debounce((e) => { st.q = e.target.value; render(); }, 150);
  $('#fSt', body).onchange = (e) => { st.status = e.target.value; render(); };
  $('#fFo', body).onchange = (e) => { st.folder = e.target.value; render(); };
  $('#fMo', body).onchange = (e) => { st.month = e.target.value; render(); };
  render();
}

async function docMenu(d, ctx, redraw) {
  const v = await menu([
    { icon: 'edit', label: L('Open', 'খুলুন'), value: 'open' },
    { icon: 'copy', label: L('Duplicate as new draft', 'নতুন ড্রাফট হিসেবে কপি'), value: 'dup' },
    { icon: 'refresh', label: L('Convert to another type', 'অন্য টাইপে কপি (যেমন কোটেশন → বিল)'), value: 'conv' },
    { icon: 'folder', label: L('Move to folder', 'ফোল্ডার বদলান'), value: 'move' },
    { icon: 'layers', label: L('Save as template', 'টেমপ্লেট হিসেবে সেভ'), value: 'tpl' },
    '-',
    { icon: 'trash', label: L('Delete', 'মুছুন'), value: 'del', danger: true }
  ], d.ref_no || d.title);
  if (!v) return;
  if (v === 'open') return ctx.go('#/app/docs/doc/' + d.id);
  const full = await DB.get(d.id);
  if (v === 'dup' || v === 'conv') {
    let dt = dtOf(full);
    if (v === 'conv') { const t = await pickType(L('Convert to', 'কোন টাইপে')); if (!t) return; dt = t; }
    const r = await duplicateAs(full, dt); toast(L('Copied', 'কপি হয়েছে'), 'ok'); return ctx.go('#/app/docs/doc/' + r.id);
  }
  if (v === 'move') { const f = await promptBox(L('Folder (company)', 'ফোল্ডার (কোম্পানি)'), full.folder || ''); if (f == null) return; const sf = await promptBox(L('Sub-folder (project)', 'সাব-ফোল্ডার (প্রজেক্ট)'), full.subfolder || ''); if (sf == null) return; full.folder = f.trim(); full.subfolder = sf.trim(); await DB.save(full); toast(L('Moved', 'সরানো হয়েছে'), 'ok'); return redraw(); }
  if (v === 'tpl') { const n = await promptBox(L('Template name', 'টেমপ্লেটের নাম'), full.title || ''); if (!n) return; await DB.save({ app: APP, kind: 'tpl', title: n, data: { doc: full.data.doc, dtype: dtOf(full) } }); toast(L('Template saved', 'টেমপ্লেট সেভ হয়েছে'), 'ok'); return; }
  if (v === 'del') { if (full.status === 'final' && !isAdmin()) return toast(L('Only admin can delete a final document', 'ফাইনাল ডকুমেন্ট শুধু অ্যাডমিন মুছতে পারেন'), 'er'); if (await confirmBox(L('Delete this document permanently?', 'ডকুমেন্টটি স্থায়ীভাবে মুছবেন?'), { danger: true, ok: L('Delete', 'মুছুন') })) { await DB.remove(d.id); toast(L('Deleted', 'মুছে ফেলা হয়েছে')); redraw(); } }
}
/** কপি / টাইপ বদল: নতুন নম্বর, শিরোনাম ও লেবেল নতুন টাইপের মতো */
async function duplicateAs(full, dt) {
  const cfg = appCfg(dt); const n = clone(full); delete n.id; delete n.created_at; delete n.updated_at;
  n.status = 'draft'; n.doc_date = today(); n.data = Object.assign({}, n.data, { dtype: dt });
  if (dt !== dtOf(full)) { const d = n.data.doc; const t = d.blocks.find(x => x.type === 'title'); if (t && cfg.docTitle) t.text = cfg.docTitle; else if (!t && cfg.docTitle) d.blocks.unshift(newBlock('title', cfg, dt)); const h = d.blocks.find(x => x.type === 'header'); if (h) h.refLabel = cfg.refLabel; }
  n.ref_no = await nextNo(cfg, n.doc_date); return DB.save(n);
}
function pickType(title) {
  return menu(Object.keys(DTYPES).map(t => ({ icon: DTYPES[t].icon, label: dtName(t), value: t })), title || L('Document type', 'ডকুমেন্টের ধরন'));
}

function drawFolders(body, docs, ctx, st, openList) {
  const map = {};
  docs.forEach(d => { const f = d.folder || L('(No folder)', '(ফোল্ডার নেই)'); map[f] = map[f] || { n: 0, sum: 0, subs: {} }; map[f].n++; map[f].sum += num(d.amount); if (d.subfolder) map[f].subs[d.subfolder] = (map[f].subs[d.subfolder] || 0) + 1; });
  const names = Object.keys(map).sort();
  body.innerHTML = names.length ? `<div class="folders">${names.map(f => `<div class="fcard"><button class="fc-h" data-f="${esc(f)}">${ic('folder')}<div><b>${esc(f)}</b><small>${map[f].n} ${L('docs', 'টি ডকুমেন্ট')} · ${money(map[f].sum)}</small></div>${ic('next')}</button>
    ${Object.keys(map[f].subs).length ? `<div class="fc-subs">${Object.entries(map[f].subs).map(([s, n]) => `<button class="chip sm" data-f="${esc(f)}" data-s="${esc(s)}">${esc(s)} <i>${n}</i></button>`).join('')}</div>` : ''}</div>`).join('')}</div>`
    : `<div class="empty">${ic('folder')}<b>${L('No folders yet', 'এখনো কোনো ফোল্ডার নেই')}</b><p>${L('Set “Company” in a document to group it here.', 'ডকুমেন্টে “কোম্পানি” দিলে এখানে ফোল্ডার হবে।')}</p></div>`;
  $$('[data-f]', body).forEach(b => b.onclick = () => { st.folder = b.dataset.f.startsWith('(') ? '' : b.dataset.f; st.q = b.dataset.s || ''; openList(); });
}

function drawTemplates(body, tpls, ctx, redraw) {
  body.innerHTML = `<p class="muted">${L('Templates let you start a new document with your own layout. Save any document as a template from its ⋮ menu.', 'টেমপ্লেট থেকে নিজের ডিজাইনে নতুন ডকুমেন্ট শুরু করা যায়। যেকোনো ডকুমেন্টের ⋮ মেনু থেকে টেমপ্লেট হিসেবে সেভ করুন।')}</p>
    <div class="dlist">${tpls.map(t => `<div class="ditem"><a class="di-main" href="#/app/docs/new/${esc((t.data && t.data.dtype) || 'letter')}/tpl:${t.id}"><b>${esc(t.title)}</b><small>${typeBadge((t.data && t.data.dtype) || 'letter')} ${fmtDate(t.updated_at)}</small></a><div class="di-r"><button class="ibtn sm" data-del="${t.id}">${ic('trash')}</button></div></div>`).join('') || `<div class="empty sm">${ic('layers')}<p>${L('No templates yet', 'এখনো কোনো টেমপ্লেট নেই')}</p></div>`}</div>`;
  $$('[data-del]', body).forEach(b => b.onclick = async () => { if (await confirmBox(L('Delete template?', 'টেমপ্লেট মুছবেন?'), { danger: true })) { await DB.remove(b.dataset.del); redraw(); } });
}

/* =====================================================================
 *  NEW DOCUMENT — ১) টাইপ বাছাই ২) কীভাবে শুরু
 * ===================================================================== */
async function newDoc(el, ctx, dt, arg) {
  if (dt && dt.includes(':')) { arg = dt; dt = ''; }
  let project = null;
  if (arg.startsWith('p:')) { try { project = await DB.get(arg.slice(2)); } catch (e) { } }
  const pq = arg ? '/' + arg : '';
  if (!DTYPES[dt]) {
    ctx.setTop({ title: L('New document', 'নতুন ডকুমেন্ট'), back: '#/app/docs' });
    el.innerHTML = `<div class="pad narrow"><h2 class="h2">${L('What do you want to make?', 'কী তৈরি করবেন?')}</h2>${project ? `<p class="muted">${L('Project', 'প্রজেক্ট')}: <b>${esc(project.title)}</b></p>` : ''}
      <div class="typegrid">${Object.keys(DTYPES).map(t => `<a class="tcard" href="#/app/docs/new/${t}${pq}" style="--c:${DTYPES[t].color}"><span class="aicon" style="--c:${DTYPES[t].color}">${ic(DTYPES[t].icon)}</span><b>${esc(dtName(t))}</b></a>`).join('')}</div></div>`;
    return;
  }
  const cfg = appCfg(dt);
  const create = async (doc, extra = {}) => {
    doc.page = Object.assign(pageDefaults(cfg), doc.page || {});
    const rec = Object.assign({ app: APP, kind: 'doc', status: 'draft', doc_date: today(), folder: '', subfolder: '', title: '', amount: 0, data: { doc, dtype: dt } }, extra);
    rec.ref_no = await nextNo(cfg, rec.doc_date);
    const r = await DB.save(rec); history.replaceState(null, '', '#/app/docs/doc/' + r.id); return editor(el, ctx, r.id, r);
  };
  const projExtra = (doc) => { if (!project) return {}; const h = doc.blocks.find(b => b.type === 'header'); if (h) { h.to = 'To\n' + ((project.data && project.data.client) || project.folder || '') + (project.data && project.data.location ? '\n' + project.data.location : ''); h.subject = (dt === 'measurement' ? 'Measurement of ' : dt === 'bill' ? 'Bill for ' : '') + project.title; } return { parent_id: project.id, folder: project.folder || '', subfolder: project.title, title: h ? h.subject : project.title }; };
  if (arg.startsWith('tpl:')) { const t = await DB.get(arg.slice(4)); return create(clone(t.data.doc)); }

  ctx.setTop({ title: L('New ', 'নতুন ') + dtName(dt), back: '#/app/docs/new' + pq });
  const tpls = (await DB.list(APP)).filter(r => r.kind === 'tpl');
  const mine = tpls.filter(t => ((t.data && t.data.dtype) || 'letter') === dt), others = tpls.filter(t => !mine.includes(t));
  el.innerHTML = `<div class="pad narrow"><h2 class="h2">${typeBadge(dt)} ${L('Start with', 'কীভাবে শুরু করবেন')}</h2>${project ? `<p class="muted">${L('Project', 'প্রজেক্ট')}: <b>${esc(project.title)}</b></p>` : ''}
    <div class="choices">
      <button class="choice" data-k="std">${ic('file')}<div><b>${L('Standard layout', 'স্ট্যান্ডার্ড লেআউট')}</b><small>${L('Ready layout for ', 'তৈরি লেআউট: ') + esc(dtName(dt))}</small></div></button>
      <button class="choice" data-k="blank">${ic('space')}<div><b>${L('Blank page', 'খালি পেজ')}</b><small>${L('Ref/To, text and signature only', 'শুধু রেফ/প্রাপক, লেখা আর স্বাক্ষর')}</small></div></button>
      ${[...mine, ...others].map(t => `<button class="choice" data-t="${t.id}">${ic('layers')}<div><b>${esc(t.title)}</b><small>${L('My template', 'আমার টেমপ্লেট')} · ${esc(dtName((t.data && t.data.dtype) || 'letter'))}</small></div></button>`).join('')}
      <button class="choice" data-k="copy">${ic('copy')}<div><b>${L('Copy an existing document', 'আগের ডকুমেন্ট থেকে কপি')}</b><small>${L('e.g. turn a quotation into a bill', 'যেমন কোটেশন থেকে বিল')}</small></div></button>
    </div></div>`;
  $$('.choice', el).forEach(b => b.onclick = async () => {
    try {
      loading(true);
      if (b.dataset.t) { const t = tpls.find(x => x.id === b.dataset.t); const d = clone(t.data.doc); return await create(d, projExtra(d)); }
      if (b.dataset.k === 'copy') { loading(false); return copyFrom(dt, cfg, create, projExtra); }
      const d = templateDoc(dt, cfg, b.dataset.k === 'blank' ? 'blank' : 'std'); await create(d, projExtra(d));
    } catch (e) { toast(errMsg(e), 'er'); } finally { loading(false); }
  });
}
async function copyFrom(dt, cfg, create, projExtra) {
  const all = (await DB.list(APP)).filter(r => r.kind === 'doc');
  const s = sheet({ title: L('Copy from', 'যেখান থেকে কপি'), wide: true, body: `<div class="searchbox">${ic('search')}<input class="inp" id="cq" placeholder="${L('Search…', 'খুঁজুন…')}"></div><div id="cl" class="glist"></div>` });
  const draw = () => {
    const q = s.$('#cq').value.toLowerCase();
    s.$('#cl').innerHTML = all.filter(r => !q || [r.ref_no, r.title, r.folder].join(' ').toLowerCase().includes(q)).slice(0, 80).map(r => { const d = DTYPES[dtOf(r)]; return `<button class="gitem" data-id="${r.id}"><span class="aicon" style="--c:${d.color};width:32px;height:32px">${ic(d.icon)}</span><div><b>${esc(r.ref_no)} — ${esc(r.title || '')}</b><small>${esc(dtName(dtOf(r)))} · ${esc(r.folder || '')}</small></div><span class="small">${money(r.amount)}</span></button>`; }).join('') || `<p class="muted center">${L('Nothing found', 'কিছু পাওয়া যায়নি')}</p>`;
    s.$$('[data-id]').forEach(b => b.onclick = async () => { s.close(); const full = await DB.get(b.dataset.id); const d = clone(full.data.doc); const t = d.blocks.find(x => x.type === 'title'); if (t && cfg.docTitle) t.text = cfg.docTitle; const h = d.blocks.find(x => x.type === 'header'); if (h) h.refLabel = cfg.refLabel; create(d, Object.assign({ folder: full.folder, subfolder: full.subfolder, title: full.title, parent_id: full.parent_id || null }, projExtra(d))); });
  };
  s.$('#cq').oninput = draw; draw();
}


/* =====================================================================
 *  RENDERING (A4)
 * ===================================================================== */
const PW = 794, PH = 1123; // A4 @96dpi
const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/__(.+?)__/g, '<u>$1</u>').replace(/(^|\s)_(.+?)_(?=\s|$)/g, '$1<i>$2</i>');
const nl = (s) => md(s).replace(/\n/g, '<br>');

function renderBlock(b, D) {
  const fs = b.size ? `font-size:${b.size}px;` : '';
  switch (b.type) {
    case 'header': {
      const toLines = (b.to || '').split('\n');
      return `<div class="d-hdr"><div class="d-row"><div>${b.refLabel ? `<b>${esc(b.refLabel)}</b> ` : ''}<span class="mono-num">${esc(D.rec.ref_no || '')}</span></div>${b.showDate !== false ? `<div><b>Date:</b> ${esc(fmtDate(D.rec.doc_date))}</div>` : ''}</div>
        ${b.to ? `<div class="d-to">${toLines.map((l, i) => i === 0 && /^to\b/i.test(l.trim()) ? `<div>${md(l)}</div>` : `<div>${md(l) || '&nbsp;'}</div>`).join('')}</div>` : ''}
        ${b.attn ? `<div class="d-attn"><b>Attention:</b> ${md(b.attn)}</div>` : ''}
        ${b.subject ? `<div class="d-subj"><b>Subject:</b> <span>${md(b.subject)}</span></div>` : ''}</div>`;
    }
    case 'title': return `<div class="d-title" style="text-align:${b.align || 'center'};font-size:${b.size || 20}px;${b.bold ? 'font-weight:700;' : 'font-weight:400;'}"><span style="${b.underline ? 'text-decoration:underline;text-underline-offset:4px;' : ''}${b.boxed ? 'border:1.5px solid currentColor;padding:3px 14px;border-radius:4px;' : ''}">${md(b.text || '')}</span></div>`;
    case 'text': return `<div class="d-text" style="${fs}text-align:${b.align || 'left'}">${(b.text || '').split(/\n{2,}/).map(p => `<p>${nl(p)}</p>`).join('')}</div>`;
    case 'words': { const t = D.tables[0]; return `<div class="d-words" style="${fs}${b.bold ? 'font-weight:600' : ''}">${b.prefix ? `<b>${esc(b.prefix)}</b> ` : ''}${esc(amountWords(t ? t.grand : 0, { lang: b.lang, sys: b.sys, currency: b.currency, suffix: b.suffix }))}</div>`; }
    case 'terms': { const tag = b.style === 'bullet' ? 'ul' : 'ol'; return `<div class="d-terms" style="${fs}">${b.title ? `<div class="d-tt">${esc(b.title)}:</div>` : ''}<${tag} class="${b.style === 'alpha' ? 'alpha' : ''}">${(b.items || []).filter(x => x.trim()).map(x => `<li>${md(x)}</li>`).join('')}</${tag}></div>`; }
    case 'sign': { const it = b.items || []; return `<div class="d-sign" style="padding-top:${num(b.gap) || 18}mm;justify-content:${it.length === 1 ? 'flex-start' : 'space-between'}">${it.map(s => `<div class="sg">${s.img ? `<img src="${esc(s.img)}" class="sg-img" alt="">` : ''}<div class="sg-line ${b.line === false ? 'nol' : ''}">${s.label ? `<b>${esc(s.label)}</b>` : ''}${s.name ? `<div class="sg-n">${esc(s.name)}</div>` : ''}${s.des ? `<div>${esc(s.des)}</div>` : ''}${s.company ? `<div>${esc(s.company)}</div>` : ''}</div></div>`).join('')}</div>`; }
    case 'seal': return b.src ? `<div class="d-seal" style="text-align:${b.align}"><img src="${esc(b.src)}" style="width:${num(b.size) || 32}mm;opacity:${b.opacity == null ? 0.92 : b.opacity};transform:translate(${num(b.x)}mm,${num(b.y)}mm) rotate(${num(b.rotate)}deg)" alt=""></div>` : `<div class="d-seal empty-ph">${L('Seal: choose an image', 'সিল: ছবি বাছুন')}</div>`;
    case 'image': return b.src ? `<div class="d-img" style="text-align:${b.align || 'center'}"><img src="${esc(b.src)}" style="width:${num(b.width) || 60}%" alt="">${b.caption ? `<div class="cap">${esc(b.caption)}</div>` : ''}</div>` : `<div class="d-img empty-ph">${L('Image: choose a picture', 'ছবি: একটা ছবি বাছুন')}</div>`;
    case 'spacer': return `<div style="height:${num(b.h) || 10}mm"></div>`;
  }
  return '';
}
/* table → { head, rows[], foot } (split across pages) */
function tableParts(b, D, ti) {
  const T = D.tables[ti]; const cols = b.cols || []; const tw = cols.reduce((s, c) => s + (num(c.w) || 10), 0) || 1;
  const al = (a) => a === 'r' ? 'right' : a === 'c' ? 'center' : 'left';
  const colg = `<colgroup>${cols.map(c => `<col style="width:${((num(c.w) || 10) / tw * 100).toFixed(2)}%">`).join('')}</colgroup>`;
  const open = `<table class="d-tbl" style="${b.size ? 'font-size:' + b.size + 'px;' : ''}">${colg}`;
  const head = `<thead><tr style="background:${esc(b.hdrBg || '#f1f5f9')}">${cols.map(c => `<th style="text-align:center">${md(c.h || '')}</th>`).join('')}</tr></thead>`;
  const rows = T.rows.filter(r => r.type !== 'empty').map(r => r.type === 'sec' ? `<tr class="sec"><td colspan="${cols.length}">${md(r.text)}</td></tr>` : `<tr>${r.cells.map((c, i) => `<td style="text-align:${al(cols[i].a)}">${cols[i].t === 'text' ? nl(c.txt) : esc(c.txt)}</td>`).join('')}</tr>`);
  const tc = T.totalCol, span = tc < 0 ? cols.length - 1 : tc, after = tc < 0 ? 0 : cols.length - tc - 1;
  const dec = D.cfg.decimals != null ? num(D.cfg.decimals) : 2, grp = D.grp;
  const srow = (label, val, cls) => `<tr class="${cls}"><td colspan="${span}" style="text-align:right">${md(label)}</td><td style="text-align:right">${fmtNum(val, dec, grp)}</td>${after ? `<td colspan="${after}"></td>` : ''}</tr>`;
  let foot = '';
  if (tc >= 0) {
    if (b.showSub || (T.adj.length && b.showSub !== false)) foot += srow(b.subLabel || 'Sub Total', T.sub, 'sum');
    T.adj.forEach(a => { foot += srow(a.label + (a.amt < 0 && !/less|discount|ait|deduct|বাদ|কর্তন/i.test(a.label) ? ' (−)' : ''), a.amt, 'sum'); });
    if (b.showGrand !== false) foot += srow(b.grandLabel || 'Grand Total', T.grand, 'grand');
  }
  return { open, head, rows, foot: foot ? `<tbody class="tfoot">${foot}</tbody>` : '' };
}

function docData(rec, doc, cfg) {
  const grp = cfg.grouping || MW.sys.grouping || 'bd';
  const tables = doc.blocks.filter(b => b.type === 'table').map(b => computeTable(Object.assign({}, b, { _grp: grp, _dec: num(cfg.decimals) })));
  return { rec, doc, cfg, grp, tables };
}

/* ---------------- header rendering ---------------- */
export function headerById(id) { if (!id) return null; const hs = headers(); return hs.find(h => h.id === id) || null; }
/** হেডারের HTML: { top, foot, pad } — side = পাশের মার্জিন px */
export function headerHtml(H, side) {
  if (!H) return { top: '', foot: '', pad: '' };
  if (H.mode === 'pad') return { top: '', foot: '', pad: H.pad || '' };
  let top = '';
  if (H.mode === 'image') top = H.img ? `<div class="hd hd-img"><img src="${esc(H.img)}" alt=""></div>` : '';
  else {
    const logo = H.logo ? `<img class="hd-logo" src="${esc(H.logo)}" style="height:${num(H.logoH) || 20}mm" alt="">` : '';
    const title = H.title ? `<div class="hd-t" style="font-size:${num(H.titleSize) || 26}px;color:${esc(H.titleColor || '#111')};font-family:'${esc(H.titleFont || 'Hind Siliguri')}',sans-serif;font-weight:${H.titleBold === false ? 400 : 800}">${esc(H.title).replace(/\n/g, '<br>')}</div>` : '';
    const sub = H.sub ? `<div class="hd-s" style="font-size:${num(H.subSize) || 13}px;color:${esc(H.subColor || '#444')}">${esc(H.sub).replace(/\n/g, '<br>')}</div>` : '';
    const info = H.info ? `<div class="hd-i" style="font-size:${num(H.infoSize) || 11}px;color:${esc(H.infoColor || '#333')}">${esc(H.info).replace(/\n/g, '<br>')}</div>` : '';
    const has = logo || title || sub || info;
    const center = H.align === 'center';
    const body = center
      ? `<div class="hd-c">${logo}${title}${sub}${info}</div>`
      : `<div class="hd-row">${H.logoPos === 'right' ? '' : logo}<div class="hd-tx">${title}${sub}${H.infoPos === 'below' ? info : ''}</div>${H.infoPos === 'below' ? '' : info}${H.logoPos === 'right' ? logo : ''}</div>`;
    top = `<div class="hd hd-design" style="padding:${num(H.top)}mm ${side}px 0;${H.bg ? 'background:' + esc(H.bg) + ';' : ''}">${has ? body : `<div class="hd-empty">${L('Empty header — design it in Headers', 'খালি হেডার — হেডার থেকে ডিজাইন করুন')}</div>`}${H.line !== false ? `<div class="hd-line" style="border-top:${num(H.lineW) || 2}px solid ${esc(H.lineColor || '#111')}"></div>` : ''}</div>`;
  }
  let foot = '';
  if (H.footImg) foot = `<div class="hf hf-img"><img src="${esc(H.footImg)}" alt=""></div>`;
  else if (H.footer) foot = `<div class="hf" style="padding:0 ${side}px 7mm;font-size:${num(H.footerSize) || 10}px;color:${esc(H.footerColor || '#444')}">${H.footerLine !== false ? `<div class="hf-line" style="border-top:1.5px solid ${esc(H.lineColor || '#111')}"></div>` : ''}${esc(H.footer).replace(/\n/g, '<br>')}</div>`;
  return { top, foot, pad: '' };
}
function measureH(html, w) {
  if (!html) return 0;
  let m = document.getElementById('hdMeasure');
  if (!m) { m = document.createElement('div'); m.id = 'hdMeasure'; document.body.appendChild(m); }
  m.style.cssText = `position:absolute;left:-10000px;top:0;visibility:hidden;width:${w}px`;
  m.className = 'a4'; m.innerHTML = html; const el = m.firstElementChild; el.style.position = 'static';
  const h = el.getBoundingClientRect().height; m.innerHTML = ''; return h;
}

/** paginate → array of page html strings */
function buildPages(rec, doc, cfg) {
  const D = docData(rec, doc, cfg);
  const pg = doc.page, m = pg.margins || { t: 0.8, b: 0.8, s: 0.7 };
  const side = num(m.s) * 96;
  const H = headerById(pg.header); const HH = headerHtml(H, side);
  let top = num(m.t) * 96, bot = num(m.b) * 96;
  if (H && H.mode === 'pad') { top = Math.max(top, num(H.padT) * 96); bot = Math.max(bot, num(H.padB) * 96); }
  if (HH.top) top = measureH(HH.top, PW) + num(H.gap == null ? 5 : H.gap) * 3.78;
  if (HH.foot) bot = Math.max(bot, measureH(HH.foot, PW) + 10);
  const cw = PW - side * 2, chH = PH - top - bot;
  const style = `font-family:'${esc(pg.font || 'Hind Siliguri')}',sans-serif;font-size:${num(pg.size) || 13}px;line-height:${num(pg.lh) || 1.45};`;
  let meas = document.getElementById('docMeasure');
  if (!meas) { meas = document.createElement('div'); meas.id = 'docMeasure'; document.body.appendChild(meas); }
  meas.className = 'a4-content'; meas.style.cssText = style + `width:${cw}px;position:absolute;left:-10000px;top:0;visibility:hidden;`;
  const pages = [[]]; let used = 0;
  const push = (html, h, bi) => { if (used + h > chH + 0.5 && used > 0) { pages.push([]); used = 0; } pages[pages.length - 1].push({ html, bi }); used += h; };
  let ti = 0;
  doc.blocks.forEach((b, bi) => {
    if (b.hidden) { if (b.type === 'table') ti++; return; }
    if (b.type === 'pagebreak') { if (used > 0) { pages.push([]); used = 0; } return; }
    if (b.type === 'table') {
      const P = tableParts(b, D, ti++);
      meas.innerHTML = `<div class="blk">${P.open}${P.head}<tbody>${P.rows.join('')}</tbody>${P.foot}</table></div>`;
      const tbl = meas.querySelector('table'), blk = meas.firstElementChild;
      const extra = blk.getBoundingClientRect().height - tbl.getBoundingClientRect().height;
      const hh = tbl.tHead.getBoundingClientRect().height;
      const rh = [...tbl.tBodies[0].rows].map(r => r.getBoundingClientRect().height);
      const fh = P.foot ? tbl.tBodies[1].getBoundingClientRect().height : 0;
      let i = 0;
      if (!rh.length) { push(`<div class="blk" data-bi="${bi}">${P.open}${P.head}<tbody></tbody>${P.foot}</table></div>`, hh + fh + extra, bi); return; }
      while (i < rh.length) {
        let avail = chH - used - hh - extra; let j = i, h = 0;
        while (j < rh.length && h + rh[j] + (j === rh.length - 1 ? fh : 0) <= avail) { h += rh[j]; j++; }
        if (j === i) { // nothing fits
          if (used > 0) { pages.push([]); used = 0; continue; }
          j = i + 1; h = rh[i];
        }
        const last = j >= rh.length;
        if (last && h + fh > avail && j - i > 1 && used + hh + h + fh + extra > chH) { j--; h -= rh[j]; }
        const done = j >= rh.length;
        const html = `<div class="blk" data-bi="${bi}">${P.open}${P.head}<tbody>${P.rows.slice(i, j).join('')}</tbody>${done ? P.foot : ''}</table></div>`;
        pages[pages.length - 1].push({ html, bi }); used += hh + h + (done ? fh : 0) + extra;
        i = j; if (i < rh.length) { pages.push([]); used = 0; }
      }
      return;
    }
    const html = `<div class="blk blk-${b.type}" data-bi="${bi}">${renderBlock(b, D)}</div>`;
    if (b.type === 'seal') { pages[pages.length - 1].push({ html, bi }); return; } // overlay, no height
    meas.innerHTML = html; push(html, meas.firstElementChild.getBoundingClientRect().height, bi);
  });
  meas.innerHTML = '';
  const n = pages.length;
  const out = pages.map((items, k) => `<div class="a4" style="width:${PW}px;height:${PH}px">
      ${HH.pad ? `<img class="a4-pad" src="${esc(HH.pad)}" alt="">` : ''}${HH.top}${HH.foot}
      <div class="a4-content" style="${style}position:absolute;top:${top}px;left:${side}px;width:${cw}px;height:${chH}px">${items.map(x => x.html).join('')}</div>
      ${pg.pageNo !== false && n > 1 ? `<div class="a4-pno" style="bottom:${HH.foot ? 4 : Math.max(12, bot / 2 - 8)}px">Page ${k + 1} of ${n}</div>` : ''}
    </div>`);
  return { pages: out, D };
}

/* PDF (html2canvas + jsPDF লোড হয় শুধু দরকারে) */
async function loadPdfLibs() {
  const ld = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error(L('PDF library could not load (check internet)', 'PDF লাইব্রেরি লোড হয়নি (ইন্টারনেট দেখুন)'))); document.head.appendChild(s); });
  if (!window.html2canvas) await ld('./assets/vendor/html2canvas.min.js');
  if (!window.jspdf) await ld('./assets/vendor/jspdf.umd.min.js');
}
async function makePdf(pagesHtml) {
  await loadPdfLibs(); await document.fonts.ready;
  const stage = document.createElement('div'); stage.className = 'pdf-stage'; stage.innerHTML = pagesHtml.join(''); document.body.appendChild(stage);
  await Promise.all([...stage.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 5000); })));
  const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const pg = [...stage.querySelectorAll('.a4')];
  for (let i = 0; i < pg.length; i++) {
    const c = await window.html2canvas(pg[i], { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false });
    if (i) pdf.addPage(); pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297);
  }
  stage.remove(); return pdf.output('blob');
}

/* =====================================================================
 *  EDITOR
 * ===================================================================== */
async function editor(el, ctx, id, preRec) {
  el.innerHTML = '<div class="pad"><div class="skel"></div><div class="skel tall"></div></div>';
  let rec;
  try { rec = preRec || await DB.get(id); } catch (e) { el.innerHTML = `<div class="empty">${esc(errMsg(e))}</div>`; return; }
  if (!rec) { el.innerHTML = `<div class="empty">${ic('file')}<b>${L('Document not found', 'ডকুমেন্ট পাওয়া যায়নি')}</b><a class="btn" href="#/app/docs">${L('Back', 'ফিরে যান')}</a></div>`; return; }
  rec = clone(rec);
  let dt = dtOf(rec); let cfg = appCfg(dt);
  rec.data = Object.assign({}, rec.data, { dtype: dt });
  const doc = rec.data.doc ? rec.data.doc : templateDoc(dt, cfg, 'std');
  doc.page = Object.assign(pageDefaults(cfg), doc.page || {}); delete doc.page.pad;
  const S = { rec, doc, dirty: false, hist: [], fut: [], tab: 'edit', open: {}, wide: matchMedia('(min-width: 1000px)').matches, grid: LS.get('gridEdit', null) };
  const locked = () => S.rec.status === 'final';
  let projects = [];
  try { projects = (await DB.list('projects', 'project')); } catch (e) { }
  const allDocs = DB.peek(APP) || await DB.list(APP).catch(() => []);
  const folders = [...new Set(allDocs.map(d => d.folder).filter(Boolean))];
  const subs = [...new Set(allDocs.map(d => d.subfolder).filter(Boolean))];

  const setTopBar = () => ctx.setTop({
    title: S.rec.ref_no || dtName(dt), sub: dtName(dt), back: '#/app/docs',
    actions: `<span class="savest" id="saveSt"></span>
      <button class="ibtn hide-sm" id="bUndo" title="Undo">${ic('undo')}</button><button class="ibtn hide-sm" id="bRedo" title="Redo">${ic('redo')}</button>
      <button class="ibtn hide-sm" id="bPrint" title="${L('Print', 'প্রিন্ট')}">${ic('print')}</button>`,
    onActions: (a) => { $('#bUndo', a).onclick = undo; $('#bRedo', a).onclick = redo; $('#bPrint', a).onclick = doPrint; showSave(); },
    gear: () => docSettings(), more: () => moreMenu()
  });
  setTopBar();

  el.innerHTML = `<div class="ed ${S.wide ? 'wide' : ''}">
    <div class="ed-tabs"><div class="seg"><button data-tab="edit" class="on">${ic('edit')} ${L('Edit', 'এডিট')}</button><button data-tab="preview">${ic('eye')} ${L('Preview', 'প্রিভিউ')}</button></div>
      <div class="ed-tq"><button class="btn sm" id="mUndo">${ic('undo')}</button><button class="btn sm" id="mPdf">${ic('pdf')} PDF</button></div></div>
    <div class="ed-cols">
      <div class="ed-left" id="edLeft"></div>
      <div class="ed-right" id="edRight"><div class="pv-bar"><span id="pvInfo"></span><div class="row gap-s"><button class="btn sm" id="pvZo">−</button><button class="btn sm" id="pvFit">${L('Fit', 'ফিট')}</button><button class="btn sm" id="pvZi">+</button><button class="btn sm pri" id="pvPdf">${ic('pdf')} PDF</button><button class="btn sm" id="pvShare">${ic('share')}</button></div></div><div class="pv-scroll" id="pvScroll"><div class="pv-pages" id="pvPages"></div></div></div>
    </div></div>`;
  const left = $('#edLeft', el), right = $('#edRight', el);
  let zoom = LS.get('pvZoom', 0);
  $$('.ed-tabs [data-tab]', el).forEach(b => b.onclick = () => { S.tab = b.dataset.tab; $$('.ed-tabs [data-tab]', el).forEach(x => x.classList.toggle('on', x === b)); el.querySelector('.ed').dataset.tab = S.tab; if (S.tab === 'preview') renderPreview(); });
  el.querySelector('.ed').dataset.tab = 'edit';
  $('#mUndo', el).onclick = undo; $('#mPdf', el).onclick = doPdf; $('#pvPdf', el).onclick = doPdf; $('#pvShare', el).onclick = doShare;
  $('#pvZo', el).onclick = () => { zoom = (zoom || fitScale()) - 0.1; LS.set('pvZoom', zoom); applyZoom(); };
  $('#pvZi', el).onclick = () => { zoom = (zoom || fitScale()) + 0.1; LS.set('pvZoom', zoom); applyZoom(); };
  $('#pvFit', el).onclick = () => { zoom = 0; LS.set('pvZoom', 0); applyZoom(); };

  /* ---------- history / save ---------- */
  const snap = () => JSON.stringify({ doc: S.doc, ref: S.rec.ref_no, date: S.rec.doc_date, f: S.rec.folder, s: S.rec.subfolder, p: S.rec.parent_id });
  let last = snap();
  const pushHist = debounce(() => { const s = snap(); if (s !== last) { S.hist.push(last); if (S.hist.length > 80) S.hist.shift(); S.fut = []; last = s; } }, 500);
  function restore(s) { const o = JSON.parse(s); S.doc = o.doc; S.rec.ref_no = o.ref; S.rec.doc_date = o.date; S.rec.folder = o.f; S.rec.subfolder = o.s; S.rec.parent_id = o.p; last = s; drawEditor(); changed(true); }
  function undo() { if (locked() || !S.hist.length) return; S.fut.push(snap()); restore(S.hist.pop()); }
  function redo() { if (locked() || !S.fut.length) return; S.hist.push(snap()); restore(S.fut.pop()); }
  const autoSave = debounce(() => { if (cfg.autoSave !== false) save(true); }, 1800);
  function changed(noHist) { S.dirty = true; showSave(); if (!noHist) pushHist(); schedulePreview(); autoSave(); }
  function showSave(t) { const e = $('#saveSt'); if (!e) return; e.className = 'savest ' + (t || (S.dirty ? 'dirty' : 'ok')); e.textContent = t === 'saving' ? L('Saving…', 'সেভ হচ্ছে…') : t === 'err' ? L('Not saved', 'সেভ হয়নি') : S.dirty ? L('Unsaved', 'সেভ হয়নি') : (locked() ? L('Final', 'ফাইনাল') : L('Saved', 'সেভ হয়েছে')); }
  let saving = null;
  async function save(silent) {
    if (saving) { await saving; if (!S.dirty) return; }
    if (!S.dirty && !silent) { toast(L('Saved', 'সেভ হয়েছে'), 'ok'); return; }
    const D = docData(S.rec, S.doc, cfg); const h = S.doc.blocks.find(b => b.type === 'header'); const t = S.doc.blocks.find(b => b.type === 'title');
    S.rec.title = (h && h.subject) || (t && t.text) || S.rec.title || '';
    S.rec.amount = D.tables[0] ? Math.round(D.tables[0].grand * 100) / 100 : 0;
    S.rec.data = Object.assign({}, S.rec.data, { doc: S.doc });
    showSave('saving');
    saving = DB.save(S.rec).then(r => { S.rec.id = r.id; S.rec.updated_at = r.updated_at; S.dirty = false; showSave(); if (!silent) toast(L('Saved', 'সেভ হয়েছে'), 'ok'); })
      .catch(e => { showSave('err'); toast(errMsg(e), 'er', 5000); }).finally(() => { saving = null; });
    return saving;
  }
  S.save = save;

  /* ---------- preview ---------- */
  let pvTimer = null; let lastPages = [];
  function schedulePreview() { clearTimeout(pvTimer); pvTimer = setTimeout(renderPreview, S.wide || S.tab === 'preview' ? 250 : 900); }
  function fitScale() { const w = $('#pvScroll', el).clientWidth - 16; return Math.max(0.2, Math.min(1.2, w / PW)); }
  function applyZoom() { const pg = $('#pvPages', el); if (pg) pg.style.zoom = String(zoom || fitScale()); }
  function renderPreview() {
    if (!S.wide && S.tab !== 'preview') return;
    const { pages } = buildPages(S.rec, S.doc, cfg); lastPages = pages;
    const box = $('#pvPages', el); if (!box) return;
    box.innerHTML = pages.join(''); applyZoom();
    $('#pvInfo', el).textContent = pages.length + ' ' + L(pages.length > 1 ? 'pages' : 'page', 'পেজ');
    $$('.blk[data-bi]', box).forEach(b => b.onclick = () => { const i = +b.dataset.bi; S.open[S.doc.blocks[i].id] = true; if (!S.wide) { $('[data-tab=edit]', el).click(); } drawEditor(); const c = $(`.bcard[data-i="${i}"]`, left); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1200); } });
  }
  const ro = new ResizeObserver(debounce(() => { const w = matchMedia('(min-width: 1000px)').matches; if (w !== S.wide) { S.wide = w; el.querySelector('.ed').classList.toggle('wide', w); drawEditor(); renderPreview(); } else applyZoom(); }, 150));
  ro.observe(el);

  /* ---------- actions ---------- */
  async function doPrint() { await save(true); const { pages } = buildPages(S.rec, S.doc, cfg); printHTML(pages.join(''), { title: pdfName().replace(/\.pdf$/, '') }); }
  function pdfName() { return ((S.rec.ref_no || 'document') + (S.rec.title ? ' - ' + S.rec.title : '')).replace(/[\\/:*?"<>|]+/g, '-').slice(0, 120) + '.pdf'; }
  async function doPdf() { try { loading(true, L('Preparing PDF…', 'PDF তৈরি হচ্ছে…')); await save(true); const { pages } = buildPages(S.rec, S.doc, cfg); const blob = await makePdf(pages); download(pdfName(), blob, 'application/pdf'); toast(L('PDF downloaded', 'PDF ডাউনলোড হয়েছে'), 'ok'); } catch (e) { toast(errMsg(e), 'er'); } finally { loading(false); } }
  async function doShare() {
    try {
      loading(true, L('Preparing PDF…', 'PDF তৈরি হচ্ছে…')); await save(true); const { pages } = buildPages(S.rec, S.doc, cfg); const blob = await makePdf(pages); loading(false);
      const file = new File([blob], pdfName(), { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: S.rec.ref_no, text: S.rec.title });
      else { download(pdfName(), blob, 'application/pdf'); toast(L('Sharing not supported here, PDF downloaded', 'এখানে শেয়ার হয় না, PDF ডাউনলোড হয়েছে')); }
    } catch (e) { if (e.name !== 'AbortError') toast(errMsg(e), 'er'); } finally { loading(false); }
  }
  async function moreMenu() {
    const v = await menu([
      { icon: 'save', label: L('Save now', 'এখনই সেভ'), value: 'save' },
      { icon: 'gear', label: L('Document settings (header, page, font)', 'ডকুমেন্ট সেটিংস (হেডার, পেজ, ফন্ট)'), value: 'set' },
      { icon: 'pdf', label: L('Download PDF', 'PDF ডাউনলোড'), value: 'pdf' },
      { icon: 'share', label: L('Share PDF (WhatsApp, email…)', 'PDF শেয়ার (WhatsApp, ইমেইল…)'), value: 'share' },
      { icon: 'print', label: L('Print', 'প্রিন্ট'), value: 'print' },
      '-',
      locked() ? { icon: 'unlock', label: L('Unlock for editing', 'এডিটের জন্য আনলক'), value: 'unlock' } : { icon: 'lock', label: L('Finalize & lock', 'ফাইনাল করে লক'), value: 'final' },
      { icon: 'copy', label: L('Duplicate as new draft', 'নতুন ড্রাফট হিসেবে কপি'), value: 'dup' },
      { icon: 'refresh', label: L('Copy as another type (e.g. → Bill)', 'অন্য টাইপে কপি (যেমন → বিল)'), value: 'conv' },
      { icon: 'layers', label: L('Save as template', 'টেমপ্লেট হিসেবে সেভ'), value: 'tpl' },
      { icon: 'receipt', label: L('Give a new number', 'নতুন নম্বর দিন'), value: 'renum' },
      { icon: 'text', label: L('Manage headers', 'হেডার ম্যানেজ করুন'), value: 'hdrs' },
      '-',
      { icon: 'trash', label: L('Delete', 'মুছুন'), value: 'del', danger: true }
    ], S.rec.ref_no);
    if (!v) return;
    if (v === 'save') return save();
    if (v === 'set') return docSettings();
    if (v === 'hdrs') { await save(true); return ctx.go('#/app/docs/headers'); }
    if (v === 'conv') { const t = await pickType(L('Copy as', 'কোন টাইপে কপি')); if (!t) return; await save(true); const r = await duplicateAs(S.rec, t); toast(L('Copied', 'কপি হয়েছে'), 'ok'); return ctx.go('#/app/docs/doc/' + r.id); }
    if (v === 'pdf') return doPdf();
    if (v === 'share') return doShare();
    if (v === 'print') return doPrint();
    if (v === 'final') { if (await confirmBox(L('Finalize and lock this document? You can unlock it later.', 'ডকুমেন্টটি ফাইনাল করে লক করবেন? পরে আনলক করা যাবে।'))) { S.rec.status = 'final'; S.dirty = true; await save(true); drawEditor(); toast(L('Finalized', 'ফাইনাল হয়েছে'), 'ok'); } }
    if (v === 'unlock') { if (cfg.lockOnFinal !== false && !isAdmin()) return toast(L('Only admin can unlock', 'শুধু অ্যাডমিন আনলক করতে পারেন'), 'er'); S.rec.status = 'draft'; S.dirty = true; await save(true); drawEditor(); }
    if (v === 'dup') { await save(true); const r = await duplicateAs(S.rec, dt); toast(L('Duplicated', 'কপি হয়েছে'), 'ok'); ctx.go('#/app/docs/doc/' + r.id); }
    if (v === 'tpl') { const n = await promptBox(L('Template name', 'টেমপ্লেটের নাম'), S.rec.title || ''); if (n) { await DB.save({ app: APP, kind: 'tpl', title: n, data: { doc: clone(S.doc), dtype: dt } }); toast(L('Template saved', 'টেমপ্লেট সেভ হয়েছে'), 'ok'); } }
    if (v === 'renum') { if (locked()) return; S.rec.ref_no = await nextNo(cfg, S.rec.doc_date); drawEditor(); changed(); setTopBar(); }
    if (v === 'del') { if (locked() && !isAdmin()) return toast(L('Only admin can delete a final document', 'ফাইনাল ডকুমেন্ট শুধু অ্যাডমিন মুছতে পারেন'), 'er'); if (await confirmBox(L('Delete this document permanently?', 'ডকুমেন্টটি স্থায়ীভাবে মুছবেন?'), { danger: true, ok: L('Delete', 'মুছুন') })) { S.dirty = false; await DB.remove(S.rec.id); toast(L('Deleted', 'মুছে ফেলা হয়েছে')); ctx.go('#/app/docs'); } }
  }


  /* ---------- header / type / document settings ---------- */
  function hdrLabel() { const h = headerById(S.doc.page.header); if (!S.doc.page.header) return L('No header (plain page)', 'হেডার নেই (সাদা পেজ)'); return h ? h.name + (h.default ? ' · ' + L('default', 'ডিফল্ট') : '') : L('Header was deleted', 'হেডারটি মুছে ফেলা হয়েছে'); }
  function setHeader(id) { S.doc.page.header = id || ''; drawEditor(); changed(); }
  async function newHeaderFlow() { const list = headers(); const h = emptyHeader(list.length + 1); if (!list.length) h.default = true; const r = await headerDesigner(h, true); if (r) setHeader(r.id); }
  async function pickHeader() {
    const list = headers();
    if (!list.length) return newHeaderFlow(); // প্রথমবার: খালি হেডার তৈরি করে ডিজাইন
    const sorted = [...list].sort((a, b) => (b.default ? 1 : 0) - (a.default ? 1 : 0));
    const v = await menu([
      ...sorted.map(h => ({ icon: h.id === S.doc.page.header ? 'check' : 'text', label: h.name + (h.default ? '  (' + L('default', 'ডিফল্ট') + ')' : ''), value: 'h:' + h.id })),
      '-', { icon: 'plus', label: L('New header (empty)', 'নতুন হেডার (খালি)'), value: 'new' },
      { icon: 'x', label: L('No header', 'হেডার ছাড়া'), value: 'none' }
    ], L('Choose header', 'হেডার বাছুন'));
    if (!v) return;
    if (v === 'new') return newHeaderFlow();
    setHeader(v === 'none' ? '' : v.slice(2));
  }
  async function changeType(forced) {
    const t = forced || await pickType(L('Change document type', 'ডকুমেন্টের টাইপ বদলান')); if (!t || t === dt) return;
    const old = cfg; dt = t; cfg = appCfg(t); S.rec.data = Object.assign({}, S.rec.data, { dtype: t });
    const tb = S.doc.blocks.find(x => x.type === 'title'); if (tb && (!tb.text || tb.text === old.docTitle) && cfg.docTitle) tb.text = cfg.docTitle;
    const hb = S.doc.blocks.find(x => x.type === 'header'); if (hb && hb.refLabel === old.refLabel) hb.refLabel = cfg.refLabel;
    if (S.rec.status !== 'final' && (S.rec.ref_no || '').startsWith(old.prefix)) S.rec.ref_no = await nextNo(cfg, S.rec.doc_date);
    setTopBar(); drawEditor(); changed(); toast(L('Type changed to ', 'টাইপ হলো: ') + dtName(t), 'ok');
  }
  function docSettings() {
    const pg = S.doc.page; const d = locked() ? 'disabled' : '';
    const f = (label, html, cls = '') => `<label class="fld ${cls}"><span>${esc(label)}</span>${html}</label>`;
    const n = (k, v, step) => `<input class="inp" type="number" step="${step}" data-p="${k}" value="${esc(v)}" ${d}>`;
    const hs = headers();
    const s = sheet({ title: L('Document settings', 'ডকুমেন্ট সেটিংস'), body: `<div class="dset">
      <div class="grid2">${f(L('Document type', 'ডকুমেন্টের টাইপ'), `<select class="inp" id="dsType" ${d}>${Object.keys(DTYPES).map(t => `<option value="${t}" ${t === dt ? 'selected' : ''}>${esc(dtName(t))}</option>`).join('')}</select>`)}
      ${f(L('Header', 'হেডার'), `<select class="inp" id="dsHdr" ${d}><option value="">${L('No header', 'হেডার নেই')}</option>${hs.map(h => `<option value="${h.id}" ${h.id === pg.header ? 'selected' : ''}>${esc(h.name)}${h.default ? ' (' + L('default', 'ডিফল্ট') + ')' : ''}</option>`).join('')}<option value="__new">+ ${L('New header (empty)', 'নতুন হেডার (খালি)')}</option></select>`)}</div>
      <h4>${L('Page', 'পেজ')}</h4>
      <div class="grid3">${f(L('Top (inch)', 'উপরে (ইঞ্চি)'), n('margins.t', pg.margins.t, 0.1))}${f(L('Bottom (inch)', 'নিচে (ইঞ্চি)'), n('margins.b', pg.margins.b, 0.1))}${f(L('Sides (inch)', 'পাশে (ইঞ্চি)'), n('margins.s', pg.margins.s, 0.1))}</div>
      <p class="muted small">${L('With a designed header, the text starts right below the header automatically.', 'ডিজাইন করা হেডার থাকলে লেখা অটোমেটিক হেডারের নিচ থেকে শুরু হয়।')}</p>
      <h4>${L('Text', 'লেখা')}</h4>
      <div class="grid3">${f(L('Font', 'ফন্ট'), `<select class="inp" data-p="font" ${d}>${FONTS.map(x => `<option ${x === pg.font ? 'selected' : ''}>${x}</option>`).join('')}</select>`)}${f(L('Size (px)', 'সাইজ (px)'), n('size', pg.size, 0.5))}${f(L('Line height', 'লাইনের উচ্চতা'), n('lh', pg.lh, 0.05))}</div>
      <label class="tog"><input type="checkbox" data-p="pageNo" ${pg.pageNo !== false ? 'checked' : ''} ${d}><span></span>${L('Page numbers', 'পেজ নম্বর')}</label>
      </div>`, foot: `<button class="btn ghost" id="dsAll">${ic('gear')} ${L('All document settings', 'সব ডকুমেন্ট সেটিংস')}</button><button class="btn pri" data-close>${L('Done', 'ঠিক আছে')}</button>` });
    s.el.addEventListener('input', (e) => { const t = e.target; if (!t.dataset.p || locked()) return; let v = t.type === 'checkbox' ? t.checked : t.value; if (t.type === 'number') v = num(v); setPath(S.doc.page, t.dataset.p, v); changed(); });
    s.el.addEventListener('change', (e) => { const t = e.target; if (t.dataset.p && t.type === 'checkbox') { setPath(S.doc.page, t.dataset.p, t.checked); changed(); } });
    s.$('#dsHdr').onchange = async (e) => { if (e.target.value === '__new') { s.close(); setTimeout(newHeaderFlow, 350); return; } setHeader(e.target.value); };
    s.$('#dsType').onchange = async (e) => { const t = e.target.value; s.close(); if (t !== dt) changeType(t); };
    s.$('#dsAll').onclick = async () => { s.close(); await save(true); setTimeout(() => ctx.go('#/app/docs/settings'), 300); };
  }

  /* ---------- editor rendering ---------- */
  const dis = () => locked() ? 'disabled' : '';
  const inp = (k, v, ph = '', type = 'text', extra = '') => `<input class="inp" data-k="${k}" type="${type}" value="${esc(v == null ? '' : v)}" placeholder="${esc(ph)}" ${extra} ${dis()}>`;
  const area = (k, v, ph = '', rows = 3) => `<textarea class="inp" data-k="${k}" rows="${rows}" placeholder="${esc(ph)}" ${dis()}>${esc(v || '')}</textarea>`;
  const sel = (k, v, opts) => `<select class="inp" data-k="${k}" ${dis()}>${opts.map(o => `<option value="${esc(o[0])}" ${String(o[0]) === String(v) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
  const chk = (k, v, label) => `<label class="tog"><input type="checkbox" data-k="${k}" ${v ? 'checked' : ''} ${dis()}><span></span>${esc(label)}</label>`;
  const fld = (label, html, cls = '') => `<label class="fld ${cls}"><span>${esc(label)}</span>${html}</label>`;
  const alignOpts = [['left', L('Left', 'বাম')], ['center', L('Center', 'মাঝ')], ['right', L('Right', 'ডান')], ['justify', L('Justify', 'সমান')]];

  function infoCard() {
    const r = S.rec;
    return `<div class="card ed-info">
      ${locked() ? `<div class="lockbar">${ic('lock')} <b>${L('Final – locked', 'ফাইনাল – লক করা')}</b><button class="btn sm" id="unlockBtn">${ic('unlock')} ${L('Unlock', 'আনলক')}</button></div>` : ''}
      <div class="grid2">
        <div class="span2 row between"><span>${typeBadge(dt)}</span><button class="btn sm ghost" data-act="typeChg" ${dis()}>${L('Change type', 'টাইপ বদলান')}</button></div>
        ${fld(L('Document No.', 'ডকুমেন্ট নং'), `<input class="inp mono" data-r="ref_no" value="${esc(r.ref_no || '')}" ${dis()}>`)}
        ${fld(L('Date', 'তারিখ'), `<input class="inp" type="date" data-r="doc_date" value="${esc(r.doc_date || '')}" ${dis()}>`)}
        ${fld(L('Company / Folder', 'কোম্পানি / ফোল্ডার'), `<input class="inp" data-r="folder" list="dlF" value="${esc(r.folder || '')}" placeholder="${L('e.g. ABC Ltd.', 'যেমন ABC Ltd.')}" ${dis()}><datalist id="dlF">${folders.map(f => `<option value="${esc(f)}">`).join('')}</datalist>`)}
        ${fld(L('Project / Sub-folder', 'প্রজেক্ট / সাব-ফোল্ডার'), `<input class="inp" data-r="subfolder" list="dlS" value="${esc(r.subfolder || '')}" ${dis()}><datalist id="dlS">${subs.map(f => `<option value="${esc(f)}">`).join('')}</datalist>`)}
        ${projects.length ? fld(L('Linked project', 'যুক্ত প্রজেক্ট'), `<select class="inp" data-r="parent_id" ${dis()}><option value="">—</option>${projects.map(p => `<option value="${p.id}" ${p.id === r.parent_id ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}</select>`, 'span2') : ''}
      </div></div>
      <div class="card ed-hdr">
        <div class="eh-l">${ic('text')}<div><b>${L('Header', 'হেডার')}</b><small>${esc(hdrLabel())}</small></div></div>
        <div class="row gap-s">${S.doc.page.header ? `<button class="btn sm" data-act="hdrEdit">${ic('edit')} ${L('Design', 'ডিজাইন')}</button>` : ''}<button class="btn sm ${S.doc.page.header ? '' : 'pri'}" data-act="hdrPick" ${dis()}>${S.doc.page.header ? L('Change', 'বদলান') : ic('plus') + ' ' + L('Add header', 'হেডার নিন')}</button></div>
      </div>`;
  }

  function blockBody(b, i) {
    const k = (f) => 'b.' + i + '.' + f;
    switch (b.type) {
      case 'header': return `<div class="grid2">
        ${fld(L('Number label', 'নম্বরের লেবেল'), inp(k('refLabel'), b.refLabel, 'Ref:'))}
        <div class="fld">${chk(k('showDate'), b.showDate !== false, L('Show date', 'তারিখ দেখান'))}</div>
        ${fld(L('To (recipient, one line each)', 'প্রাপক (প্রতি লাইনে একটা)'), area(k('to'), b.to, 'To\nThe Managing Director\nCompany\nAddress', 4), 'span2')}
        ${fld(L('Attention', 'অ্যাটেনশন'), inp(k('attn'), b.attn), 'span2')}
        ${fld(L('Subject', 'বিষয়'), area(k('subject'), b.subject, '', 2), 'span2')}</div>`;
      case 'title': return `<div class="grid2">${fld(L('Text', 'লেখা'), inp(k('text'), b.text), 'span2')}${fld(L('Size', 'সাইজ'), inp(k('size'), b.size, '', 'number'))}${fld(L('Align', 'অ্যালাইন'), sel(k('align'), b.align, alignOpts.slice(0, 3)))}
        <div class="span2 row wrap gap">${chk(k('bold'), b.bold, L('Bold', 'বোল্ড'))}${chk(k('underline'), b.underline, L('Underline', 'আন্ডারলাইন'))}${chk(k('boxed'), b.boxed, L('Box', 'বক্স'))}</div></div>`;
      case 'text': return `${fld(L('Text (blank line = new paragraph, **bold**, __underline__)', 'লেখা (ফাঁকা লাইন = নতুন প্যারা, **বোল্ড**, __আন্ডারলাইন__)'), area(k('text'), b.text, '', 6))}<div class="grid2">${fld(L('Align', 'অ্যালাইন'), sel(k('align'), b.align, alignOpts))}${fld(L('Size (0 = page)', 'সাইজ (০ = পেজের)'), inp(k('size'), b.size, '0', 'number'))}</div>`;
      case 'table': return tableEditor(b, i);
      case 'words': { const D = docData(S.rec, S.doc, cfg); return `<div class="wordsprev">${esc(amountWords(D.tables[0] ? D.tables[0].grand : 0, b))}</div><div class="grid2">${fld(L('Prefix', 'শুরুর লেখা'), inp(k('prefix'), b.prefix))}${fld(L('Language', 'ভাষা'), sel(k('lang'), b.lang, [['en', 'English'], ['bn', 'বাংলা']]))}${fld(L('System', 'পদ্ধতি'), sel(k('sys'), b.sys, [['bd', 'Lakh / Crore'], ['intl', 'Million / Billion']]))}${fld(L('Currency word', 'মুদ্রার শব্দ'), inp(k('currency'), b.currency))}${fld(L('Suffix', 'শেষের লেখা'), inp(k('suffix'), b.suffix))}<div class="fld">${chk(k('bold'), b.bold, L('Bold', 'বোল্ড'))}</div></div><p class="muted small">${L('Uses the grand total of the first table.', 'প্রথম টেবিলের সর্বমোট থেকে নেয়।')}</p>`; }
      case 'terms': return `<div class="grid2">${fld(L('Title', 'শিরোনাম'), inp(k('title'), b.title))}${fld(L('Style', 'ধরন'), sel(k('style'), b.style, [['num', '1, 2, 3'], ['alpha', 'a, b, c'], ['bullet', '•']]))}</div>
        <div class="items">${(b.items || []).map((t, j) => `<div class="itemrow"><span class="ino">${j + 1}</span>${`<textarea class="inp" rows="1" data-k="${k('items.' + j)}" ${dis()}>${esc(t)}</textarea>`}<button class="ibtn sm" data-act="itemDel" data-i="${i}" data-j="${j}" ${dis()}>${ic('x')}</button></div>`).join('')}</div>
        <div class="row gap wrap"><button class="btn sm" data-act="itemAdd" data-i="${i}" ${dis()}>${ic('plus')} ${L('Add point', 'পয়েন্ট যোগ')}</button><button class="btn sm ghost" data-act="termsDefault" data-i="${i}" ${dis()}>${L('Load default terms', 'ডিফল্ট শর্তাবলী')}</button></div>`;
      case 'sign': return `<div class="grid2">${fld(L('Space above (mm)', 'উপরে ফাঁকা (মিমি)'), inp(k('gap'), b.gap, '18', 'number'))}<div class="fld">${chk(k('line'), b.line !== false, L('Signature line', 'স্বাক্ষরের লাইন'))}</div></div>
        ${(b.items || []).map((s, j) => `<div class="subcard"><div class="sc-h"><b>${L('Signature', 'স্বাক্ষর')} ${j + 1}</b><button class="ibtn sm" data-act="sigDel" data-i="${i}" data-j="${j}" ${dis()}>${ic('trash')}</button></div><div class="grid2">
          ${fld(L('Heading', 'হেডিং'), inp(k('items.' + j + '.label'), s.label, 'Prepared By'))}${fld(L('Name', 'নাম'), inp(k('items.' + j + '.name'), s.name))}
          ${fld(L('Designation', 'পদবী'), inp(k('items.' + j + '.des'), s.des))}${fld(L('Company', 'কোম্পানি'), inp(k('items.' + j + '.company'), s.company))}
          <div class="span2 row gap">${s.img ? `<img src="${esc(s.img)}" class="thumb">` : ''}<button class="btn sm" data-act="sigImg" data-i="${i}" data-j="${j}" ${dis()}>${ic('upload')} ${L('Signature image', 'স্বাক্ষরের ছবি')}</button>${s.img ? `<button class="btn sm ghost" data-act="sigImgDel" data-i="${i}" data-j="${j}" ${dis()}>${ic('x')}</button>` : ''}</div></div></div>`).join('')}
        <div class="row gap wrap"><button class="btn sm" data-act="sigAdd" data-i="${i}" ${dis()}>${ic('plus')} ${L('Add signature', 'স্বাক্ষর যোগ')}</button><button class="btn sm ghost" data-act="sigDefault" data-i="${i}" ${dis()}>${L('Load default signatories', 'ডিফল্ট স্বাক্ষরকারী')}</button></div>`;
      case 'seal': return `${imgPicker(b, i, MW.sys.seals)}<div class="grid2">${fld(L('Size (mm)', 'সাইজ (মিমি)'), inp(k('size'), b.size, '', 'number'))}${fld(L('Align', 'অ্যালাইন'), sel(k('align'), b.align, alignOpts.slice(0, 3)))}${fld(L('Move right (mm)', 'ডানে সরান (মিমি)'), inp(k('x'), b.x, '', 'number'))}${fld(L('Move down (mm, − = up)', 'নিচে সরান (মিমি, − = উপরে)'), inp(k('y'), b.y, '', 'number'))}${fld(L('Opacity (0–1)', 'স্বচ্ছতা (০–১)'), inp(k('opacity'), b.opacity, '', 'number', 'step="0.05" min="0" max="1"'))}${fld(L('Rotate (°)', 'ঘোরান (°)'), inp(k('rotate'), b.rotate, '', 'number'))}</div><p class="muted small">${L('The seal floats over the content (place it right before the signatures).', 'সিল লেখার উপরে ভাসে (স্বাক্ষরের ঠিক আগে রাখুন)।')}</p>`;
      case 'image': return `${imgPicker(b, i, [])}<div class="grid2">${fld(L('Width %', 'প্রস্থ %'), inp(k('width'), b.width, '', 'number'))}${fld(L('Align', 'অ্যালাইন'), sel(k('align'), b.align, alignOpts.slice(0, 3)))}${fld(L('Caption', 'ক্যাপশন'), inp(k('caption'), b.caption), 'span2')}</div>`;
      case 'spacer': return fld(L('Height (mm)', 'উচ্চতা (মিমি)'), inp(k('h'), b.h, '', 'number'));
      case 'pagebreak': return `<p class="muted small">${L('Content after this starts on a new page.', 'এর পরের অংশ নতুন পেজে শুরু হবে।')}</p>`;
    }
    return '';
  }
  function imgPicker(b, i, saved) {
    return `<div class="row gap wrap imgpick">${b.src ? `<img src="${esc(b.src)}" class="thumb lg">` : ''}<button class="btn sm" data-act="imgUp" data-i="${i}" ${dis()}>${ic('upload')} ${L('Upload', 'আপলোড')}</button>${saved.map((s, j) => `<button class="btn sm ghost" data-act="imgSaved" data-i="${i}" data-u="${esc(s.url)}" ${dis()}><img src="${esc(s.url)}" class="thumb xs"> ${esc(s.name || L('Seal', 'সিল') + ' ' + (j + 1))}</button>`).join('')}${b.src ? `<button class="btn sm ghost" data-act="imgDel" data-i="${i}" ${dis()}>${ic('x')}</button>` : ''}</div>`;
  }

  /* ---------- table editor ---------- */
  function tableEditor(b, i) {
    const grid = S.grid != null ? S.grid : S.wide;
    const T = computeTable(Object.assign({}, b, { _grp: cfg.grouping || MW.sys.grouping, _dec: num(cfg.decimals) }));
    const cols = b.cols;
    const colsEd = `<details class="subcard cols" ${S.open['cols' + b.id] ? 'open' : ''} data-open="cols${b.id}"><summary><b>${L('Columns', 'কলাম')}</b> <small class="muted">${cols.map(c => c.h).join(' · ')}</small></summary>
      ${cols.map((c, j) => `<div class="colrow"><span class="cl">${colName(j)}</span><input class="inp" data-k="b.${i}.cols.${j}.h" value="${esc(c.h)}" ${dis()}>
        <select class="inp" data-k="b.${i}.cols.${j}.t" ${dis()}>${COL_TYPES.map(t => `<option value="${t[0]}" ${t[0] === c.t ? 'selected' : ''}>${L(t[1], t[2])}</option>`).join('')}</select>
        <input class="inp w" type="number" data-k="b.${i}.cols.${j}.w" value="${c.w}" title="${L('Width', 'প্রস্থ')}" ${dis()}>
        <select class="inp w" data-k="b.${i}.cols.${j}.a" ${dis()}><option value="l" ${c.a === 'l' ? 'selected' : ''}>⇤</option><option value="c" ${c.a === 'c' ? 'selected' : ''}>↔</option><option value="r" ${c.a === 'r' ? 'selected' : ''}>⇥</option></select>
        <button class="ibtn sm" data-act="colUp" data-i="${i}" data-j="${j}" ${dis()}>${ic('up')}</button><button class="ibtn sm" data-act="colDel" data-i="${i}" data-j="${j}" ${dis()}>${ic('x')}</button></div>`).join('')}
      <div class="row gap wrap"><button class="btn sm" data-act="colAdd" data-i="${i}" ${dis()}>${ic('plus')} ${L('Add column', 'কলাম যোগ')}</button>
      ${fld(L('Header colour', 'হেডারের রং'), `<input type="color" class="inp color" data-k="b.${i}.hdrBg" value="${esc(b.hdrBg || '#f1f5f9')}" ${dis()}>`)}${fld(L('Font size (0 = page)', 'ফন্ট সাইজ (০ = পেজের)'), inp(`b.${i}.size`, b.size, '0', 'number'))}</div>
      <p class="muted small">${L('Multiplier columns are multiplied into the “Auto product” column. Any cell can hold a formula like =D2*E2 or =SUM(F2:F9). Row 1 is the header.', '“গুণক” কলামগুলো গুণ হয়ে “অটো গুণফল” কলামে বসে। যেকোনো সেলে ফর্মুলা দেওয়া যায়: =D2*E2, =SUM(F2:F9)। সারি ১ = হেডার।')}</p></details>`;
    let rowsEd;
    if (grid) {
      rowsEd = `<div class="tgrid-wrap"><table class="tgrid"><thead><tr><th></th>${cols.map((c, j) => `<th><small>${colName(j)}</small> ${esc(c.h)}</th>`).join('')}<th></th></tr></thead><tbody>
        ${b.rows.map((r, ri) => r.type === 'sec' ? `<tr class="sec"><td class="rn">${ri + 2}</td><td colspan="${cols.length}"><input class="inp" data-k="b.${i}.rows.${ri}.c.0" value="${esc((r.c || [])[0] || '')}" placeholder="${L('Section heading', 'সেকশনের শিরোনাম')}" ${dis()}></td><td><button class="ibtn sm" data-act="rowMenu" data-i="${i}" data-j="${ri}" ${dis()}>${ic('more')}</button></td></tr>`
          : `<tr><td class="rn">${ri + 2}</td>${cols.map((c, j) => { const cell = T.rows[ri].cells[j]; const v = (r.c || [])[j] || ''; return c.t === 'sl' ? `<td class="slc">${cell.txt}</td>` : c.t === 'text' ? `<td><textarea class="inp" rows="1" data-k="b.${i}.rows.${ri}.c.${j}" ${dis()}>${esc(v)}</textarea></td>` : `<td><input class="inp num ${c.t === 'prod' ? 'calc' : ''}" inputmode="decimal" data-k="b.${i}.rows.${ri}.c.${j}" value="${esc(v)}" placeholder="${c.t === 'prod' && cell.txt ? esc(cell.txt) : ''}" data-ph="${i}:${ri}:${j}" ${dis()}></td>`; }).join('')}<td><button class="ibtn sm" data-act="rowMenu" data-i="${i}" data-j="${ri}" ${dis()}>${ic('more')}</button></td></tr>`).join('')}
      </tbody></table></div>`;
    } else {
      rowsEd = `<div class="rcards">${b.rows.map((r, ri) => r.type === 'sec' ? `<div class="rcard sec"><div class="rc-h"><b>${L('Section', 'সেকশন')} · ${L('row', 'সারি')} ${ri + 2}</b><button class="ibtn sm" data-act="rowMenu" data-i="${i}" data-j="${ri}" ${dis()}>${ic('more')}</button></div><input class="inp" data-k="b.${i}.rows.${ri}.c.0" value="${esc((r.c || [])[0] || '')}" placeholder="${L('Section heading', 'সেকশনের শিরোনাম')}" ${dis()}></div>`
        : `<div class="rcard"><div class="rc-h"><b>#${T.rows[ri].sl || "–"} <small class="muted">· ${L('row', 'সারি')} ${ri + 2}</small></b><span class="rc-amt" data-amt="${i}:${ri}">${T.totalCol >= 0 ? esc(T.rows[ri].cells[T.totalCol].txt) : ''}</span><button class="ibtn sm" data-act="rowMenu" data-i="${i}" data-j="${ri}" ${dis()}>${ic('more')}</button></div><div class="rc-g">
          ${cols.map((c, j) => { if (c.t === 'sl') return ''; const v = (r.c || [])[j] || ''; const cell = T.rows[ri].cells[j]; return c.t === 'text' ? `<label class="fld ${j === 1 || c.w >= 25 ? 'span2' : ''}"><span>${esc(c.h)} <i>${colName(j)}</i></span><textarea class="inp" rows="${j === 1 ? 2 : 1}" data-k="b.${i}.rows.${ri}.c.${j}" ${dis()}>${esc(v)}</textarea></label>` : `<label class="fld"><span>${esc(c.h)} <i>${colName(j)}</i></span><input class="inp num ${c.t === 'prod' ? 'calc' : ''}" inputmode="decimal" data-k="b.${i}.rows.${ri}.c.${j}" value="${esc(v)}" placeholder="${c.t === 'prod' && cell.txt ? esc(cell.txt) : ''}" data-ph="${i}:${ri}:${j}" ${dis()}></label>`; }).join('')}
        </div></div>`).join('')}</div>`;
    }
    const adj = (b.adj || []).map((a, j) => `<div class="adjrow"><input class="inp" data-k="b.${i}.adj.${j}.label" value="${esc(a.label)}" ${dis()}>
      <select class="inp w" data-k="b.${i}.adj.${j}.sign" data-type="num" ${dis()}><option value="1" ${a.sign !== -1 ? 'selected' : ''}>+</option><option value="-1" ${a.sign === -1 ? 'selected' : ''}>−</option></select>
      <input class="inp w num" inputmode="decimal" data-k="b.${i}.adj.${j}.value" value="${esc(a.value)}" ${dis()}>
      <select class="inp w" data-k="b.${i}.adj.${j}.mode" ${dis()}><option value="pct" ${a.mode === 'pct' ? 'selected' : ''}>%</option><option value="amt" ${a.mode !== 'pct' ? 'selected' : ''}>৳</option></select>
      <button class="ibtn sm" data-act="adjDel" data-i="${i}" data-j="${j}" ${dis()}>${ic('x')}</button></div>`).join('');
    return `${colsEd}
      <div class="row between tb-h"><b>${L('Rows', 'সারি')} (${b.rows.length})</b><button class="btn sm ghost" data-act="gridTog">${ic(grid ? 'list' : 'table')} ${grid ? L('Card view', 'কার্ড ভিউ') : L('Grid view', 'গ্রিড ভিউ')}</button></div>
      ${rowsEd}
      <div class="row gap wrap"><button class="btn sm pri" data-act="rowAdd" data-i="${i}" ${dis()}>${ic('plus')} ${L('Row', 'সারি')}</button><button class="btn sm" data-act="secAdd" data-i="${i}" ${dis()}>${ic('plus')} ${L('Section', 'সেকশন')}</button><button class="btn sm" data-act="paste" data-i="${i}" ${dis()}>${ic('copy')} ${L('Paste from Excel', 'এক্সেল থেকে পেস্ট')}</button><button class="btn sm ghost" data-act="rowClean" data-i="${i}" ${dis()}>${L('Remove empty rows', 'ফাঁকা সারি মুছুন')}</button></div>
      <div class="subcard"><div class="sc-h"><b>${L('Totals', 'যোগফল')}</b><span class="tot" data-tot="${i}">${L('Grand', 'সর্বমোট')}: <b>${fmtNum(T.grand, 2, cfg.grouping || MW.sys.grouping)}</b></span></div>
        <div class="row gap wrap">${chk(`b.${i}.showSub`, b.showSub, L('Show Sub Total', 'সাব টোটাল দেখান'))}${chk(`b.${i}.showGrand`, b.showGrand !== false, L('Show Grand Total', 'সর্বমোট দেখান'))}${chk(`b.${i}.roundGrand`, b.roundGrand, L('Round grand total', 'সর্বমোট রাউন্ড'))}</div>
        <div class="grid2">${fld(L('Sub total label', 'সাব টোটালের লেবেল'), inp(`b.${i}.subLabel`, b.subLabel || 'Sub Total'))}${fld(L('Grand total label', 'সর্বমোটের লেবেল'), inp(`b.${i}.grandLabel`, b.grandLabel || 'Grand Total'))}</div>
        <div class="adjs">${adj}</div>
        <div class="row gap wrap"><button class="btn sm" data-act="adjAdd" data-v="vat" data-i="${i}" ${dis()}>+ VAT</button><button class="btn sm" data-act="adjAdd" data-v="ait" data-i="${i}" ${dis()}>+ AIT/Tax</button><button class="btn sm" data-act="adjAdd" data-v="disc" data-i="${i}" ${dis()}>+ ${L('Discount', 'ডিসকাউন্ট')}</button><button class="btn sm" data-act="adjAdd" data-v="less" data-i="${i}" ${dis()}>+ ${L('Less (advance / previous bill)', 'বাদ (অগ্রিম / আগের বিল)')}</button><button class="btn sm" data-act="adjAdd" data-v="custom" data-i="${i}" ${dis()}>+ ${L('Custom', 'অন্যান্য')}</button></div>
      </div>`;
  }
  function refreshTableCalc(i) {
    const b = S.doc.blocks[i]; const T = computeTable(Object.assign({}, b, { _grp: cfg.grouping || MW.sys.grouping, _dec: num(cfg.decimals) }));
    $$(`[data-ph^="${i}:"]`, left).forEach(inp => { const [, ri, j] = inp.dataset.ph.split(':').map(Number); const c = T.rows[ri] && T.rows[ri].cells && T.rows[ri].cells[j]; if (c && b.cols[j].t === 'prod') inp.placeholder = c.txt; });
    $$(`[data-amt^="${i}:"]`, left).forEach(s => { const ri = +s.dataset.amt.split(':')[1]; const c = T.rows[ri] && T.rows[ri].cells && T.totalCol >= 0 ? T.rows[ri].cells[T.totalCol] : null; s.textContent = c ? c.txt : ''; });
    const t = $(`[data-tot="${i}"] b`, left); if (t) t.textContent = fmtNum(T.grand, 2, cfg.grouping || MW.sys.grouping);
    const w = $$('.wordsprev', left); if (w.length) { const D = docData(S.rec, S.doc, cfg); const wb = S.doc.blocks.filter(x => x.type === 'words'); w.forEach((e, k) => { if (wb[k]) e.textContent = amountWords(D.tables[0] ? D.tables[0].grand : 0, wb[k]); }); }
  }

  function drawEditor() {
    const blocks = S.doc.blocks;
    left.innerHTML = infoCard() + blocks.map((b, i) => `<div class="card bcard ${b.hidden ? 'off' : ''}" data-i="${i}">
      <div class="bc-h"><button class="bc-t" data-act="toggle" data-i="${i}">${ic(BLOCKS[b.type].icon)}<b>${L(BLOCKS[b.type].en, BLOCKS[b.type].bn)}</b><small>${esc(blockSummary(b))}</small>${ic(S.open[b.id] ? 'up' : 'down', 'chev')}</button>
        <div class="bc-a"><button class="ibtn sm" data-act="up" data-i="${i}" ${dis()} title="${L('Move up', 'উপরে')}">${ic('up')}</button><button class="ibtn sm" data-act="bmenu" data-i="${i}" ${dis()}>${ic('more')}</button></div></div>
      ${S.open[b.id] ? `<div class="bc-b">${blockBody(b, i)}</div>` : ''}</div>`).join('') +
      `<button class="btn block dashed" id="addBlk" ${dis()}>${ic('plus')} ${L('Add element', 'এলিমেন্ট যোগ করুন')}</button><div class="ed-bottom-space"></div>`;
    $('#addBlk', left).onclick = addBlockMenu;
    const ub = $('#unlockBtn', left); if (ub) ub.onclick = async () => { if (cfg.lockOnFinal !== false && !isAdmin()) return toast(L('Only admin can unlock', 'শুধু অ্যাডমিন আনলক করতে পারেন'), 'er'); S.rec.status = 'draft'; S.dirty = true; await save(true); drawEditor(); };
    $$('details[data-open]', left).forEach(d => d.ontoggle = () => { S.open[d.dataset.open] = d.open; });
    $$('textarea', left).forEach(autoGrow);
    showSave();
  }
  function blockSummary(b) {
    if (b.type === 'header') return (b.subject || '').slice(0, 60);
    if (b.type === 'title' || b.type === 'text') return (b.text || '').replace(/\s+/g, ' ').slice(0, 60);
    if (b.type === 'table') return b.rows.length + ' ' + L('rows', 'সারি');
    if (b.type === 'terms') return (b.items || []).length + ' ' + L('points', 'পয়েন্ট');
    if (b.type === 'sign') return (b.items || []).map(x => x.label || x.name || x.des).filter(Boolean).join(', ');
    return '';
  }
  function autoGrow(t) { t.style.height = 'auto'; t.style.height = Math.min(400, t.scrollHeight + 2) + 'px'; }

  function setPath(obj, path, v) { const ks = path.split('.'); let o = obj; for (let i = 0; i < ks.length - 1; i++) { const k = ks[i]; if (o[k] == null) o[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[k]; } o[ks[ks.length - 1]] = v; }

  /* input binding (delegated) */
  left.addEventListener('input', (e) => {
    const t = e.target; if (locked()) return;
    if (t.tagName === 'TEXTAREA') autoGrow(t);
    if (t.dataset.k) {
      let v = t.type === 'checkbox' ? t.checked : t.value;
      if (t.type === 'number' || t.dataset.type === 'num') v = t.value === '' ? '' : num(t.value);
      const path = t.dataset.k.replace(/^b\./, ''); setPath(S.doc.blocks, path, v);
      const bi = +path.split('.')[0]; const b = S.doc.blocks[bi];
      if (b && b.type === 'table') refreshTableCalc(bi);
      if (b && b.type === 'words') { const w = t.closest('.bc-b').querySelector('.wordsprev'); if (w) { const D = docData(S.rec, S.doc, cfg); w.textContent = amountWords(D.tables[0] ? D.tables[0].grand : 0, b); } }
      if (b && /\.(t|h)$/.test(path) && /cols/.test(path) && e.type === 'input' && t.tagName === 'SELECT') rerenderBlock(bi);
      changed();
    } else if (t.dataset.r) {
      S.rec[t.dataset.r] = t.value; if (t.dataset.r === 'ref_no') setTopBar();
      if (t.dataset.r === 'parent_id' && t.value) { const p = projects.find(x => x.id === t.value); if (p) { S.rec.subfolder = p.title; S.rec.folder = p.folder || S.rec.folder; drawEditor(); } }
      changed();
    } else if (t.dataset.p) {
      let v = t.type === 'checkbox' ? t.checked : t.value; if (t.type === 'number') v = num(v);
      setPath(S.doc.page, t.dataset.p, v); changed();
    }
  });
  left.addEventListener('change', (e) => { const t = e.target; if (t.tagName === 'SELECT' && t.dataset.k && /cols\.\d+\.t$/.test(t.dataset.k)) rerenderBlock(+t.dataset.k.split('.')[1]); if (t.type === 'checkbox' || t.tagName === 'SELECT') { if (!t.dataset.k && !t.dataset.p && !t.dataset.r) return; } });
  function rerenderBlock(i) { const c = $(`.bcard[data-i="${i}"] .bc-b`, left); if (c) { c.innerHTML = blockBody(S.doc.blocks[i], i); $$('textarea', c).forEach(autoGrow); } }

  /* click actions (delegated) */
  left.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-act]'); if (!t) return;
    const act = t.dataset.act, i = +t.dataset.i, j = +t.dataset.j; const b = S.doc.blocks[i];
    if (act === 'toggle') { S.open[b.id] = !S.open[b.id]; drawEditor(); return; }
    if (act === 'gridTog') { S.grid = !(S.grid != null ? S.grid : S.wide); LS.set('gridEdit', S.grid); drawEditor(); return; }
    if (act === 'hdrEdit') { const h = headerById(S.doc.page.header); if (h && await headerDesigner(clone(h))) { drawEditor(); renderPreview(); } return; }
    if (locked()) return;
    if (act === 'hdrPick') return pickHeader();
    if (act === 'typeChg') return changeType();
    const re = () => { rerenderBlock(i); changed(); };
    switch (act) {
      case 'up': if (i > 0) { [S.doc.blocks[i - 1], S.doc.blocks[i]] = [S.doc.blocks[i], S.doc.blocks[i - 1]]; drawEditor(); changed(); } break;
      case 'bmenu': {
        const v = await menu([{ icon: 'up', label: L('Move up', 'উপরে সরান'), value: 'up' }, { icon: 'down', label: L('Move down', 'নিচে সরান'), value: 'down' }, { icon: 'copy', label: L('Duplicate', 'ডুপ্লিকেট'), value: 'dup' }, { icon: 'eye', label: b.hidden ? L('Show in document', 'ডকুমেন্টে দেখান') : L('Hide from document', 'ডকুমেন্ট থেকে লুকান'), value: 'hide' }, '-', { icon: 'trash', label: L('Delete', 'মুছুন'), value: 'del', danger: true }], L(BLOCKS[b.type].en, BLOCKS[b.type].bn));
        if (v === 'up' && i > 0) [S.doc.blocks[i - 1], S.doc.blocks[i]] = [S.doc.blocks[i], S.doc.blocks[i - 1]];
        if (v === 'down' && i < S.doc.blocks.length - 1) [S.doc.blocks[i + 1], S.doc.blocks[i]] = [S.doc.blocks[i], S.doc.blocks[i + 1]];
        if (v === 'dup') { const c = clone(b); c.id = uid().slice(0, 8); S.doc.blocks.splice(i + 1, 0, c); }
        if (v === 'hide') b.hidden = !b.hidden;
        if (v === 'del') { if (!(await confirmBox(L('Delete this element?', 'এই এলিমেন্ট মুছবেন?'), { danger: true }))) return; S.doc.blocks.splice(i, 1); }
        if (v) { drawEditor(); changed(); } break;
      }
      case 'itemAdd': b.items.push(''); re(); break;
      case 'itemDel': b.items.splice(j, 1); re(); break;
      case 'termsDefault': b.items = (cfg.terms || []).slice(); if (cfg.termsTitle) b.title = cfg.termsTitle; re(); break;
      case 'sigAdd': b.items.push({ label: '', name: '', des: '', company: '' }); re(); break;
      case 'sigDel': b.items.splice(j, 1); re(); break;
      case 'sigDefault': b.items = defaultSigs(cfg, dt); re(); break;
      case 'sigImg': case 'imgUp': {
        const f = await pickFile(); if (!f) return;
        try { loading(true, L('Uploading…', 'আপলোড হচ্ছে…')); const url = await uploadImage(f, act === 'sigImg' ? 'signatures' : b.type === 'seal' ? 'seals' : 'images', { max: 1400 }); if (act === 'sigImg') b.items[j].img = url; else b.src = url; re(); } catch (er) { toast(errMsg(er), 'er'); } finally { loading(false); }
        break;
      }
      case 'sigImgDel': b.items[j].img = ''; re(); break;
      case 'imgSaved': b.src = t.dataset.u; re(); break;
      case 'imgDel': b.src = ''; re(); break;
      case 'colAdd': b.cols.push({ h: 'Column', t: 'text', w: 12, a: 'c' }); b.rows.forEach(r => { if (r.type !== 'sec') (r.c = r.c || []).push(''); }); re(); break;
      case 'colDel': if (b.cols.length <= 1) return; if (!(await confirmBox(L('Delete this column and its data?', 'কলাম ও তার ডাটা মুছবেন?'), { danger: true }))) return; b.cols.splice(j, 1); b.rows.forEach(r => { if (r.type !== 'sec' && r.c) r.c.splice(j, 1); }); re(); break;
      case 'colUp': if (j > 0) { [b.cols[j - 1], b.cols[j]] = [b.cols[j], b.cols[j - 1]]; b.rows.forEach(r => { if (r.type !== 'sec' && r.c) [r.c[j - 1], r.c[j]] = [r.c[j], r.c[j - 1]]; }); re(); } break;
      case 'rowAdd': { const last = [...b.rows].reverse().find(r => r.type !== 'sec'); b.rows.push({ c: b.cols.map((c, k) => (c.t === 'text' && k > 1 && last && last.c) ? (last.c[k] || '') : (c.t === 'mul' && /^no\.?$/i.test(c.h) ? '1' : '')) }); re(); setTimeout(() => { const all = $$(`.bcard[data-i="${i}"] [data-k^="b.${i}.rows.${b.rows.length - 1}."]`, left); const f = all.find(x => x.tagName === 'TEXTAREA') || all[0]; if (f) { f.focus(); f.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, 50); break; }
      case 'secAdd': b.rows.push({ type: 'sec', c: [''] }); re(); break;
      case 'rowClean': b.rows = b.rows.filter(r => r.type === 'sec' ? (r.c || [])[0] : (r.c || []).some((v, k) => b.cols[k] && b.cols[k].t !== 'sl' && String(v || '').trim())); if (!b.rows.length) b.rows.push({ c: b.cols.map(() => '') }); re(); break;
      case 'rowMenu': {
        const r = b.rows[j];
        const v = await menu([{ icon: 'plus', label: L('Insert row above', 'উপরে সারি'), value: 'above' }, { icon: 'plus', label: L('Insert row below', 'নিচে সারি'), value: 'below' }, { icon: 'copy', label: L('Duplicate row', 'সারি কপি'), value: 'dup' }, { icon: 'up', label: L('Move up', 'উপরে সরান'), value: 'up' }, { icon: 'down', label: L('Move down', 'নিচে সরান'), value: 'down' }, { icon: 'text', label: r.type === 'sec' ? L('Make normal row', 'সাধারণ সারি করুন') : L('Make section heading', 'সেকশন শিরোনাম করুন'), value: 'sec' }, '-', { icon: 'trash', label: L('Delete row', 'সারি মুছুন'), value: 'del', danger: true }], L('Row', 'সারি') + ' ' + (j + 2));
        const blank = () => ({ c: b.cols.map(() => '') });
        if (v === 'above') b.rows.splice(j, 0, blank());
        if (v === 'below') b.rows.splice(j + 1, 0, blank());
        if (v === 'dup') b.rows.splice(j + 1, 0, clone(r));
        if (v === 'up' && j > 0) [b.rows[j - 1], b.rows[j]] = [b.rows[j], b.rows[j - 1]];
        if (v === 'down' && j < b.rows.length - 1) [b.rows[j + 1], b.rows[j]] = [b.rows[j], b.rows[j + 1]];
        if (v === 'sec') { if (r.type === 'sec') { const txt = (r.c || [])[0] || ''; b.rows[j] = { c: b.cols.map((c, k) => c.t === 'text' && k === b.cols.findIndex(x => x.t === 'text') ? txt : '') }; } else { const txt = (r.c || []).find((x, k) => b.cols[k] && b.cols[k].t === 'text' && x) || ''; b.rows[j] = { type: 'sec', c: [txt] }; } }
        if (v === 'del') b.rows.splice(j, 1);
        if (v) re(); break;
      }
      case 'paste': pasteRows(b, i); break;
      case 'adjAdd': { const tv = t.dataset.v; const presets = { vat: { label: 'VAT ' + (num(cfg.vat) || 15) + '%', mode: 'pct', value: num(cfg.vat) || 15, sign: 1 }, ait: { label: 'AIT ' + (num(cfg.ait) || 5) + '%', mode: 'pct', value: num(cfg.ait) || 5, sign: 1 }, disc: { label: 'Less: Discount', mode: 'amt', value: 0, sign: -1 }, less: { label: 'Less: Previous Bill / Advance', mode: 'amt', value: 0, sign: -1 }, custom: { label: 'Other', mode: 'amt', value: 0, sign: 1 } }; (b.adj = b.adj || []).push(presets[tv]); b.showSub = true; re(); break; }
      case 'adjDel': b.adj.splice(j, 1); re(); break;
    }
  });
  function pasteRows(b, i) {
    const s = sheet({ title: L('Paste rows from Excel / Sheets', 'এক্সেল / শিট থেকে সারি পেস্ট'), body: `<p class="muted small">${L('Copy cells in Excel or Google Sheets and paste here. Columns are filled left to right, skipping the SL column.', 'এক্সেল বা গুগল শিটে সেল কপি করে এখানে পেস্ট করুন। SL কলাম বাদ দিয়ে বাম থেকে ডানে বসবে।')}</p><textarea class="inp mono" rows="8" id="pz"></textarea><label class="tog"><input type="checkbox" id="pzRep"><span></span>${L('Replace existing rows', 'আগের সারি মুছে দিন')}</label>`, foot: `<button class="btn pri" id="pzOk">${L('Add rows', 'সারি যোগ করুন')}</button>` });
    s.$('#pzOk').onclick = () => {
      const lines = s.$('#pz').value.replace(/\r/g, '').split('\n').filter(l => l.trim());
      const targets = b.cols.map((c, k) => c.t === 'sl' ? -1 : k).filter(k => k >= 0);
      const rows = lines.map(l => { const parts = l.split('\t'); const c = b.cols.map(() => ''); targets.forEach((k, n) => { if (parts[n] != null) c[k] = parts[n].trim(); }); return { c }; });
      if (s.$('#pzRep').checked) b.rows = rows; else b.rows.push(...rows);
      s.close(); rerenderBlock(i); changed(); toast(rows.length + ' ' + L('rows added', 'সারি যোগ হয়েছে'), 'ok');
    };
  }
  async function addBlockMenu() {
    const v = await menu(Object.keys(BLOCKS).map(k => ({ icon: BLOCKS[k].icon, label: L(BLOCKS[k].en, BLOCKS[k].bn), value: k })), L('Add element', 'এলিমেন্ট যোগ'));
    if (!v) return; const b = newBlock(v, cfg, dt);
    // place seal before signatures by default
    const si = S.doc.blocks.findIndex(x => x.type === 'sign');
    if (v === 'seal' && si >= 0) S.doc.blocks.splice(si, 0, b); else S.doc.blocks.push(b);
    S.open[b.id] = true; drawEditor(); changed();
    const c = $(`.bcard[data-i="${S.doc.blocks.indexOf(b)}"]`, left); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // open the first useful card for new docs
  if (!S.rec.updated_at || Date.now() - new Date(S.rec.created_at || 0).getTime() < 15000) { const h = S.doc.blocks.find(b => b.type === 'header') || S.doc.blocks[0]; if (h) S.open[h.id] = true; }
  drawEditor(); renderPreview();

  const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); undo(); } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') { e.preventDefault(); doPrint(); } };
  document.addEventListener('keydown', onKey);
  const beforeUnload = (e) => { if (S.dirty) { save(true); e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', beforeUnload);
  const offData = onData((ev) => { if (ev.remote && ev.rec && ev.rec.id === S.rec.id && !S.dirty) { S.rec = clone(ev.rec); S.doc = S.rec.data.doc; drawEditor(); renderPreview(); toast(L('Updated from another device', 'অন্য ডিভাইস থেকে আপডেট হয়েছে')); } });
  return { unmount: () => { if (S.dirty) save(true); ro.disconnect(); document.removeEventListener('keydown', onKey); window.removeEventListener('beforeunload', beforeUnload); offData(); } };
}

/* =====================================================================
 *  HEADERS — একাধিক হেডার, একটা ডিফল্ট, নতুন হেডার খালি আসে
 * ===================================================================== */
async function headersView(el, ctx) {
  ctx.setTop({ title: L('Headers', 'হেডার'), sub: L('Documents', 'ডকুমেন্ট'), back: '#/app/docs', gear: () => ctx.go('#/app/docs/settings'), more: () => menu([{ icon: 'plus', label: L('New empty header', 'নতুন খালি হেডার'), run: addNew }, { icon: 'file', label: L('Documents', 'ডকুমেন্ট'), run: () => ctx.go('#/app/docs') }]) });
  async function addNew() { const list = headers().slice(); const h = emptyHeader(list.length + 1); if (!list.length) h.default = true; const r = await headerDesigner(h, true); if (r) draw(); }
  function draw() {
    const list = headers();
    el.innerHTML = `<div class="pad narrow">
      <div class="card"><p class="muted small" style="margin:0">${L('No header is used by default. Create your own headers here — a new header starts empty and you design it. Mark one as default; when you add a header to a document the default is picked, and you can choose any other.', 'ডিফল্টভাবে কোনো হেডার থাকে না। এখানে নিজের হেডার তৈরি করুন — নতুন হেডার খালি আসে, আপনি নিজে ডিজাইন করবেন। একটাকে ডিফল্ট দিন; ডকুমেন্টে হেডার নিলে ডিফল্টটা আসবে, চাইলে অন্যটা বাছবেন।')}</p></div>
      <div class="hlist">${list.map(h => `<div class="hitem ${h.default ? 'def' : ''}">
          <div class="hthumb" data-ed="${h.id}">${thumbHtml(h)}</div>
          <div class="hmeta"><b>${esc(h.name || L('Header', 'হেডার'))}</b>${h.default ? `<span class="chip ok sm">${ic('check')}${L('Default', 'ডিফল্ট')}</span>` : ''}<small class="muted">${esc({ design: L('Designed', 'ডিজাইন করা'), image: L('Image banner', 'ছবির ব্যানার'), pad: L('Full-page pad', 'পুরো পেজ প্যাড') }[h.mode] || '')}</small></div>
          <div class="hact"><button class="btn sm" data-ed="${h.id}">${ic('edit')} ${L('Design', 'ডিজাইন')}</button><button class="ibtn sm" data-hm="${h.id}">${ic('more')}</button></div></div>`).join('') || `<div class="empty sm">${ic('text')}<b>${L('No headers yet', 'এখনো কোনো হেডার নেই')}</b><p>${L('Documents will print without a header.', 'ডকুমেন্ট হেডার ছাড়া প্রিন্ট হবে।')}</p></div>`}</div>
      <button class="btn pri block" id="hNew">${ic('plus')} ${L('New header (starts empty)', 'নতুন হেডার (খালি)')}</button></div>`;
    $('#hNew', el).onclick = addNew;
    $$('[data-ed]', el).forEach(b => b.onclick = async () => { const h = headers().find(x => x.id === b.dataset.ed); if (h && await headerDesigner(clone(h))) draw(); });
    $$('[data-hm]', el).forEach(b => b.onclick = async () => {
      const id = b.dataset.hm; const list = clone(headers()); const h = list.find(x => x.id === id); if (!h) return;
      const v = await menu([
        h.default ? null : { icon: 'check', label: L('Make default', 'ডিফল্ট করুন'), value: 'def' },
        { icon: 'copy', label: L('Duplicate', 'কপি করুন'), value: 'dup' },
        { icon: 'edit', label: L('Rename', 'নাম বদলান'), value: 'ren' },
        '-', { icon: 'trash', label: L('Delete', 'মুছুন'), value: 'del', danger: true }
      ], h.name);
      if (v === 'def') { list.forEach(x => x.default = x.id === id); }
      else if (v === 'dup') { const n = Object.assign(clone(h), { id: uid().slice(0, 8), name: h.name + ' (2)', default: false }); list.push(n); }
      else if (v === 'ren') { const n = await promptBox(L('Header name', 'হেডারের নাম'), h.name); if (!n) return; h.name = n; }
      else if (v === 'del') { if (!(await confirmBox(L('Delete this header? Documents using it will print without a header.', 'হেডারটি মুছবেন? যেসব ডকুমেন্টে এটা আছে সেগুলো হেডার ছাড়া প্রিন্ট হবে।'), { danger: true }))) return; list.splice(list.indexOf(h), 1); if (h.default && list[0]) list[0].default = true; }
      else return;
      await saveHeaders(list); toast(L('Saved', 'সেভ হয়েছে'), 'ok'); draw();
    });
  }
  draw();
  const off = onData((ev) => { if (ev.type === 'settings' && ev.key === 'app:docs' && ev.remote) draw(); });
  return { unmount: off };
}
function thumbHtml(h) {
  const HH = headerHtml(h, 50);
  return `<div class="a4 hthumb-pg" style="width:${PW}px;height:300px">${HH.pad ? `<img class="a4-pad" src="${esc(HH.pad)}" alt="">` : ''}${HH.top}</div>`;
}

/** হেডার ডিজাইনার (লাইভ প্রিভিউ সহ) — সেভ হলে header ফেরত দেয় */
export function headerDesigner(H, isNew) {
  return new Promise((resolve) => {
    let saved = null;
    const fonts = FONTS.map(f => `<option ${f === H.titleFont ? 'selected' : ''}>${f}</option>`).join('');
    const f = (label, html, cls = '') => `<label class="fld ${cls}"><span>${esc(label)}</span>${html}</label>`;
    const i = (k, type = 'text', extra = '') => `<input class="inp" name="${k}" type="${type}" value="${esc(H[k] == null ? '' : H[k])}" ${extra}>`;
    const col = (k) => `<input class="inp color" name="${k}" type="color" value="${esc(H[k] || '#111111')}">`;
    const t = (k, label) => `<label class="tog"><input type="checkbox" name="${k}" ${H[k] !== false ? 'checked' : ''}><span></span>${esc(label)}</label>`;
    const img = (k, label) => `<div class="imgpick" data-img="${k}">${H[k] ? `<img src="${esc(H[k])}" alt="">` : `<span class="muted small">${L('No image', 'ছবি নেই')}</span>`}<div class="row gap-s"><button type="button" class="btn sm" data-up="${k}">${ic('upload')} ${esc(label)}</button>${H[k] ? `<button type="button" class="btn sm ghost" data-rm="${k}">${ic('x')}</button>` : ''}</div></div>`;
    const body = `<div class="hdz">
      <div class="hdz-pv"><div class="hdz-pages" id="hzPv"></div></div>
      <form class="hdz-form" id="hzF" onsubmit="return false">
        <div class="grid2">${f(L('Header name', 'হেডারের নাম'), i('name'))}${f(L('Type', 'ধরন'), `<select class="inp" name="mode"><option value="design">${L('Design it (logo + text)', 'ডিজাইন করুন (লোগো + লেখা)')}</option><option value="image">${L('Image banner (top)', 'ছবির ব্যানার (উপরে)')}</option><option value="pad">${L('Full-page pad image', 'পুরো পেজ প্যাডের ছবি')}</option></select>`)}</div>
        <label class="tog"><input type="checkbox" name="default" ${H.default ? 'checked' : ''}><span></span>${L('Default header', 'ডিফল্ট হেডার')}</label>
        <div data-m="design">
          <h4>${L('Logo', 'লোগো')}</h4>${img('logo', L('Upload logo', 'লোগো আপলোড'))}
          <div class="grid3">${f(L('Logo side', 'লোগোর পাশ'), `<select class="inp" name="logoPos"><option value="left">${L('Left', 'বামে')}</option><option value="right">${L('Right', 'ডানে')}</option></select>`)}${f(L('Logo height (mm)', 'লোগোর উচ্চতা (মিমি)'), i('logoH', 'number', 'step="1"'))}${f(L('Layout', 'সাজানো'), `<select class="inp" name="align"><option value="left">${L('Side by side', 'পাশাপাশি')}</option><option value="center">${L('Centered', 'মাঝখানে')}</option></select>`)}</div>
          <h4>${L('Name / title', 'নাম / শিরোনাম')}</h4>
          ${f(L('Title (company name)', 'শিরোনাম (কোম্পানির নাম)'), `<textarea class="inp" name="title" rows="1">${esc(H.title || '')}</textarea>`)}
          <div class="grid3">${f(L('Size', 'সাইজ'), i('titleSize', 'number'))}${f(L('Color', 'রং'), col('titleColor'))}${f(L('Font', 'ফন্ট'), `<select class="inp" name="titleFont">${fonts}</select>`)}</div>${t('titleBold', L('Bold', 'বোল্ড'))}
          ${f(L('Sub-title / slogan', 'সাব-টাইটেল / স্লোগান'), `<textarea class="inp" name="sub" rows="1">${esc(H.sub || '')}</textarea>`)}
          <div class="grid2">${f(L('Size', 'সাইজ'), i('subSize', 'number'))}${f(L('Color', 'রং'), col('subColor'))}</div>
          <h4>${L('Contact info', 'যোগাযোগের তথ্য')}</h4>
          ${f(L('Address, phone, email (one per line)', 'ঠিকানা, ফোন, ইমেইল (প্রতি লাইনে একটা)'), `<textarea class="inp" name="info" rows="3">${esc(H.info || '')}</textarea>`)}
          <div class="grid3">${f(L('Size', 'সাইজ'), i('infoSize', 'number'))}${f(L('Color', 'রং'), col('infoColor'))}${f(L('Position', 'অবস্থান'), `<select class="inp" name="infoPos"><option value="right">${L('Right side', 'ডান পাশে')}</option><option value="below">${L('Below title', 'শিরোনামের নিচে')}</option></select>`)}</div>
          <h4>${L('Line & spacing', 'লাইন ও ফাঁকা')}</h4>
          ${t('line', L('Line under header', 'হেডারের নিচে লাইন'))}
          <div class="grid3">${f(L('Line color', 'লাইনের রং'), col('lineColor'))}${f(L('Line width', 'লাইনের পুরুত্ব'), i('lineW', 'number'))}${f(L('Top space (mm)', 'উপরে ফাঁকা (মিমি)'), i('top', 'number'))}</div>
          <button type="button" class="btn sm ghost" id="hzCo">${ic('briefcase')} ${L('Fill from company info', 'কোম্পানির তথ্য দিয়ে পূরণ')}</button>
        </div>
        <div data-m="image"><h4>${L('Banner image', 'ব্যানারের ছবি')}</h4><p class="muted small">${L('A wide image (full page width). Height is kept automatically.', 'চওড়া ছবি (পুরো পেজের প্রস্থ)। উচ্চতা অটো থাকবে।')}</p>${img('img', L('Upload banner', 'ব্যানার আপলোড'))}</div>
        <div data-m="pad"><h4>${L('Full-page pad', 'পুরো পেজ প্যাড')}</h4><p class="muted small">${L('Your complete A4 letterhead as an image. Set where the writing starts and ends.', 'পুরো A4 প্যাডের ছবি। লেখা কোথা থেকে শুরু আর কোথায় শেষ হবে সেট করুন।')}</p>${img('pad', L('Upload pad', 'প্যাড আপলোড'))}
          <div class="grid2">${f(L('Writing starts (inch from top)', 'লেখা শুরু (উপর থেকে ইঞ্চি)'), i('padT', 'number', 'step="0.1"'))}${f(L('Writing ends (inch from bottom)', 'লেখা শেষ (নিচ থেকে ইঞ্চি)'), i('padB', 'number', 'step="0.1"'))}</div></div>
        <div data-m="design image">
          <h4>${L('Space below header (mm)', 'হেডারের নিচে ফাঁকা (মিমি)')}</h4>${i('gap', 'number')}
          <h4>${L('Footer (optional)', 'ফুটার (ইচ্ছামতো)')}</h4>
          ${f(L('Footer text', 'ফুটারের লেখা'), `<textarea class="inp" name="footer" rows="2">${esc(H.footer || '')}</textarea>`)}
          <div class="grid2">${f(L('Size', 'সাইজ'), i('footerSize', 'number'))}${f(L('Color', 'রং'), col('footerColor'))}</div>${t('footerLine', L('Line above footer', 'ফুটারের উপরে লাইন'))}
          ${img('footImg', L('Or footer image', 'অথবা ফুটারের ছবি'))}
        </div>
      </form></div>`;
    const s = sheet({ title: isNew ? L('New header', 'নতুন হেডার') : L('Design header', 'হেডার ডিজাইন'), wide: true, cls: 'hdz-sheet', body,
      foot: `<button class="btn ghost" data-close>${L('Cancel', 'বাতিল')}</button><button class="btn pri" id="hzSave">${ic('save')} ${L('Save header', 'হেডার সেভ')}</button>`,
      onClose: () => resolve(saved) });
    const F = s.$('#hzF');
    ['mode', 'logoPos', 'align', 'infoPos'].forEach(k => { if (F[k]) F[k].value = H[k] || F[k].options[0].value; });
    const read = () => {
      ['name', 'mode', 'logoPos', 'align', 'title', 'titleColor', 'titleFont', 'sub', 'subColor', 'info', 'infoColor', 'infoPos', 'lineColor', 'footer', 'footerColor'].forEach(k => { if (F[k]) H[k] = F[k].value; });
      ['logoH', 'titleSize', 'subSize', 'infoSize', 'lineW', 'top', 'gap', 'footerSize', 'padT', 'padB'].forEach(k => { if (F[k]) H[k] = num(F[k].value); });
      ['titleBold', 'line', 'footerLine', 'default'].forEach(k => { if (F[k]) H[k] = F[k].checked; });
    };
    const pv = () => {
      read();
      s.$$('[data-m]').forEach(d => d.hidden = !d.dataset.m.split(' ').includes(H.mode));
      const side = 0.7 * 96, HH = headerHtml(H, side);
      const sample = `<div class="a4-content" style="position:absolute;left:${side}px;right:${side}px;top:${HH.top ? measureH(HH.top, PW) + num(H.gap) * 3.78 : H.mode === 'pad' ? num(H.padT) * 96 : 70}px;font:13px 'Hind Siliguri',sans-serif;color:#888"><p><b>Ref:</b> SCSQ202612-001 &nbsp; · &nbsp; <b>Date:</b> ${fmtDate(today())}</p><p>To<br>The Managing Director<br>…</p><p>${L('Your document text starts here…', 'আপনার ডকুমেন্টের লেখা এখান থেকে শুরু হবে…')}</p></div>`;
      const box = s.$('#hzPv');
      box.innerHTML = `<div class="a4" style="width:${PW}px;height:${PH}px">${HH.pad ? `<img class="a4-pad" src="${esc(HH.pad)}" alt="">` : ''}${HH.top}${sample}${HH.foot}</div>`;
      const w = box.parentElement.clientWidth - 8; box.style.zoom = String(Math.max(0.25, Math.min(1, w / PW)));
    };
    F.addEventListener('input', debounce(pv, 120)); F.addEventListener('change', pv);
    const bindImgs = () => {
      s.$$('[data-up]').forEach(b => b.onclick = async () => {
        const k = b.dataset.up; const file = await pickFile(); if (!file) return;
        try { loading(true); H[k] = await uploadImage(file, 'headers', { max: k === 'pad' ? 2480 : k === 'logo' ? 600 : 2000, jpeg: file.type === 'image/jpeg' }); }
        catch (e) { toast(errMsg(e), 'er'); } finally { loading(false); }
        refreshImg(k);
      });
      s.$$('[data-rm]').forEach(b => b.onclick = () => { H[b.dataset.rm] = ''; refreshImg(b.dataset.rm); });
    };
    const refreshImg = (k) => { const box = s.$(`[data-img="${k}"]`); box.innerHTML = `${H[k] ? `<img src="${esc(H[k])}" alt="">` : `<span class="muted small">${L('No image', 'ছবি নেই')}</span>`}<div class="row gap-s"><button type="button" class="btn sm" data-up="${k}">${ic('upload')} ${L('Upload', 'আপলোড')}</button>${H[k] ? `<button type="button" class="btn sm ghost" data-rm="${k}">${ic('x')}</button>` : ''}</div>`; bindImgs(); pv(); };
    bindImgs();
    s.$('#hzCo').onclick = () => { const c = MW.sys.company; if (!F.title.value) F.title.value = c.name || ''; if (!F.sub.value) F.sub.value = c.slogan || ''; if (!F.info.value) F.info.value = [c.address, c.phone && 'Phone: ' + c.phone, c.email && 'Email: ' + c.email, c.website].filter(Boolean).join('\n'); if (!H.logo && c.logo) { H.logo = c.logo; refreshImg('logo'); } pv(); };
    s.$('#hzSave').onclick = async () => {
      read(); if (!H.name.trim()) H.name = L('Header', 'হেডার');
      const list = clone(headers()); const ix = list.findIndex(x => x.id === H.id);
      if (ix >= 0) list[ix] = H; else list.push(H);
      if (H.default) list.forEach(x => x.default = x.id === H.id); else if (!list.some(x => x.default)) { /* কোনো ডিফল্ট না থাকলে ঠিক আছে */ }
      try { await saveHeaders(list); saved = H; toast(L('Header saved', 'হেডার সেভ হয়েছে'), 'ok'); s.close(); } catch (e) { toast(errMsg(e), 'er'); }
    };
    setTimeout(pv, 60);
  });
}

/* =====================================================================
 *  APP SETTINGS (⚙️) — নম্বর (প্রতি টাইপ), পেজ, টাকা, লেখা, স্বাক্ষর
 * ===================================================================== */
async function settingsView(el, ctx, tsel) {
  const c = docsCfg(); const types = clone(c.types || {}); let cur = tsel || 'quotation';
  ctx.setTop({ title: L('Document settings', 'ডকুমেন্ট সেটিংস'), sub: L('Documents', 'ডকুমেন্ট'), back: '#/app/docs', more: () => menu([{ icon: 'text', label: L('Headers', 'হেডার'), run: () => ctx.go('#/app/docs/headers') }, { icon: 'refresh', label: L('Reset to default', 'ডিফল্টে ফেরান'), run: reset }, { icon: 'gear', label: L('System settings', 'সিস্টেম সেটিংস'), run: () => ctx.go('#/settings') }]) });
  async function reset() { if (await confirmBox(L('Reset document settings to default? (Headers are kept)', 'ডকুমেন্ট সেটিংস ডিফল্টে ফেরাবেন? (হেডার থাকবে)'))) { await setSetting('app:docs', { headers: headers() }); toast(L('Reset done', 'ডিফল্টে ফেরানো হয়েছে'), 'ok'); settingsView(el, ctx); } }
  const f = (label, html, cls = '') => `<label class="fld ${cls}"><span>${esc(label)}</span>${html}</label>`;
  const i = (k, v, type = 'text', extra = '') => `<input class="inp" name="${k}" type="${type}" value="${esc(v == null ? '' : v)}" ${extra}>`;
  const dh = defaultHeader();
  el.innerHTML = `<form class="pad narrow settings-form" id="asf">
    <section class="card"><h3>${ic('text')} ${L('Headers', 'হেডার')}</h3>
      <p class="muted small">${headers().length ? L('Default header', 'ডিফল্ট হেডার') + ': <b>' + esc(dh ? dh.name : L('none', 'নেই')) + '</b> · ' + headers().length + ' ' + L('headers', 'টি হেডার') : L('No header yet. Documents start without a header.', 'এখনো কোনো হেডার নেই। ডকুমেন্ট হেডার ছাড়া শুরু হয়।')}</p>
      <a class="btn" href="#/app/docs/headers">${ic('edit')} ${L('Manage & design headers', 'হেডার তৈরি ও ডিজাইন')}</a></section>
    <section class="card"><h3>${ic('receipt')} ${L('Numbering & title (per type)', 'নম্বর ও শিরোনাম (প্রতি টাইপ)')}</h3>
      <div class="chips-scroll" id="tySel">${Object.keys(DTYPES).map(t => `<button type="button" class="chip ${t === cur ? 'on' : ''}" data-ty="${t}">${ic(DTYPES[t].icon)}${esc(dtName(t))}</button>`).join('')}</div>
      <div id="tyBox"></div></section>
    <section class="card"><h3>${ic('file')} ${L('Page (new documents)', 'পেজ (নতুন ডকুমেন্টে)')}</h3><div class="grid2">
      ${f(L('Top margin (inch)', 'উপরের মার্জিন (ইঞ্চি)'), i('m_t', c.margins.t, 'number', 'step="0.1"'))}${f(L('Bottom margin (inch)', 'নিচের মার্জিন (ইঞ্চি)'), i('m_b', c.margins.b, 'number', 'step="0.1"'))}
      ${f(L('Side margin (inch)', 'পাশের মার্জিন (ইঞ্চি)'), i('m_s', c.margins.s, 'number', 'step="0.1"'))}${f(L('Font size (px)', 'ফন্ট সাইজ (px)'), i('fontSize', c.fontSize, 'number', 'step="0.5"'))}
      ${f(L('Font', 'ফন্ট'), `<select class="inp" name="font">${FONTS.map(x => `<option ${x === c.font ? 'selected' : ''}>${x}</option>`).join('')}</select>`)}${f(L('Line height', 'লাইনের উচ্চতা'), i('lineHeight', c.lineHeight, 'number', 'step="0.05"'))}
      <div class="span2"><label class="tog"><input type="checkbox" name="pageNo" ${c.pageNo !== false ? 'checked' : ''}><span></span>${L('Page numbers', 'পেজ নম্বর')}</label></div>
    </div></section>
    <section class="card"><h3>${ic('cash')} ${L('Money & totals', 'টাকা ও যোগফল')}</h3><div class="grid2">
      ${f(L('Default VAT %', 'ডিফল্ট ভ্যাট %'), i('vat', c.vat, 'number', 'step="0.01"'))}${f(L('Default AIT/Tax %', 'ডিফল্ট এআইটি/ট্যাক্স %'), i('ait', c.ait, 'number', 'step="0.01"'))}
      ${f(L('Decimals', 'দশমিক'), i('decimals', c.decimals, 'number', 'min="0" max="4"'))}${f(L('Number grouping', 'সংখ্যার গ্রুপিং'), `<select class="inp" name="grouping"><option value="">${L('System default', 'সিস্টেম ডিফল্ট')}</option><option value="bd">1,00,000</option><option value="intl">100,000</option></select>`)}
      ${f(L('Currency word', 'মুদ্রার শব্দ'), i('currency', c.currency))}${f(L('In-words language', 'কথায় লেখার ভাষা'), `<select class="inp" name="wordsLang"><option value="en">English</option><option value="bn">বাংলা</option></select>`)}
      ${f(L('In-words system', 'কথায় পদ্ধতি'), `<select class="inp" name="wordsSys"><option value="bd">Lakh / Crore</option><option value="intl">Million / Billion</option></select>`)}${f(L('In-words prefix', 'কথায় শুরুর লেখা'), i('wordsPrefix', c.wordsPrefix))}
    </div></section>
    <section class="card"><h3>${ic('words')} ${L('Default text', 'ডিফল্ট লেখা')}</h3>
      ${f(L('Greeting', 'সম্বোধন'), i('greeting', c.greeting))}${f(L('Closing', 'শেষের লেখা'), i('closing', c.closing))}
      ${f(L('Terms title', 'শর্তাবলীর শিরোনাম'), i('termsTitle', c.termsTitle))}${f(L('Default terms (one per line)', 'ডিফল্ট শর্তাবলী (প্রতি লাইনে একটা)'), `<textarea class="inp" name="terms" rows="6">${esc((c.terms || []).join('\n'))}</textarea>`)}
    </section>
    <section class="card"><h3>${ic('pen')} ${L('Default signatories', 'ডিফল্ট স্বাক্ষরকারী')}</h3><p class="muted small">${L('Empty = use the ones from System Settings. One per line: Heading | Name | Designation | Company', 'ফাঁকা = সিস্টেম সেটিংসের গুলো। প্রতি লাইনে: হেডিং | নাম | পদবী | কোম্পানি')}</p>
      <textarea class="inp" name="signatories" rows="3" placeholder="Prepared By | Name | Engineer | ${esc(MW.sys.company.name)}">${esc((c.signatories || []).map(s => [s.label, s.name, s.des, s.company].join(' | ')).join('\n'))}</textarea></section>
    <section class="card"><h3>${ic('lock')} ${L('Behaviour', 'আচরণ')}</h3>
      <label class="tog"><input type="checkbox" name="autoSave" ${c.autoSave !== false ? 'checked' : ''}><span></span>${L('Auto-save while editing', 'এডিটের সময় অটো-সেভ')}</label>
      <label class="tog"><input type="checkbox" name="lockOnFinal" ${c.lockOnFinal !== false ? 'checked' : ''}><span></span>${L('Only admin can unlock final documents', 'ফাইনাল ডকুমেন্ট শুধু অ্যাডমিন আনলক করবেন')}</label></section>
    <div class="savebar"><button class="btn pri" type="submit">${ic('save')} ${L('Save settings', 'সেটিংস সেভ')}</button></div>
  </form>`;
  const form = $('#asf', el);
  form.grouping.value = c.grouping || ''; form.wordsLang.value = c.wordsLang; form.wordsSys.value = c.wordsSys;
  const tyBox = $('#tyBox', el);
  const tyVals = (t) => { const b = appCfg(t); return Object.assign({ prefix: b.prefix, numFormat: b.numFormat, digits: b.digits, startSeq: b.startSeq, docTitle: b.docTitle, refLabel: b.refLabel, intro: b.intro }, types[t] || {}); };
  const readTy = () => { const q = (n) => tyBox.querySelector(`[name=${n}]`); if (!q('prefix')) return; types[cur] = { prefix: q('prefix').value.trim(), numFormat: q('numFormat').value.trim() || '{P}{N}', digits: num(q('digits').value) || 3, startSeq: num(q('startSeq').value) || 1, docTitle: q('docTitle').value, refLabel: q('refLabel').value, intro: q('intro').value }; };
  const drawTy = () => {
    const v = tyVals(cur);
    tyBox.innerHTML = `<div class="grid2">${f(L('Prefix', 'প্রিফিক্স'), i('prefix', v.prefix))}${f(L('Format', 'ফরম্যাট'), i('numFormat', v.numFormat))}
      ${f(L('Digits', 'ডিজিট'), i('digits', v.digits, 'number'))}${f(L('Start from', 'শুরুর নম্বর'), i('startSeq', v.startSeq, 'number'))}
      <p class="muted small span2">${L('Tokens', 'টোকেন')}: {P} ${L('prefix', 'প্রিফিক্স')}, {YYYY} ${L('year', 'সাল')}, {YY}, {MM} ${L('month', 'মাস')}, {N} ${L('serial', 'ক্রমিক')}. ${L('Example', 'উদাহরণ')}: <b class="mono" id="numEx"></b></p>
      ${f(L('Document title (e.g. QUOTATION)', 'ডকুমেন্টের শিরোনাম (যেমন QUOTATION)'), i('docTitle', v.docTitle))}${f(L('Number label (e.g. Ref:)', 'নম্বরের লেবেল (যেমন Ref:)'), i('refLabel', v.refLabel))}
      ${f(L('Opening paragraph', 'শুরুর প্যারাগ্রাফ'), `<textarea class="inp" name="intro" rows="2">${esc(v.intro || '')}</textarea>`, 'span2')}</div>`;
    const ex = () => { const q = (n) => tyBox.querySelector(`[name=${n}]`).value; $('#numEx', el).textContent = fmtNo(q('numFormat') || '{P}{N}', q('prefix'), num(q('startSeq')) || 1, num(q('digits')) || 3); };
    $$('input', tyBox).forEach(x => x.addEventListener('input', ex)); ex();
  };
  $$('#tySel [data-ty]', el).forEach(b => b.onclick = () => { readTy(); cur = b.dataset.ty; $$('#tySel [data-ty]', el).forEach(x => x.classList.toggle('on', x === b)); drawTy(); });
  drawTy();
  form.onsubmit = async (e) => {
    e.preventDefault(); const F = form; readTy();
    const data = Object.assign({}, docsCfg(), {
      types, margins: { t: num(F.m_t.value), b: num(F.m_b.value), s: num(F.m_s.value) }, fontSize: num(F.fontSize.value) || 13, font: F.font.value, lineHeight: num(F.lineHeight.value) || 1.45, pageNo: F.pageNo.checked,
      vat: num(F.vat.value), ait: num(F.ait.value), decimals: num(F.decimals.value), grouping: F.grouping.value, currency: F.currency.value, wordsLang: F.wordsLang.value, wordsSys: F.wordsSys.value, wordsPrefix: F.wordsPrefix.value,
      greeting: F.greeting.value, closing: F.closing.value, termsTitle: F.termsTitle.value, terms: F.terms.value.split('\n').map(s => s.trim()).filter(Boolean),
      signatories: F.signatories.value.trim() ? F.signatories.value.split('\n').filter(l => l.trim()).map(l => { const p = l.split('|').map(x => x.trim()); return { label: p[0] || '', name: p[1] || '', des: p[2] || '', company: p[3] || '' }; }) : null,
      autoSave: F.autoSave.checked, lockOnFinal: F.lockOnFinal.checked
    });
    try { await setSetting('app:docs', data); toast(L('Settings saved', 'সেটিংস সেভ হয়েছে'), 'ok'); } catch (er) { toast(errMsg(er), 'er'); }
  };
}

/* export for other parts (projects uses it to list bills) */
export { buildPages, makePdf };
