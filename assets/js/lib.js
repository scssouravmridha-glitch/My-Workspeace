/* =====================================================================
 *  ছোট লাইব্রেরি: টাকার অংক কথায় (English / বাংলা), টেবিল ফর্মুলা
 * ===================================================================== */
import { num, fmtNum } from './core.js';

/* ---------------- In-words: English ---------------- */
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function en99(n) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''); }
function en999(n) { const h = Math.floor(n / 100), r = n % 100; return (h ? ONES[h] + ' Hundred' + (r ? ' ' : '') : '') + (r ? en99(r) : ''); }
export function wordsEn(n, sys = 'bd') {
  n = Math.floor(Math.abs(n)); if (!n) return 'Zero';
  const out = [];
  if (sys === 'bd') {
    const crore = Math.floor(n / 1e7); n %= 1e7;
    if (crore) out.push((crore >= 1000 ? wordsEn(crore, 'bd') : en999(crore) || '') + ' Crore');
    const lakh = Math.floor(n / 1e5); n %= 1e5; if (lakh) out.push(en99(lakh) + ' Lakh');
    const th = Math.floor(n / 1000); n %= 1000; if (th) out.push(en99(th) + ' Thousand');
    if (n) out.push(en999(n));
  } else {
    const sc = [[1e12, 'Trillion'], [1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand']];
    for (const [v, w] of sc) { const q = Math.floor(n / v); if (q) { out.push(en999(q) + ' ' + w); n %= v; } }
    if (n) out.push(en999(n));
  }
  return out.join(' ');
}
/* ---------------- In-words: বাংলা ---------------- */
const BN = 'শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চৌদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ বিশ একুশ বাইশ তেইশ চব্বিশ পঁচিশ ছাব্বিশ সাতাশ আটাশ উনত্রিশ ত্রিশ একত্রিশ বত্রিশ তেত্রিশ চৌত্রিশ পঁয়ত্রিশ ছত্রিশ সাঁইত্রিশ আটত্রিশ উনচল্লিশ চল্লিশ একচল্লিশ বিয়াল্লিশ তেতাল্লিশ চুয়াল্লিশ পঁয়তাল্লিশ ছেচল্লিশ সাতচল্লিশ আটচল্লিশ উনপঞ্চাশ পঞ্চাশ একান্ন বাহান্ন তিপ্পান্ন চুয়ান্ন পঞ্চান্ন ছাপ্পান্ন সাতান্ন আটান্ন উনষাট ষাট একষট্টি বাষট্টি তেষট্টি চৌষট্টি পঁয়ষট্টি ছেষট্টি সাতষট্টি আটষট্টি উনসত্তর সত্তর একাত্তর বাহাত্তর তিয়াত্তর চুয়াত্তর পঁচাত্তর ছিয়াত্তর সাতাত্তর আটাত্তর উনআশি আশি একাশি বিরাশি তিরাশি চুরাশি পঁচাশি ছিয়াশি সাতাশি আটাশি উননব্বই নব্বই একানব্বই বিরানব্বই তিরানব্বই চুরানব্বই পঁচানব্বই ছিয়ানব্বই সাতানব্বই আটানব্বই নিরানব্বই'.split(' ');
export function wordsBn(n) {
  n = Math.floor(Math.abs(n)); if (!n) return BN[0];
  const out = [];
  const crore = Math.floor(n / 1e7); n %= 1e7; if (crore) out.push((crore > 99 ? wordsBn(crore) : BN[crore]) + ' কোটি');
  const lakh = Math.floor(n / 1e5); n %= 1e5; if (lakh) out.push(BN[lakh] + ' লক্ষ');
  const th = Math.floor(n / 1000); n %= 1000; if (th) out.push(BN[th] + ' হাজার');
  const h = Math.floor(n / 100); n %= 100; if (h) out.push(BN[h] + 'শত');
  if (n) out.push(BN[n]);
  return out.join(' ');
}
/** full amount in words with currency + paisa */
export function amountWords(v, { lang = 'en', sys = 'bd', currency = 'Taka', prefix = '', suffix = 'Only' } = {}) {
  v = Math.round(num(v) * 100) / 100; const neg = v < 0; v = Math.abs(v);
  const whole = Math.floor(v), paisa = Math.round((v - whole) * 100);
  let s;
  if (lang === 'bn') {
    s = wordsBn(whole) + ' ' + (currency && currency !== 'Taka' ? currency : 'টাকা') + (paisa ? ' ' + wordsBn(paisa) + ' পয়সা' : '') + ' ' + (suffix === 'Only' ? 'মাত্র' : suffix);
  } else {
    s = (currency ? currency + ' ' : '') + wordsEn(whole, sys) + (paisa ? ' and ' + wordsEn(paisa, sys) + ' Paisa' : '') + (suffix ? ' ' + suffix : '');
  }
  return (prefix ? prefix + ' ' : '') + (neg ? (lang === 'bn' ? 'ঋণাত্মক ' : 'Minus ') : '') + s.trim();
}

/* =====================================================================
 *  FORMULA ENGINE  (eval ছাড়া নিরাপদ পার্সার)
 *  সাপোর্ট: + - * / ^ %, ( ), A1 রেফারেন্স, A1:B5 রেঞ্জ,
 *  SUM, AVG/AVERAGE, MIN, MAX, ROUND, ABS, COUNT, IF(a>b,x,y) নয় — সরল রাখা হয়েছে
 * ===================================================================== */
export const colName = (i) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
export const colIndex = (s) => { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };

function tokenize(src) {
  const t = []; let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    let m;
    if ((m = /^([A-Za-z]+)(\d+)(?::([A-Za-z]+)(\d+))?/.exec(src.slice(i))) && !/^[A-Za-z]+\(/.test(src.slice(i))) {
      if (m[3]) t.push({ k: 'range', a: [colIndex(m[1]), +m[2]], b: [colIndex(m[3]), +m[4]] }); else t.push({ k: 'ref', c: colIndex(m[1]), r: +m[2] });
      i += m[0].length; continue;
    }
    if ((m = /^[A-Za-z]+(?=\()/.exec(src.slice(i)))) { t.push({ k: 'fn', v: m[0].toUpperCase() }); i += m[0].length; continue; }
    if ((m = /^(\d+\.?\d*|\.\d+)/.exec(src.slice(i)))) { t.push({ k: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
    if ('+-*/^%(),'.includes(c)) { t.push({ k: 'op', v: c }); i++; continue; }
    throw new Error('Bad char ' + c);
  }
  return t;
}
/** evaluate formula string (without '='); getCell(c, r) returns number */
export function evalFormula(src, getCell) {
  const tk = tokenize(src); let p = 0;
  const peek = () => tk[p], eat = (v) => { const x = tk[p]; if (v && (!x || x.v !== v)) throw new Error('Expected ' + v); p++; return x; };
  const rangeVals = (a, b) => { const out = []; for (let r = Math.min(a[1], b[1]); r <= Math.max(a[1], b[1]); r++) for (let c = Math.min(a[0], b[0]); c <= Math.max(a[0], b[0]); c++) out.push(getCell(c, r)); return out; };
  function expr() { let v = term(); while (peek() && peek().k === 'op' && (peek().v === '+' || peek().v === '-')) { const o = eat().v; const r = term(); v = o === '+' ? v + r : v - r; } return v; }
  function term() { let v = power(); while (peek() && peek().k === 'op' && (peek().v === '*' || peek().v === '/')) { const o = eat().v; const r = power(); v = o === '*' ? v * r : (r === 0 ? 0 : v / r); } return v; }
  function power() { let v = unary(); while (peek() && peek().k === 'op' && peek().v === '^') { eat(); v = Math.pow(v, unary()); } return v; }
  function unary() { if (peek() && peek().k === 'op' && peek().v === '-') { eat(); return -unary(); } if (peek() && peek().k === 'op' && peek().v === '+') { eat(); return unary(); } return postfix(); }
  function postfix() { let v = atom(); while (peek() && peek().k === 'op' && peek().v === '%') { eat(); v = v / 100; } return v; }
  function args() { const a = []; eat('('); if (peek() && peek().v === ')') { eat(')'); return a; } for (;;) { const x = peek(); if (x && x.k === 'range') { eat(); a.push(...rangeVals(x.a, x.b)); } else a.push(expr()); if (peek() && peek().v === ',') { eat(); continue; } eat(')'); return a; } }
  function atom() {
    const x = peek(); if (!x) throw new Error('Unexpected end');
    if (x.k === 'num') { eat(); return x.v; }
    if (x.k === 'ref') { eat(); return getCell(x.c, x.r); }
    if (x.k === 'range') { eat(); return rangeVals(x.a, x.b).reduce((s, v) => s + v, 0); }
    if (x.k === 'fn') {
      eat(); const a = args();
      switch (x.v) {
        case 'SUM': return a.reduce((s, v) => s + v, 0);
        case 'AVG': case 'AVERAGE': return a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
        case 'MIN': return a.length ? Math.min(...a) : 0;
        case 'MAX': return a.length ? Math.max(...a) : 0;
        case 'COUNT': return a.filter(v => v !== 0).length;
        case 'ABS': return Math.abs(a[0] || 0);
        case 'ROUND': { const d = Math.pow(10, a[1] || 0); return Math.round((a[0] || 0) * d) / d; }
        case 'ROUNDUP': { const d = Math.pow(10, a[1] || 0); return Math.ceil((a[0] || 0) * d) / d; }
        case 'ROUNDDOWN': { const d = Math.pow(10, a[1] || 0); return Math.floor((a[0] || 0) * d) / d; }
        default: throw new Error('Unknown ' + x.v);
      }
    }
    if (x.k === 'op' && x.v === '(') { eat(); const v = expr(); eat(')'); return v; }
    throw new Error('Unexpected ' + (x.v || x.k));
  }
  const v = expr(); if (p < tk.length) throw new Error('Unexpected ' + tk[p].v);
  return isFinite(v) ? v : 0;
}

/* =====================================================================
 *  TABLE MODEL — কলামের ধরন:
 *   sl   = ক্রমিক নম্বর (নিজে থেকে)     text = লেখা
 *   num  = সংখ্যা                       mul  = গুণক (পরিমাণ/দর/দৈর্ঘ্য…)
 *   prod = গুণফল (ফাঁকা থাকলে mul কলামগুলোর গুণ) — মোট এই কলাম থেকে
 *  সেলে "=" দিয়ে শুরু করলে ফর্মুলা: =D2*E2, =SUM(F2:F5), =F5*5%
 *  সারি ১ = হেডার, ডাটা সারি ২ থেকে।
 * ===================================================================== */
export function computeTable(b) {
  const cols = b.cols || [], rows = b.rows || [];
  const totalCol = (() => { let i = cols.findIndex(c => c.total); if (i < 0) { for (let k = cols.length - 1; k >= 0; k--) if (cols[k].t === 'prod') { i = k; break; } } if (i < 0) { for (let k = cols.length - 1; k >= 0; k--) if (cols[k].t === 'num') { i = k; break; } } return i; })();
  const cache = {}, busy = {};
  const raw = (r, c) => { const row = rows[r - 2]; return row && row.c ? row.c[c] : undefined; };
  function val(c, r) {
    const k = c + ':' + r; if (k in cache) return cache[k]; if (busy[k]) return 0; busy[k] = 1;
    const row = rows[r - 2]; let v = 0;
    if (row && row.type !== 'sec') {
      const s = raw(r, c), col = cols[c] || {};
      if (typeof s === 'string' && s.trim().startsWith('=')) { try { v = evalFormula(s.trim().slice(1), val); } catch (e) { v = 0; } }
      else if (s != null && String(s).trim() !== '') v = num(s);
      else if (col.t === 'prod') { const mi = cols.map((cc, i) => cc.t === 'mul' ? i : -1).filter(i => i >= 0); const has = mi.filter(i => { const x = raw(r, i); return x != null && String(x).trim() !== ''; }); v = has.length ? has.reduce((a, i) => a * val(i, r), 1) : 0; }
      else if (col.t === 'sl') { v = 0; }
    }
    busy[k] = 0; cache[k] = v; return v;
  }
  let sl = 0; const out = rows.map((row, i) => {
    const r = i + 2;
    if (row.type === 'sec') return { type: (row.c && row.c.find(x => x)) ? 'sec' : 'empty', text: (row.c && row.c.find(x => x)) || '', raw: row };
    if (!(row.c || []).some((x, k) => cols[k] && cols[k].t !== 'sl' && String(x == null ? '' : x).trim() !== '')) return { type: 'empty', raw: row, cells: cols.map(() => ({ v: 0, txt: '' })) };
    sl++;
    return { type: 'item', sl, raw: row, cells: cols.map((col, c) => {
      const s = row.c ? row.c[c] : '';
      const isF = typeof s === 'string' && s.trim().startsWith('=');
      if (col.t === 'sl') return { v: sl, txt: String(s != null && String(s).trim() !== '' ? s : sl) };
      if (col.t === 'text') return { v: 0, txt: isF ? fmtNum(val(c, r), col.dec != null ? col.dec : 2, b._grp) : (s || '') };
      const v = val(c, r);
      const empty = (s == null || String(s).trim() === '') && !(col.t === 'prod' && v);
      const pure = !isF && /^-?[\d,.]+$/.test(String(s || '').trim());
      return { v, auto: col.t === 'prod' && !s, txt: empty ? '' : (isF || col.t === 'prod' || pure) ? fmtNum(v, col.dec != null ? col.dec : (isF || col.t === 'prod' ? (b._dec != null ? b._dec : 2) : decOf(s)), b._grp) : String(s) };
    }) };
  });
  const sub = totalCol < 0 ? 0 : out.reduce((a, r) => a + (r.type === 'item' ? r.cells[totalCol].v : 0), 0);
  let run = sub; const adj = (b.adj || []).map(a => { const base = a.base === 'sub' ? sub : run; const amt = a.mode === 'pct' ? base * num(a.value) / 100 : num(a.value); const signed = (a.sign === -1 ? -1 : 1) * amt; run += signed; return { label: a.label, amt: signed, pct: a.mode === 'pct' ? num(a.value) : null, after: run }; });
  const grand = b.roundGrand ? Math.round(run) : run;
  return { rows: out, sub, adj, grand, totalCol };
}
function decOf(s) { const m = String(s).replace(/,/g, '').match(/\.(\d+)/); return m ? m[1].length : 0; }
