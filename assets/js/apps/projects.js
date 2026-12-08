/* =====================================================================
 *  PROJECTS — প্রজেক্টের খরচ (লেবার, সাবকন্ট্রাক্টর, কেমিক্যাল, TA/DA, পরিবহন,
 *  অন্যান্য, ইঞ্জিনিয়ার কমিশন), বিল, ভ্যাট/ট্যাক্স, কালেকশন, বাকি, লাভ,
 *  ড্যাশবোর্ড, ডিউ লিস্ট, স্টেটমেন্ট প্রিন্ট, বিল ও মেজারমেন্ট লিংক।
 * ===================================================================== */
import { MW, $, $$, esc, ic, L, num, today, thisMonth, fmtDate, money, fmtNum, toast, errMsg, sheet, menu, confirmBox, DB, onData, getSetting, setSetting, printHTML, download, toCSV, debounce, LS } from '../core.js';

const APP = 'projects';
const ET = {
  labor: { en: 'Labor', bn: 'লেবার', icon: 'users', c: '#0284c7', side: 'exp' },
  sub: { en: 'Subcontractor', bn: 'সাবকন্ট্রাক্টর', icon: 'briefcase', c: '#0891b2', side: 'exp' },
  chem: { en: 'Chemical / Material', bn: 'কেমিক্যাল / মালামাল', icon: 'layers', c: '#7c3aed', side: 'exp' },
  ta: { en: 'TA', bn: 'টিএ', icon: 'send', c: '#b45309', side: 'exp' },
  da: { en: 'DA', bn: 'ডিএ', icon: 'clock', c: '#b45309', side: 'exp' },
  transport: { en: 'Goods transport', bn: 'মালামাল পরিবহন', icon: 'send', c: '#a16207', side: 'exp' },
  other: { en: 'Other cost', bn: 'অন্যান্য খরচ', icon: 'more', c: '#64748b', side: 'exp' },
  comm: { en: 'Engineer commission', bn: 'ইঞ্জিনিয়ার কমিশন', icon: 'user', c: '#db2777', side: 'exp' },
  bill: { en: 'Bill (receivable)', bn: 'বিল (প্রাপ্য)', icon: 'receipt', c: '#2563eb', side: 'in' },
  coll: { en: 'Collection (received)', bn: 'কালেকশন (পাওয়া)', icon: 'cash', c: '#059669', side: 'in' }
};
const STATUS = { running: ['Running', 'চলমান', 'info'], completed: ['Completed', 'সম্পন্ন', 'ok'], hold: ['On hold', 'স্থগিত', 'warn'] };
const cfg = () => getSetting('app:' + APP, { vat: 0, methods: ['Cash', 'Bank Transfer', 'Cheque', 'bKash', 'Nagad'], hidden: [], sigs: ['Prepared By', 'Checked By', 'Approved By'], engineers: [] });
const tl = (t) => L(ET[t].en, ET[t].bn);

/* ---------------- calculations ---------------- */
function entryVals(e) {
  const d = e.data || {}, t = d.type; const o = { exp: 0, subBill: 0, subPaid: 0, bill: 0, vat: 0, coll: 0 };
  if (t === 'sub') { o.subBill = num(d.bill); o.subPaid = num(d.paid); o.exp = o.subBill; }
  else if (t === 'bill') { o.bill = num(d.amount); o.vat = num(d.vat); }
  else if (t === 'coll') { o.coll = num(d.amount); }
  else if (ET[t]) o.exp = num(d.amount);
  return o;
}
function stats(entries) {
  const s = { exp: 0, subBill: 0, subPaid: 0, bill: 0, vat: 0, coll: 0, by: {} };
  entries.forEach(e => { const v = entryVals(e); Object.keys(v).forEach(k => s[k] += v[k]); const t = e.data.type; s.by[t] = (s.by[t] || 0) + (t === 'sub' ? v.subBill : t === 'bill' ? v.bill : num(e.data.amount)); });
  s.net = s.bill - s.vat; s.due = s.net - s.coll; s.subDue = s.subBill - s.subPaid; s.profit = s.net - s.exp; s.cashOut = s.exp - s.subDue; s.cash = s.coll - s.cashOut;
  return s;
}
function inPeriod(d, P) {
  if (!P || P.k === 'life') return true; d = d || '';
  if (P.k === 'month') return d.startsWith(P.m);
  if (P.k === 'day') return d === P.d;
  if (P.k === 'range') return (!P.a || d >= P.a) && (!P.b || d <= P.b);
  return true;
}
function perLabel(P) { return P.k === 'life' ? L('Lifetime', 'লাইফটাইম') : P.k === 'month' ? P.m : P.k === 'day' ? fmtDate(P.d) : fmtDate(P.a) + ' – ' + fmtDate(P.b); }
function periodBar(P, onChange) {
  const html = `<div class="period"><div class="seg sm">${[['life', L('Lifetime', 'লাইফটাইম')], ['month', L('Month', 'মাস')], ['day', L('Day', 'দিন')], ['range', L('Range', 'রেঞ্জ')]].map(x => `<button data-pk="${x[0]}" class="${P.k === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>
    ${P.k === 'month' ? `<input class="inp sm" type="month" data-pv="m" value="${P.m}">` : P.k === 'day' ? `<input class="inp sm" type="date" data-pv="d" value="${P.d}">` : P.k === 'range' ? `<input class="inp sm" type="date" data-pv="a" value="${P.a || ''}"><input class="inp sm" type="date" data-pv="b" value="${P.b || ''}">` : ''}</div>`;
  const bind = (root) => { $$('[data-pk]', root).forEach(b => b.onclick = () => { P.k = b.dataset.pk; onChange(); }); $$('[data-pv]', root).forEach(i => i.onchange = () => { P[i.dataset.pv] = i.value; onChange(); }); };
  return { html, bind };
}
const kpi = (label, v, cls = '', sub = '') => `<div class="kpi ${cls}"><small>${label}</small><b>${money(v)}</b>${sub ? `<i>${sub}</i>` : ''}</div>`;

/* =====================================================================
 *  MOUNT
 * ===================================================================== */
const ST = { tab: LS.get('pj_tab', 'projects'), P: { k: 'life', m: thisMonth(), d: today() }, q: '', status: '' };
export async function mount(el, ctx) {
  const p = ctx.params;
  if (p[0] === 'settings') return settingsView(el, ctx);
  if (p[0] === 'p' && p[1]) return projectView(el, ctx, p[1]);
  return homeView(el, ctx);
}

async function loadAll() {
  const rows = await DB.list(APP);
  return { projects: rows.filter(r => r.kind === 'project'), entries: rows.filter(r => r.kind === 'entry') };
}

/* =====================================================================
 *  HOME: Dashboard | Projects | Due
 * ===================================================================== */
async function homeView(el, ctx) {
  ctx.setTop({ title: ctx.app.name, sub: L('Projects & accounts', 'প্রজেক্ট ও হিসাব'), back: '#/', gear: () => ctx.go('#/app/projects/settings') });
  el.innerHTML = `<div class="pad"><div class="tabs" id="pjTabs"><button data-t="dash">${ic('chart')} ${L('Dashboard', 'ড্যাশবোর্ড')}</button><button data-t="projects">${ic('briefcase')} ${L('Projects', 'প্রজেক্ট')}</button><button data-t="due">${ic('bell')} ${L('Due list', 'বাকির তালিকা')}</button></div><div id="pjBody"><div class="skel"></div><div class="skel"></div></div></div>
    <button class="fab" id="pjNew">${ic('plus')}<span>${L('Project', 'প্রজেক্ট')}</span></button>`;
  $('#pjNew', el).onclick = () => projectForm(null, (r) => ctx.go('#/app/projects/p/' + r.id));
  const draw = async () => {
    $$('#pjTabs button', el).forEach(b => b.classList.toggle('on', b.dataset.t === ST.tab));
    let D; try { D = await loadAll(); } catch (e) { $('#pjBody', el).innerHTML = `<div class="empty">${esc(errMsg(e))}</div>`; return; }
    const body = $('#pjBody', el); if (!body) return;
    if (ST.tab === 'dash') dashboard(body, D, draw); else if (ST.tab === 'due') dueList(body, D); else projectList(body, D, draw);
  };
  $$('#pjTabs button', el).forEach(b => b.onclick = () => { ST.tab = b.dataset.t; LS.set('pj_tab', ST.tab); draw(); });
  await draw();
  const off = onData((ev) => { if (ev.remote && (ev.type === 'delete' || (ev.rec && ev.rec.app === APP))) draw(); });
  return { unmount: off };
}

function projectList(body, D, redraw) {
  const companies = [...new Set(D.projects.map(p => p.folder).filter(Boolean))].sort();
  body.innerHTML = `<div class="toolbar"><div class="searchbox">${ic('search')}<input class="inp" id="pq" placeholder="${L('Search project, company, location…', 'প্রজেক্ট, কোম্পানি, লোকেশন খুঁজুন…')}" value="${esc(ST.q)}"></div>
    <select class="inp" id="pst"><option value="">${L('All status', 'সব স্ট্যাটাস')}</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}">${L(v[0], v[1])}</option>`).join('')}</select>
    <select class="inp" id="pco"><option value="">${L('All companies', 'সব কোম্পানি')}</option>${companies.map(c => `<option>${esc(c)}</option>`).join('')}</select></div><div id="plist" class="pgrid"></div>`;
  $('#pst', body).value = ST.status; $('#pco', body).value = ST.co || '';
  const render = () => {
    const q = ST.q.toLowerCase();
    const list = D.projects.filter(p => (!ST.status || (p.status || 'running') === ST.status) && (!ST.co || p.folder === ST.co) && (!q || [p.title, p.folder, p.data.location, p.data.client].join(' ').toLowerCase().includes(q))).sort((a, b) => (a.status === 'completed') - (b.status === 'completed') || (b.updated_at || '').localeCompare(a.updated_at || ''));
    $('#plist', body).innerHTML = list.length ? list.map(p => {
      const s = stats(D.entries.filter(e => e.parent_id === p.id)); const st = STATUS[p.status || 'running'];
      const pct = num(p.amount) ? Math.min(100, s.bill / num(p.amount) * 100) : 0;
      return `<a class="pcard" href="#/app/projects/p/${p.id}"><div class="pc-h"><div><b>${esc(p.title)}</b><small>${esc([p.folder, p.data.location].filter(Boolean).join(' · '))}</small></div><span class="chip sm ${st[2]}">${L(st[0], st[1])}</span></div>
        <div class="pc-k"><div><small>${L('Contract', 'কন্ট্রাক্ট')}</small><b>${money(p.amount)}</b></div><div><small>${L('Billed', 'বিল')}</small><b class="c-blue">${money(s.bill)}</b></div><div><small>${L('Collected', 'কালেকশন')}</small><b class="c-green">${money(s.coll)}</b></div><div><small>${L('Due', 'বাকি')}</small><b class="${s.due > 0 ? 'c-orange' : ''}">${money(s.due)}</b></div></div>
        ${num(p.amount) ? `<div class="bar"><span style="width:${pct.toFixed(1)}%"></span></div><small class="muted">${pct.toFixed(0)}% ${L('billed of contract', 'কন্ট্রাক্টের বিল হয়েছে')}</small>` : ''}
        <div class="pc-f"><span>${L('Expense', 'খরচ')}: <b>${money(s.exp)}</b></span><span>${L('Profit', 'লাভ')}: <b class="${s.profit < 0 ? 'c-red' : 'c-green'}">${money(s.profit)}</b></span></div></a>`;
    }).join('') : `<div class="empty">${ic('briefcase')}<b>${L('No projects yet', 'এখনো কোনো প্রজেক্ট নেই')}</b><p>${L('Tap “+ Project” to add one.', '“+ প্রজেক্ট” চেপে যোগ করুন।')}</p></div>`;
  };
  $('#pq', body).oninput = debounce((e) => { ST.q = e.target.value; render(); }, 150);
  $('#pst', body).onchange = (e) => { ST.status = e.target.value; render(); };
  $('#pco', body).onchange = (e) => { ST.co = e.target.value; render(); };
  render();
}

function dashboard(body, D, redraw) {
  const P = ST.P; const pb = periodBar(P, redraw);
  const E = D.entries.filter(e => inPeriod(e.doc_date, P)); const s = stats(E);
  const running = D.projects.filter(p => (p.status || 'running') === 'running').length;
  // last 6 months
  const months = []; const d0 = new Date(); for (let i = 5; i >= 0; i--) { const d = new Date(d0.getFullYear(), d0.getMonth() - i, 1); months.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); }
  const ms = months.map(m => stats(D.entries.filter(e => (e.doc_date || '').startsWith(m))));
  const mx = Math.max(1, ...ms.map(x => Math.max(x.bill, x.coll, x.exp)));
  const rows = D.projects.map(p => ({ p, s: stats(E.filter(e => e.parent_id === p.id)) })).filter(r => P.k === 'life' || r.s.exp || r.s.bill || r.s.coll).sort((a, b) => b.s.due - a.s.due);
  body.innerHTML = `${pb.html}
    <div class="kpis">${kpi(L('Total expense', 'মোট খরচ'), s.exp, 'red')}${kpi(L('Total bill', 'মোট বিল'), s.bill, 'blue')}${kpi(L('VAT, Tax & AIT', 'ভ্যাট, ট্যাক্স ও এআইটি'), s.vat, 'amber')}${kpi(L('Net receivable', 'নেট প্রাপ্য'), s.net, 'indigo')}${kpi(L('Collected', 'কালেকশন'), s.coll, 'green')}${kpi(L('Due to receive', 'পাওনা বাকি'), s.due, 'orange')}${kpi(L('Subcontractor due', 'সাবকন্ট্রাক্টর বাকি'), s.subDue, 'purple')}${kpi(L('Profit', 'লাভ'), s.profit, s.profit < 0 ? 'red' : 'green', L('Cash in hand', 'হাতে নগদ') + ': ' + money(s.cash))}</div>
    <div class="card"><div class="row between"><h3>${L('Last 6 months', 'গত ৬ মাস')}</h3><div class="legend"><i class="lg blue"></i>${L('Bill', 'বিল')}<i class="lg green"></i>${L('Collection', 'কালেকশন')}<i class="lg red"></i>${L('Expense', 'খরচ')}</div></div>
      <div class="bars">${months.map((m, i) => `<div class="bcol"><div class="bstack"><span class="blue" style="height:${ms[i].bill / mx * 100}%" title="${money(ms[i].bill)}"></span><span class="green" style="height:${ms[i].coll / mx * 100}%" title="${money(ms[i].coll)}"></span><span class="red" style="height:${ms[i].exp / mx * 100}%" title="${money(ms[i].exp)}"></span></div><small>${m.slice(5)}/${m.slice(2, 4)}</small></div>`).join('')}</div></div>
    <div class="card"><div class="row between wrap"><h3>${L('Project-wise', 'প্রজেক্ট অনুযায়ী')} <small class="muted">${esc(perLabel(P))} · ${running} ${L('running', 'চলমান')}</small></h3><div class="row gap-s"><button class="btn sm" id="dCsv">${ic('download')} CSV</button><button class="btn sm" id="dPrint">${ic('print')} ${L('Print', 'প্রিন্ট')}</button></div></div>
      <div class="tscroll"><table class="ltable"><thead><tr><th>${L('Project', 'প্রজেক্ট')}</th><th>${L('Expense', 'খরচ')}</th><th>${L('Bill', 'বিল')}</th><th>${L('VAT/Tax', 'ভ্যাট/ট্যাক্স')}</th><th>${L('Collected', 'কালেকশন')}</th><th>${L('Due', 'বাকি')}</th><th>${L('Profit', 'লাভ')}</th></tr></thead>
      <tbody>${rows.map(r => `<tr data-go="${r.p.id}"><td><b>${esc(r.p.title)}</b><br><small class="muted">${esc(r.p.folder || '')}</small></td><td class="r">${money(r.s.exp)}</td><td class="r c-blue">${money(r.s.bill)}</td><td class="r">${money(r.s.vat)}</td><td class="r c-green">${money(r.s.coll)}</td><td class="r c-orange"><b>${money(r.s.due)}</b></td><td class="r ${r.s.profit < 0 ? 'c-red' : 'c-green'}">${money(r.s.profit)}</td></tr>`).join('') || `<tr><td colspan="7" class="center muted">${L('No records in this period', 'এই সময়ে কোনো রেকর্ড নেই')}</td></tr>`}</tbody>
      <tfoot><tr><td>${L('Total', 'মোট')}</td><td class="r">${money(s.exp)}</td><td class="r">${money(s.bill)}</td><td class="r">${money(s.vat)}</td><td class="r">${money(s.coll)}</td><td class="r">${money(s.due)}</td><td class="r">${money(s.profit)}</td></tr></tfoot></table></div></div>`;
  pb.bind(body);
  $$('[data-go]', body).forEach(t => t.onclick = () => MW.nav('#/app/projects/p/' + t.dataset.go));
  const tableRows = () => [[L('Project', 'প্রজেক্ট'), L('Company', 'কোম্পানি'), L('Expense', 'খরচ'), L('Bill', 'বিল'), 'VAT/Tax', L('Collected', 'কালেকশন'), L('Due', 'বাকি'), L('Profit', 'লাভ')], ...rows.map(r => [r.p.title, r.p.folder, r.s.exp, r.s.bill, r.s.vat, r.s.coll, r.s.due, r.s.profit])];
  $('#dCsv', body).onclick = () => download('projects-' + perLabel(P).replace(/\W+/g, '_') + '.csv', toCSV(tableRows()), 'text/csv');
  $('#dPrint', body).onclick = () => printHTML(reportHtml(L('PROJECT SUMMARY', 'প্রজেক্ট সারসংক্ষেপ') + ' — ' + perLabel(P), $('.ltable', body).outerHTML), { landscape: true });
}

function dueList(body, D) {
  const rows = D.projects.map(p => ({ p, s: stats(D.entries.filter(e => e.parent_id === p.id)) })).filter(r => r.s.due > 0.5).sort((a, b) => b.s.due - a.s.due);
  const subs = {}; D.entries.filter(e => e.data.type === 'sub').forEach(e => { const k = (e.data.name || '—').trim(); const pr = D.projects.find(p => p.id === e.parent_id); subs[k] = subs[k] || { bill: 0, paid: 0, projects: new Set() }; subs[k].bill += num(e.data.bill); subs[k].paid += num(e.data.paid); if (pr) subs[k].projects.add(pr.title); });
  const subRows = Object.entries(subs).map(([n, v]) => ({ n, due: v.bill - v.paid, v })).filter(x => Math.abs(x.due) > 0.5).sort((a, b) => b.due - a.due);
  const tot = rows.reduce((a, r) => a + r.s.due, 0);
  body.innerHTML = `<div class="kpis two">${kpi(L('Total to receive', 'মোট পাওনা'), tot, 'orange', rows.length + ' ' + L('projects', 'টি প্রজেক্ট'))}${kpi(L('Total to pay subcontractors', 'সাবকন্ট্রাক্টরকে দিতে হবে'), subRows.reduce((a, r) => a + r.due, 0), 'purple')}</div>
    <div class="card"><div class="row between"><h3>${L('Projects with due', 'যেসব প্রজেক্টে বাকি আছে')}</h3><button class="btn sm" id="duePrint">${ic('print')}</button></div>
      <div class="tscroll"><table class="ltable" id="dueT"><thead><tr><th>${L('Project', 'প্রজেক্ট')}</th><th>${L('Net receivable', 'নেট প্রাপ্য')}</th><th>${L('Collected', 'কালেকশন')}</th><th>${L('Due', 'বাকি')}</th><th>${L('Last collection', 'শেষ কালেকশন')}</th></tr></thead><tbody>
      ${rows.map(r => { const lc = D.entries.filter(e => e.parent_id === r.p.id && e.data.type === 'coll').sort((a, b) => (b.doc_date || '').localeCompare(a.doc_date || ''))[0]; return `<tr data-go="${r.p.id}"><td><b>${esc(r.p.title)}</b><br><small class="muted">${esc([r.p.folder, r.p.data.contact, r.p.data.phone].filter(Boolean).join(' · '))}</small></td><td class="r">${money(r.s.net)}</td><td class="r c-green">${money(r.s.coll)}</td><td class="r c-orange"><b>${money(r.s.due)}</b></td><td>${lc ? fmtDate(lc.doc_date) : '—'}</td></tr>`; }).join('') || `<tr><td colspan="5" class="center muted">${L('No due 🎉', 'কোনো বাকি নেই 🎉')}</td></tr>`}</tbody></table></div></div>
    <div class="card"><h3>${L('Subcontractor dues', 'সাবকন্ট্রাক্টরের বাকি')}</h3><div class="tscroll"><table class="ltable"><thead><tr><th>${L('Name', 'নাম')}</th><th>${L('Bill', 'বিল')}</th><th>${L('Paid', 'দেওয়া')}</th><th>${L('Due', 'বাকি')}</th></tr></thead><tbody>
      ${subRows.map(r => `<tr><td><b>${esc(r.n)}</b><br><small class="muted">${esc([...r.v.projects].join(', '))}</small></td><td class="r">${money(r.v.bill)}</td><td class="r">${money(r.v.paid)}</td><td class="r c-purple"><b>${money(r.due)}</b></td></tr>`).join('') || `<tr><td colspan="4" class="center muted">—</td></tr>`}</tbody></table></div></div>`;
  $$('[data-go]', body).forEach(t => t.onclick = () => MW.nav('#/app/projects/p/' + t.dataset.go));
  $('#duePrint', body).onclick = () => printHTML(reportHtml(L('PROJECT DUE LIST', 'প্রজেক্ট বাকির তালিকা') + ' — ' + fmtDate(today()), $('#dueT', body).outerHTML));
}

/* =====================================================================
 *  PROJECT FORM
 * ===================================================================== */
async function projectForm(p, done) {
  const companies = [...new Set((await DB.list(APP, 'project').catch(() => [])).map(x => x.folder).filter(Boolean))];
  const d = (p && p.data) || {};
  const f = (label, html, cls = '') => `<label class="fld ${cls}"><span>${label}</span>${html}</label>`;
  const s = sheet({
    title: p ? L('Edit project', 'প্রজেক্ট এডিট') : L('New project', 'নতুন প্রজেক্ট'), wide: true,
    body: `<form id="pf" class="grid2">
      ${f(L('Project name *', 'প্রজেক্টের নাম *'), `<input class="inp" name="title" required value="${esc(p ? p.title : '')}">`, 'span2')}
      ${f(L('Company (client)', 'কোম্পানি (ক্লায়েন্ট)'), `<input class="inp" name="folder" list="pfco" value="${esc(p ? p.folder : '')}"><datalist id="pfco">${companies.map(c => `<option value="${esc(c)}">`).join('')}</datalist>`)}
      ${f(L('Location', 'লোকেশন'), `<input class="inp" name="location" value="${esc(d.location || '')}">`)}
      ${f(L('Contract / work order value', 'কন্ট্রাক্ট / ওয়ার্ক অর্ডার মূল্য'), `<input class="inp" name="amount" inputmode="decimal" value="${esc(p ? p.amount || '' : '')}">`)}
      ${f(L('Status', 'স্ট্যাটাস'), `<select class="inp" name="status">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${(p ? p.status || 'running' : 'running') === k ? 'selected' : ''}>${L(v[0], v[1])}</option>`).join('')}</select>`)}
      ${f(L('Contact person', 'যোগাযোগের ব্যক্তি'), `<input class="inp" name="contact" value="${esc(d.contact || '')}">`)}
      ${f(L('Mobile', 'মোবাইল'), `<input class="inp" name="phone" type="tel" value="${esc(d.phone || '')}">`)}
      ${f(L('Start date', 'শুরুর তারিখ'), `<input class="inp" type="date" name="start" value="${esc(d.start || (p ? '' : today()))}">`)}
      ${f(L('End date', 'শেষের তারিখ'), `<input class="inp" type="date" name="end" value="${esc(d.end || '')}">`)}
      ${f(L('Engineer', 'ইঞ্জিনিয়ার'), `<input class="inp" name="engineer" value="${esc(d.engineer || '')}">`)}
      ${f(L('Work order no.', 'ওয়ার্ক অর্ডার নং'), `<input class="inp" name="wo" value="${esc(d.wo || '')}">`)}
      ${f(L('Client address (for bills)', 'ক্লায়েন্টের ঠিকানা (বিলের জন্য)'), `<textarea class="inp" name="client" rows="2">${esc(d.client || '')}</textarea>`, 'span2')}
      ${f(L('Note', 'নোট'), `<textarea class="inp" name="note" rows="2">${esc(d.note || '')}</textarea>`, 'span2')}</form>`,
    foot: `${p ? `<button class="btn danger ghost" id="pfDel">${ic('trash')}</button>` : ''}<button class="btn ghost" data-close>${L('Cancel', 'বাতিল')}</button><button class="btn pri" id="pfOk">${ic('save')} ${L('Save', 'সেভ')}</button>`
  });
  s.$('#pfOk').onclick = async () => {
    const F = s.$('#pf'); if (!F.title.value.trim()) { F.title.focus(); return toast(L('Project name is required', 'প্রজেক্টের নাম দিন'), 'er'); }
    const rec = Object.assign({}, p || { app: APP, kind: 'project' }, { title: F.title.value.trim(), folder: F.folder.value.trim(), amount: num(F.amount.value), status: F.status.value, doc_date: F.start.value || null, data: { location: F.location.value, contact: F.contact.value, phone: F.phone.value, start: F.start.value, end: F.end.value, engineer: F.engineer.value, wo: F.wo.value, client: F.client.value, note: F.note.value } });
    try { const r = await DB.save(rec); s.close(); toast(L('Saved', 'সেভ হয়েছে'), 'ok'); done && done(r); } catch (e) { toast(errMsg(e), 'er'); }
  };
  const del = s.$('#pfDel'); if (del) del.onclick = async () => {
    const entries = (await DB.list(APP, 'entry')).filter(e => e.parent_id === p.id);
    if (!(await confirmBox(L(`Delete project and its ${entries.length} entries?`, `প্রজেক্ট ও এর ${entries.length}টি এন্ট্রি মুছবেন?`), { danger: true, ok: L('Delete', 'মুছুন') }))) return;
    await DB.removeMany(entries.map(e => e.id)); await DB.remove(p.id); s.close(); toast(L('Deleted', 'মুছে ফেলা হয়েছে')); MW.nav('#/app/projects');
  };
}

/* =====================================================================
 *  ENTRY FORM
 * ===================================================================== */
async function entryForm(project, e, done, presetType) {
  const C = cfg();
  let type = e ? e.data.type : presetType;
  if (!type) {
    type = await new Promise((res) => {
      let ok = false;
      const s = sheet({ title: L('Add entry', 'এন্ট্রি যোগ'), body: `<div class="tgrid-types">${Object.keys(ET).filter(k => !(C.hidden || []).includes(k)).map(k => `<button class="ttype" data-t="${k}" style="--c:${ET[k].c}">${ic(ET[k].icon)}<span>${tl(k)}</span></button>`).join('')}</div>`, onClose: () => { if (!ok) res(null); } });
      s.$$('[data-t]').forEach(b => b.onclick = () => { ok = true; s.close(); res(b.dataset.t); });
    });
    if (!type) return;
  }
  const d = (e && e.data) || {};
  const all = await DB.list(APP, 'entry').catch(() => []);
  const names = [...new Set(all.filter(x => x.data.type === type && x.data.name).map(x => x.data.name))];
  const f = (label, html, cls = '') => `<label class="fld ${cls}"><span>${label}</span>${html}</label>`;
  const n = (name, v, ph = '') => `<input class="inp num" inputmode="decimal" name="${name}" value="${esc(v == null ? '' : v)}" placeholder="${esc(ph)}">`;
  const t = (name, v, list) => `<input class="inp" name="${name}" value="${esc(v || '')}" ${list ? 'list="enl"' : ''}>`;
  let fields = '';
  if (type === 'labor') fields = f(L('Number of labors', 'লেবারের সংখ্যা'), n('qty', d.qty)) + f(L('Amount', 'টাকা') + ' *', n('amount', d.amount));
  else if (type === 'sub') fields = f(L('Subcontractor name', 'সাবকন্ট্রাক্টরের নাম'), t('name', d.name, 1)) + f(L('Work', 'কাজ'), t('work', d.work)) + f(L('Quantity', 'পরিমাণ'), n('qty', d.qty)) + f(L('Rate', 'রেট'), n('rate', d.rate)) + f(L('Bill amount', 'বিলের টাকা'), n('bill', d.bill, L('auto = qty × rate', 'অটো = পরিমাণ × রেট'))) + f(L('Paid now', 'এখন দেওয়া'), n('paid', d.paid));
  else if (type === 'chem') fields = f(L('Chemical / material name', 'কেমিক্যাল / মালামালের নাম'), t('name', d.name, 1), 'span2') + f(L('Quantity', 'পরিমাণ'), n('qty', d.qty)) + f(L('Rate', 'রেট'), n('rate', d.rate)) + f(L('Amount', 'টাকা'), n('amount', d.amount, L('auto = qty × rate', 'অটো = পরিমাণ × রেট')), 'span2');
  else if (type === 'comm') fields = f(L('Engineer name', 'ইঞ্জিনিয়ারের নাম'), t('name', d.name || project.data.engineer, 1)) + f(L('Amount', 'টাকা') + ' *', n('amount', d.amount));
  else if (type === 'bill') fields = f(L('Bill no.', 'বিল নং'), t('billNo', d.billNo)) + f(L('Bill amount', 'বিলের টাকা') + ' *', n('amount', d.amount)) + f(L('VAT / Tax / AIT %', 'ভ্যাট / ট্যাক্স / এআইটি %'), n('vatPct', d.vatPct != null ? d.vatPct : (C.vat || ''))) + f(L('VAT / Tax / AIT amount', 'ভ্যাট / ট্যাক্স / এআইটি টাকা'), n('vat', d.vat, L('auto from %', '% থেকে অটো')));
  else if (type === 'coll') fields = f(L('Amount received', 'পাওয়া টাকা') + ' *', n('amount', d.amount)) + f(L('Payment method', 'পেমেন্টের ধরন'), `<select class="inp" name="method">${(C.methods || []).map(m => `<option ${m === d.method ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>`) + f(L('Cheque / Txn no.', 'চেক / ট্রানজেকশন নং'), t('chequeNo', d.chequeNo)) + f(L('Bank / account', 'ব্যাংক / অ্যাকাউন্ট'), t('bank', d.bank));
  else fields = f(L('Amount', 'টাকা') + ' *', n('amount', d.amount), 'span2');
  const s = sheet({
    title: tl(type) + ' — ' + project.title, wide: true,
    body: `<form id="ef" class="grid2">${f(L('Date', 'তারিখ'), `<input class="inp" type="date" name="date" value="${esc(e ? e.doc_date : (LS.get('pj_lastDate', null) || today()))}">`, 'span2')}${fields}${f(L('Note', 'নোট'), `<input class="inp" name="note" value="${esc(d.note || '')}">`, 'span2')}<datalist id="enl">${names.map(x => `<option value="${esc(x)}">`).join('')}</datalist><p class="span2 calcline" id="ecalc"></p></form>`,
    foot: `${e ? `<button class="btn danger ghost" id="eDel">${ic('trash')}</button>` : ''}${!e ? `<button class="btn ghost" id="eMore">${L('Save & add another', 'সেভ করে আরেকটা')}</button>` : ''}<button class="btn pri" id="eOk">${ic('save')} ${L('Save', 'সেভ')}</button>`
  });
  const F = s.$('#ef'); const calc = () => {
    const q = num(F.qty && F.qty.value), r = num(F.rate && F.rate.value);
    let msg = '';
    if (type === 'sub' && !F.bill.value && q && r) msg = L('Bill', 'বিল') + ' = ' + money(q * r, 2);
    if (type === 'chem' && !F.amount.value && q && r) msg = L('Amount', 'টাকা') + ' = ' + money(q * r, 2);
    if (type === 'bill' && !F.vat.value && num(F.vatPct.value)) msg = L('VAT/Tax', 'ভ্যাট/ট্যাক্স') + ' = ' + money(num(F.amount.value) * num(F.vatPct.value) / 100, 2) + ' · ' + L('Net', 'নেট') + ' = ' + money(num(F.amount.value) * (1 - num(F.vatPct.value) / 100), 2);
    s.$('#ecalc').textContent = msg;
  };
  F.oninput = calc; calc();
  setTimeout(() => { const first = F.querySelector('[name=amount],[name=name],[name=qty]'); if (first && !e) first.focus(); }, 120);
  const collect = () => {
    const o = { type }; [...F.elements].forEach(x => { if (x.name && x.name !== 'date') o[x.name] = x.classList.contains('num') ? (x.value === '' ? '' : num(x.value)) : x.value; });
    if (type === 'sub' && o.bill === '' && num(o.qty) && num(o.rate)) o.bill = Math.round(num(o.qty) * num(o.rate) * 100) / 100;
    if (type === 'chem' && o.amount === '' && num(o.qty) && num(o.rate)) o.amount = Math.round(num(o.qty) * num(o.rate) * 100) / 100;
    if (type === 'bill' && o.vat === '' && num(o.vatPct)) o.vat = Math.round(num(o.amount) * num(o.vatPct)) / 100;
    const main = type === 'sub' ? num(o.bill) || num(o.paid) : num(o.amount);
    if (!main) { toast(L('Amount is required', 'টাকার পরিমাণ দিন'), 'er'); return null; }
    return Object.assign({}, e || { app: APP, kind: 'entry' }, { parent_id: project.id, doc_date: F.date.value || today(), amount: main, title: tl(type) + (o.name ? ' — ' + o.name : ''), folder: project.folder, subfolder: project.title, data: o });
  };
  const doSave = async (again) => { const r = collect(); if (!r) return; try { LS.set('pj_lastDate', F.date.value); await DB.save(r); toast(L('Saved', 'সেভ হয়েছে'), 'ok'); s.close(); done && done(); if (again) setTimeout(() => entryForm(project, null, done, type), 260); } catch (er) { toast(errMsg(er), 'er'); } };
  s.$('#eOk').onclick = () => doSave(false);
  const more = s.$('#eMore'); if (more) more.onclick = () => doSave(true);
  const del = s.$('#eDel'); if (del) del.onclick = async () => { if (await confirmBox(L('Delete this entry?', 'এন্ট্রি মুছবেন?'), { danger: true })) { await DB.remove(e.id); s.close(); toast(L('Deleted', 'মুছে ফেলা হয়েছে')); done && done(); } };
}

/* =====================================================================
 *  PROJECT DETAIL
 * ===================================================================== */
async function projectView(el, ctx, id) {
  const S = { tab: 'ledger', P: Object.assign({}, ST.P), type: '' };
  const draw = async () => {
    let D; try { D = await loadAll(); } catch (e) { el.innerHTML = `<div class="empty">${esc(errMsg(e))}</div>`; return; }
    const p = D.projects.find(x => x.id === id);
    if (!p) { el.innerHTML = `<div class="empty">${L('Project not found', 'প্রজেক্ট পাওয়া যায়নি')}</div>`; return; }
    ctx.setTop({ title: p.title, sub: p.folder || ctx.app.name, back: '#/app/projects', actions: `<button class="ibtn" id="pEdit" title="${L('Edit', 'এডিট')}">${ic('edit')}</button><button class="ibtn" id="pPrint" title="${L('Print statement', 'স্টেটমেন্ট প্রিন্ট')}">${ic('print')}</button>`, onActions: (a) => { $('#pEdit', a).onclick = () => projectForm(p, draw); $('#pPrint', a).onclick = () => printStatement(p, ent, S.P); } });
    const all = D.entries.filter(e => e.parent_id === id);
    const ent = all.filter(e => inPeriod(e.doc_date, S.P));
    const s = stats(ent), LT = stats(all); const st = STATUS[p.status || 'running'];
    const pb = periodBar(S.P, draw);
    const shown = ent.filter(e => !S.type || e.data.type === S.type).sort((a, b) => (b.doc_date || '').localeCompare(a.doc_date || '') || (b.created_at || '').localeCompare(a.created_at || ''));
    el.innerHTML = `<div class="pad pview">
      <div class="phead card"><div><span class="chip sm ${st[2]}">${L(st[0], st[1])}</span> ${p.data.wo ? `<span class="chip sm">WO: ${esc(p.data.wo)}</span>` : ''}<h2>${esc(p.title)}</h2><p class="muted">${esc([p.folder, p.data.location, p.data.contact, p.data.phone].filter(Boolean).join(' · '))}</p></div>
        <div class="ph-r"><small>${L('Contract value', 'কন্ট্রাক্ট মূল্য')}</small><b>${money(p.amount)}</b>${num(p.amount) ? `<small>${L('Yet to bill', 'এখনো বিল বাকি')}: ${money(num(p.amount) - LT.bill)}</small>` : ''}</div></div>
      <div class="tabs"><button data-t="ledger" class="${S.tab === 'ledger' ? 'on' : ''}">${ic('list')} ${L('Ledger', 'হিসাব')}</button><button data-t="docs" class="${S.tab === 'docs' ? 'on' : ''}">${ic('receipt')} ${L('Bills & Measurements', 'বিল ও মেজারমেন্ট')}</button><button data-t="info" class="${S.tab === 'info' ? 'on' : ''}">${ic('info')} ${L('Info', 'তথ্য')}</button></div>
      <div id="pBody"></div></div>
      <button class="fab" id="eNew">${ic('plus')}<span>${L('Entry', 'এন্ট্রি')}</span></button>`;
    $$('.tabs [data-t]', el).forEach(b => b.onclick = () => { S.tab = b.dataset.t; draw(); });
    $('#eNew', el).onclick = () => entryForm(p, null, draw);
    const body = $('#pBody', el);
    if (S.tab === 'ledger') {
      body.innerHTML = `${pb.html}
        <div class="kpis">${kpi(L('Expense', 'খরচ'), s.exp, 'red')}${kpi(L('Bill', 'বিল'), s.bill, 'blue')}${kpi(L('VAT/Tax/AIT', 'ভ্যাট/ট্যাক্স'), s.vat, 'amber')}${kpi(L('Net receivable', 'নেট প্রাপ্য'), s.net, 'indigo')}${kpi(L('Collected', 'কালেকশন'), s.coll, 'green')}${kpi(L('Due', 'বাকি'), s.due, 'orange')}${kpi(L('Sub. due', 'সাব. বাকি'), s.subDue, 'purple')}${kpi(L('Profit', 'লাভ'), s.profit, s.profit < 0 ? 'red' : 'green')}</div>
        ${S.P.k !== 'life' ? `<div class="lifebar">${L('Lifetime', 'লাইফটাইম')}: ${L('Billed', 'বিল')} <b>${money(LT.bill)}</b> · ${L('Received', 'পাওয়া')} <b>${money(LT.coll)}</b> · ${L('Due', 'বাকি')} <b>${money(LT.due)}</b></div>` : ''}
        <div class="chips-scroll"><button class="chip ${!S.type ? 'on' : ''}" data-ty="">${L('All', 'সব')} <i>${ent.length}</i></button>${Object.keys(ET).filter(k => ent.some(e => e.data.type === k)).map(k => `<button class="chip ${S.type === k ? 'on' : ''}" data-ty="${k}" style="--c:${ET[k].c}">${tl(k)} <i>${money(s.by[k] || 0)}</i></button>`).join('')}</div>
        <div class="quickadd">${['labor', 'sub', 'chem', 'other', 'bill', 'coll'].filter(k => !(cfg().hidden || []).includes(k)).map(k => `<button class="qa" data-qa="${k}" style="--c:${ET[k].c}">${ic(ET[k].icon)}<span>${tl(k)}</span></button>`).join('')}</div>
        <div class="tscroll show-lg"><table class="ltable"><thead><tr><th>${L('Date', 'তারিখ')}</th><th>${L('Type', 'ধরন')}</th><th>${L('Details', 'বিবরণ')}</th><th>${L('Qty', 'পরিমাণ')}</th><th>${L('Rate', 'রেট')}</th><th>${L('Expense', 'খরচ')}</th><th>${L('Paid', 'দেওয়া')}</th><th>${L('Bill', 'বিল')}</th><th>VAT</th><th>${L('Collection', 'কালেকশন')}</th></tr></thead><tbody>
          ${shown.map(e => { const v = entryVals(e), d = e.data; return `<tr data-e="${e.id}"><td class="nowrap">${fmtDate(e.doc_date)}</td><td><span class="dot" style="--c:${(ET[d.type] || {}).c}"></span>${esc(ET[d.type] ? tl(d.type) : d.type)}</td><td>${esc([d.name, d.work, d.billNo && 'Bill ' + d.billNo, d.method, d.chequeNo, d.note].filter(Boolean).join(' · '))}</td><td class="r">${d.qty || ''}</td><td class="r">${d.rate ? fmtNum(d.rate, 2) : ''}</td><td class="r c-red">${v.exp ? money(v.exp) : ''}</td><td class="r">${v.subPaid ? money(v.subPaid) : ''}</td><td class="r c-blue">${v.bill ? money(v.bill) : ''}</td><td class="r">${v.vat ? money(v.vat) : ''}</td><td class="r c-green">${v.coll ? money(v.coll) : ''}</td></tr>`; }).join('') || `<tr><td colspan="10" class="center muted">${L('No entries', 'কোনো এন্ট্রি নেই')}</td></tr>`}</tbody>
          <tfoot><tr><td colspan="5">${L('Total', 'মোট')}</td><td class="r">${money(s.exp)}</td><td class="r">${money(s.subPaid)}</td><td class="r">${money(s.bill)}</td><td class="r">${money(s.vat)}</td><td class="r">${money(s.coll)}</td></tr></tfoot></table></div>
        <div class="ecards show-sm">${groupByDate(shown).map(([dt, list]) => `<div class="eday"><div class="ed-d">${fmtDate(dt, 'long')}</div>${list.map(e => { const v = entryVals(e), d = e.data; const amt = v.bill || v.coll || v.exp; const side = ET[d.type] ? ET[d.type].side : 'exp'; return `<button class="erow" data-e="${e.id}"><span class="eic" style="--c:${(ET[d.type] || {}).c}">${ic((ET[d.type] || {}).icon || 'file')}</span><div><b>${esc(ET[d.type] ? tl(d.type) : d.type)}</b><small>${esc([d.name, d.work, d.qty && d.rate ? d.qty + ' × ' + d.rate : d.qty ? d.qty + (d.type === 'labor' ? ' ' + L('labors', 'জন') : '') : '', d.billNo, d.method, d.note].filter(Boolean).join(' · '))}</small>${d.type === 'sub' && num(d.paid) ? `<small>${L('Paid', 'দেওয়া')}: ${money(d.paid)}</small>` : ''}${d.type === 'bill' && num(d.vat) ? `<small>VAT/Tax: ${money(d.vat)}</small>` : ''}</div><b class="${side === 'in' ? (d.type === 'coll' ? 'c-green' : 'c-blue') : 'c-red'}">${side === 'in' ? '' : '−'}${money(amt)}</b></button>`; }).join('')}</div>`).join('') || `<div class="empty sm">${ic('list')}<p>${L('No entries in this period', 'এই সময়ে কোনো এন্ট্রি নেই')}</p></div>`}</div>
        <div class="row gap wrap mt"><button class="btn sm" id="lCsv">${ic('download')} CSV</button><button class="btn sm" id="lPrint">${ic('print')} ${L('Print statement', 'স্টেটমেন্ট প্রিন্ট')}</button></div>`;
      pb.bind(body);
      $$('[data-ty]', body).forEach(b => b.onclick = () => { S.type = b.dataset.ty; draw(); });
      $$('[data-qa]', body).forEach(b => b.onclick = () => entryForm(p, null, draw, b.dataset.qa));
      $$('[data-e]', body).forEach(r => r.onclick = () => entryForm(p, all.find(e => e.id === r.dataset.e), draw));
      $('#lCsv', body).onclick = () => download(p.title.replace(/\W+/g, '_') + '-ledger.csv', toCSV([['Date', 'Type', 'Name', 'Work', 'Qty', 'Rate', 'Expense', 'Paid', 'Bill', 'VAT/Tax', 'Collection', 'Method', 'Note'], ...shown.map(e => { const v = entryVals(e), d = e.data; return [e.doc_date, ET[d.type] ? ET[d.type].en : d.type, d.name, d.work, d.qty, d.rate, v.exp, v.subPaid, v.bill, v.vat, v.coll, d.method, d.note]; })]), 'text/csv');
      $('#lPrint', body).onclick = () => printStatement(p, ent, S.P);
    } else if (S.tab === 'docs') {
      const all = (await DB.list('docs').catch(() => [])).filter(r => r.kind === 'doc' && r.parent_id === id);
      const of = (t) => all.filter(r => ((r.data && r.data.dtype) || 'letter') === t);
      const li = (r, t) => `<a class="ditem" href="#/app/docs/doc/${r.id}"><div class="di-main"><div class="di-top"><b class="mono">${esc(r.ref_no)}</b>${r.status === 'final' ? `<span class="chip ok sm">${L('Final', 'ফাইনাল')}</span>` : ''}</div><div class="di-title">${esc(r.title || '')}</div></div><div class="di-r"><b>${t === 'measurement' ? fmtNum(r.amount, 2) : money(r.amount)}</b><small>${fmtDate(r.doc_date)}</small></div></a>`;
      const box = (t, icon, title, empty) => `<div class="card"><div class="row between"><h3>${ic(icon)} ${title}</h3><a class="btn sm pri" href="#/app/docs/new/${t}/p:${id}">${ic('plus')} ${L('New', 'নতুন')}</a></div><div class="dlist">${of(t).map(r => li(r, t)).join('') || `<p class="muted">${empty}</p>`}</div></div>`;
      const other = all.filter(r => !['bill', 'measurement'].includes((r.data && r.data.dtype) || 'letter'));
      body.innerHTML = `<div class="grid2 cols-lg">
        ${box('bill', 'cash', L('Bills', 'বিল'), L('No bills yet', 'এখনো বিল নেই'))}
        ${box('measurement', 'ruler', L('Measurements', 'মেজারমেন্ট'), L('No measurements yet', 'এখনো মেজারমেন্ট নেই'))}</div>
        ${other.length ? `<div class="card"><h3>${ic('file')} ${L('Other linked documents', 'অন্যান্য যুক্ত ডকুমেন্ট')}</h3><div class="dlist">${other.map(r => li(r, 'x')).join('')}</div></div>` : ''}
        <p class="muted small">${L('Tip: after a bill document is final, add it to the ledger as a “Bill (receivable)” entry so the due is calculated.', 'টিপস: বিল ডকুমেন্ট ফাইনাল হলে হিসাবে “বিল (প্রাপ্য)” এন্ট্রি দিন, তাহলে বাকি হিসাব হবে।')}</p>`;
    } else {
      const d = p.data || {};
      const row = (k, v) => v ? `<div class="kv"><span>${k}</span><b>${esc(v)}</b></div>` : '';
      body.innerHTML = `<div class="card">${row(L('Company', 'কোম্পানি'), p.folder)}${row(L('Location', 'লোকেশন'), d.location)}${row(L('Contact', 'যোগাযোগ'), d.contact)}${row(L('Mobile', 'মোবাইল'), d.phone)}${row(L('Engineer', 'ইঞ্জিনিয়ার'), d.engineer)}${row(L('Work order', 'ওয়ার্ক অর্ডার'), d.wo)}${row(L('Start', 'শুরু'), fmtDate(d.start))}${row(L('End', 'শেষ'), fmtDate(d.end))}${row(L('Client address', 'ক্লায়েন্টের ঠিকানা'), d.client)}${row(L('Note', 'নোট'), d.note)}
        <div class="row gap mt">${d.phone ? `<a class="btn" href="tel:${esc(d.phone)}">${ic('send')} ${L('Call', 'কল')}</a>` : ''}<button class="btn pri" id="iEdit">${ic('edit')} ${L('Edit', 'এডিট')}</button></div></div>`;
      $('#iEdit', body).onclick = () => projectForm(p, draw);
    }
  };
  await draw();
  const off = onData((ev) => { if (ev.remote && ev.rec && ev.rec.app === APP) draw(); });
  return { unmount: off };
}
function groupByDate(list) { const m = new Map(); list.forEach(e => { const k = e.doc_date || ''; if (!m.has(k)) m.set(k, []); m.get(k).push(e); }); return [...m.entries()]; }

/* ---------------- print ---------------- */
function reportHtml(title, inner, sigs = true) {
  const c = MW.sys.company; const C = cfg();
  return `<div class="rpt"><div class="rpt-h">${c.logo ? `<img src="${esc(c.logo)}">` : ''}<div><b>${esc(c.name || '')}</b><small>${esc([c.address, c.phone].filter(Boolean).join(' · '))}</small></div></div><h2>${esc(title)}</h2>${inner}
    ${sigs ? `<div class="rpt-sig">${(C.sigs || []).map(s => `<div><span></span>${esc(s)}</div>`).join('')}</div>` : ''}<div class="rpt-f">${L('Printed', 'প্রিন্ট')}: ${fmtDate(today())}</div></div>`;
}
function printStatement(p, ent, P) {
  const s = stats(ent); const rows = [...ent].sort((a, b) => (a.doc_date || '').localeCompare(b.doc_date || ''));
  let bal = 0;
  const tbl = `<table class="ltable"><thead><tr><th>${L('Date', 'তারিখ')}</th><th>${L('Type', 'ধরন')}</th><th>${L('Details', 'বিবরণ')}</th><th>${L('Qty', 'পরিমাণ')}</th><th>${L('Rate', 'রেট')}</th><th>${L('Expense', 'খরচ')}</th><th>${L('Sub. paid', 'সাব. দেওয়া')}</th><th>${L('Bill', 'বিল')}</th><th>VAT/Tax</th><th>${L('Collection', 'কালেকশন')}</th><th>${L('Due balance', 'বাকি ব্যালেন্স')}</th></tr></thead><tbody>
    ${rows.map(e => { const v = entryVals(e), d = e.data; bal += v.bill - v.vat - v.coll; return `<tr><td>${fmtDate(e.doc_date)}</td><td>${esc(ET[d.type] ? tl(d.type) : '')}</td><td>${esc([d.name, d.work, d.billNo, d.method, d.note].filter(Boolean).join(' · '))}</td><td class="r">${d.qty || ''}</td><td class="r">${d.rate || ''}</td><td class="r">${v.exp ? money(v.exp) : ''}</td><td class="r">${v.subPaid ? money(v.subPaid) : ''}</td><td class="r">${v.bill ? money(v.bill) : ''}</td><td class="r">${v.vat ? money(v.vat) : ''}</td><td class="r">${v.coll ? money(v.coll) : ''}</td><td class="r">${money(bal)}</td></tr>`; }).join('')}</tbody>
    <tfoot><tr><td colspan="5">${L('Total', 'মোট')}</td><td class="r">${money(s.exp)}</td><td class="r">${money(s.subPaid)}</td><td class="r">${money(s.bill)}</td><td class="r">${money(s.vat)}</td><td class="r">${money(s.coll)}</td><td class="r">${money(s.due)}</td></tr></tfoot></table>
    <div class="rpt-sum">${[[L('Contract', 'কন্ট্রাক্ট'), p.amount], [L('Expense', 'খরচ'), s.exp], [L('Bill', 'বিল'), s.bill], [L('VAT/Tax/AIT', 'ভ্যাট/ট্যাক্স'), s.vat], [L('Net receivable', 'নেট প্রাপ্য'), s.net], [L('Collected', 'কালেকশন'), s.coll], [L('Due', 'বাকি'), s.due], [L('Sub. due', 'সাব. বাকি'), s.subDue], [L('Profit', 'লাভ'), s.profit]].map(x => `<div><small>${x[0]}</small><b>${money(x[1])}</b></div>`).join('')}</div>`;
  printHTML(reportHtml(L('PROJECT STATEMENT', 'প্রজেক্ট স্টেটমেন্ট') + ' — ' + p.title + ' (' + perLabel(P) + ')', `<p class="rpt-meta">${esc([p.folder, p.data.location, p.data.wo && 'WO: ' + p.data.wo].filter(Boolean).join(' · '))}</p>` + tbl), { landscape: true, title: p.title });
}

/* =====================================================================
 *  SETTINGS
 * ===================================================================== */
async function settingsView(el, ctx) {
  const C = cfg();
  ctx.setTop({ title: ctx.app.name, sub: L('App settings', 'অ্যাপ সেটিংস'), back: '#/app/projects' });
  el.innerHTML = `<form class="pad narrow settings-form" id="psf">
    <section class="card"><h3>${ic('cash')} ${L('Defaults', 'ডিফল্ট')}</h3><div class="grid2">
      <label class="fld"><span>${L('Default VAT / Tax % on bills', 'বিলে ডিফল্ট ভ্যাট / ট্যাক্স %')}</span><input class="inp" name="vat" type="number" step="0.01" value="${esc(C.vat)}"></label>
      <label class="fld"><span>${L('Payment methods (comma separated)', 'পেমেন্টের ধরন (কমা দিয়ে)')}</span><input class="inp" name="methods" value="${esc((C.methods || []).join(', '))}"></label>
      <label class="fld span2"><span>${L('Statement signature labels (comma separated)', 'স্টেটমেন্টের স্বাক্ষরের লেবেল (কমা দিয়ে)')}</span><input class="inp" name="sigs" value="${esc((C.sigs || []).join(', '))}"></label></div></section>
    <section class="card"><h3>${ic('list')} ${L('Entry types', 'এন্ট্রির ধরন')}</h3><p class="muted small">${L('Turn off types you do not use.', 'যেগুলো ব্যবহার করেন না সেগুলো বন্ধ রাখুন।')}</p>
      <div class="grid2">${Object.keys(ET).map(k => `<label class="tog"><input type="checkbox" name="t_${k}" ${(C.hidden || []).includes(k) ? '' : 'checked'}><span></span>${tl(k)}</label>`).join('')}</div></section>
    <section class="card"><h3>${ic('download')} ${L('Export all', 'সব এক্সপোর্ট')}</h3><button type="button" class="btn" id="allCsv">${ic('download')} ${L('All entries (CSV)', 'সব এন্ট্রি (CSV)')}</button></section>
    <div class="savebar"><button class="btn pri" type="submit">${ic('save')} ${L('Save settings', 'সেটিংস সেভ')}</button></div></form>`;
  const F = $('#psf', el);
  $('#allCsv', el).onclick = async () => { const D = await loadAll(); download('all-project-entries.csv', toCSV([['Project', 'Company', 'Date', 'Type', 'Name', 'Qty', 'Rate', 'Expense', 'Bill', 'VAT', 'Collection', 'Note'], ...D.entries.map(e => { const p = D.projects.find(x => x.id === e.parent_id) || {}; const v = entryVals(e), d = e.data; return [p.title, p.folder, e.doc_date, ET[d.type] ? ET[d.type].en : d.type, d.name, d.qty, d.rate, v.exp, v.bill, v.vat, v.coll, d.note]; })]), 'text/csv'); };
  F.onsubmit = async (e) => {
    e.preventDefault();
    const data = { vat: num(F.vat.value), methods: F.methods.value.split(',').map(s => s.trim()).filter(Boolean), sigs: F.sigs.value.split(',').map(s => s.trim()).filter(Boolean), hidden: Object.keys(ET).filter(k => !F['t_' + k].checked) };
    try { await setSetting('app:' + APP, data); toast(L('Settings saved', 'সেটিংস সেভ হয়েছে'), 'ok'); } catch (er) { toast(errMsg(er), 'er'); }
  };
}
