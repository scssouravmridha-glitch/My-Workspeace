/* =====================================================================
 *  My Workspace — core: utilities, i18n, data store (Supabase / local),
 *  auth, settings, UI helpers (toast, sheet/modal, confirm).
 *  সব অ্যাপ এই ফাইলের MW অবজেক্ট ব্যবহার করে।
 * ===================================================================== */
const CFG_LS = 'mw_conn';
export const LS = {
  get(k, d) { try { const v = localStorage.getItem('mw_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('mw_' + k, JSON.stringify(v)); } catch (e) { /* quota */ } },
  del(k) { try { localStorage.removeItem('mw_' + k); } catch (e) { } }
};

/* ---------------- small utils ---------------- */
export const $ = (s, r) => (r || document).querySelector(s);
export const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
export const num = (v) => { if (typeof v === 'number') return isFinite(v) ? v : 0; v = parseFloat(String(v == null ? '' : v).replace(/[,৳\s]/g, '').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d))); return isFinite(v) ? v : 0; };
export const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
export const clone = (o) => JSON.parse(JSON.stringify(o));
export const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
export const thisMonth = () => today().slice(0, 7);

/* number formatting: 'bd' = 1,00,000  'intl' = 100,000 */
export function fmtNum(v, dec = 2, grp = 'bd') {
  v = num(v); const neg = v < 0; v = Math.abs(v);
  let [i, f] = v.toFixed(dec).split('.');
  if (grp === 'bd') { const last3 = i.slice(-3), rest = i.slice(0, -3); i = (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3; }
  else i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (f && /^0+$/.test(f) && dec > 0 && MW.sys && MW.sys.trimZeros) f = '';
  return (neg ? '-' : '') + i + (f ? '.' + f : '');
}
export const money = (v, dec) => fmtNum(v, dec == null ? 0 : dec, (MW.sys && MW.sys.grouping) || 'bd');
export function fmtDate(s, style) {
  if (!s) return '';
  const d = new Date(String(s).length <= 10 ? s + 'T00:00:00' : s); if (isNaN(d)) return String(s);
  const dd = String(d.getDate()).padStart(2, '0'), mm = String(d.getMonth() + 1).padStart(2, '0'), yy = d.getFullYear();
  const st = style || (MW.sys && MW.sys.dateFormat) || 'dd.mm.yyyy';
  if (st === 'long') return d.toLocaleDateString(MW.lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  if (st === 'dd/mm/yyyy') return dd + '/' + mm + '/' + yy;
  if (st === 'yyyy-mm-dd') return yy + '-' + mm + '-' + dd;
  return dd + '.' + mm + '.' + yy;
}
export function fmtTime(s) { if (!s) return ''; const d = new Date(s); return isNaN(d) ? '' : fmtDate(s) + ' ' + d.toLocaleTimeString(MW.lang === 'bn' ? 'bn-BD' : 'en-US', { hour: 'numeric', minute: '2-digit' }); }
export const bnDigits = (s) => String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

/* ---------------- i18n ---------------- */
export const L = (en, bn) => (MW.lang === 'en' ? en : (bn == null ? en : bn));

/* ---------------- icons (inline SVG, stroke) ---------------- */
const IC = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', check: '<path d="M20 6 9 17l-5-5"/>',
  back: '<path d="M15 18l-6-6 6-6"/>', next: '<path d="M9 18l6-6-6-6"/>', up: '<path d="M18 15l-6-6-6 6"/>', down: '<path d="M6 9l6 6 6-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>', trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  pdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', unlock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>', file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>', users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>', moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>', image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>', download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>', redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 15-6.7L21 13"/>',
  more: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>', cloud: '<path d="M18 10h-1.3A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>', share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>', cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 12h.01M18 12h.01"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>', filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
  ruler: '<path d="M21.3 15.3 8.7 2.7a1 1 0 0 0-1.4 0L2.7 7.3a1 1 0 0 0 0 1.4l12.6 12.6a1 1 0 0 0 1.4 0l4.6-4.6a1 1 0 0 0 0-1.4z"/><path d="m7.5 10.5 2-2M10.5 13.5l2-2M13.5 16.5l2-2"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>', clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M9 14l2 2 4-4"/>',
  receipt: '<path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 3 2V2l-3 2-3-2-3 2-3-2-3 2z"/><path d="M8 8h8M8 12h8M8 16h5"/>', layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
  table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>', text: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>', pen: '<path d="M12 19l7-7 3 3-7 7z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18z"/><circle cx="11" cy="11" r="2"/>',
  stamp: '<path d="M5 22h14M19.3 14H4.7a1.7 1.7 0 0 0-1.7 1.7V18h18v-2.3a1.7 1.7 0 0 0-1.7-1.7zM14 14V9.5a4 4 0 1 0-4 0V14"/>', words: '<path d="M4 6h16M4 12h10M4 18h7"/>', space: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2a10 10 0 0 0 0 20c.9 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7H17a5 5 0 0 0 5-5C22 6 17.5 2 12 2z"/>',
  db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.7-4 3-9 3s-9-1.3-9-3M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/>', bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>', send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  wifi: '<path d="M5 12.6a10 10 0 0 1 14 0M1.4 9a15 15 0 0 1 21.2 0M8.5 16.1a5 5 0 0 1 7 0M12 20h.01"/>', refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/>'
};
export const ic = (n, cls) => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || IC.file}</svg>`;

/* ---------------- global state ---------------- */
export const MW = window.MW = {
  lang: LS.get('lang', 'bn'),
  _mine: new Map(), _mineSet: new Map(), _mineDel: new Set(), live: false,
  mode: 'local',          // 'local' | 'cloud'
  sb: null,               // supabase client
  user: null,             // auth user
  profile: null,          // mw_profiles row
  sys: null,              // system settings
  online: navigator.onLine,
  LS
};

/* default system settings (সিস্টেম সেটিংস) */
export const SYS_DEFAULT = {
  appName: 'My Workspace', tagline: 'সব কাজ এক জায়গায়',
  company: { name: '', short: '', slogan: '', address: '', phone: '', email: '', website: '', logo: '' },
  accent: '#e5007d', theme: 'auto', fontScale: 1, density: 'comfortable', homeLayout: 'grid', showGreeting: true,
  grouping: 'bd', decimals: 2, currency: 'Taka', currencySymbol: '৳', dateFormat: 'dd.mm.yyyy', trimZeros: false,
  pads: [], seals: [], signatories: [{ name: '', des: '', company: '', img: '' }],
  apps: {},          // per-app overrides: { key: { hidden, name, order, color, icon } }
  links: [],         // external apps: { id, name, url, icon, color }
  requireApproval: true
};

/* ---------------- connection config ---------------- */
export function connConfig() {
  const o = LS.get(CFG_LS.slice(3), null) || {};
  const c = window.MW_CONFIG || {};
  const url = (o.url || c.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (o.key || c.SUPABASE_KEY || c.SUPABASE_ANON_KEY || '').trim();
  return { url, key, fromFile: !o.url && !!c.SUPABASE_URL, override: !!o.url };
}
export function saveConnConfig(url, key) { if (url) LS.set(CFG_LS.slice(3), { url, key }); else LS.del(CFG_LS.slice(3)); }

function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Load failed: ' + src)); document.head.appendChild(s); });
}

export async function initBackend() {
  const { url, key } = connConfig();
  if (!url || !key) { MW.mode = 'local'; return; }
  try {
    if (!window.supabase) await loadScript('./assets/vendor/supabase.js').catch(() => loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js'));
    MW.sb = window.supabase.createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    MW.mode = 'cloud';
  } catch (e) {
    console.warn(e); MW.mode = 'local'; MW.loadError = e.message;
  }
}

/* =====================================================================
 *  DATA STORE
 *  এক টেবিলেই সব অ্যাপের ডাটা: mw_records (app, kind, data jsonb …)
 *  নতুন অ্যাপ বানাতে নতুন টেবিল লাগে না।
 *  ক্লাউড মোডে: মেমরি ক্যাশ + localStorage ক্যাশ (দ্রুত খোলে) + অফলাইন আউটবক্স।
 * ===================================================================== */
const REC_COLS = 'id,app,kind,title,ref_no,folder,subfolder,status,amount,doc_date,parent_id,data,created_by,updated_by,created_at,updated_at';
const cache = {};           // key app|kind -> array
const listeners = new Set();
export function onData(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(ev) { listeners.forEach(fn => { try { fn(ev); } catch (e) { console.error(e); } }); }

function localAll() { return LS.get('db_records', []); }
function localPut(arr) { LS.set('db_records', arr); }
function ck(app, kind) { return app + '|' + (kind || '*'); }
function cacheKeyLS(app) { return 'cache_' + app; }

export const DB = {
  /** list records of an app (optionally a kind). Returns cached list immediately when possible. */
  async list(app, kind, { fresh = false } = {}) {
    const key = ck(app, kind);
    if (MW.mode === 'local') {
      return localAll().filter(r => r.app === app && (!kind || r.kind === kind)).sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
    }
    if (cache[key] && !fresh) return cache[key];
    try {
      let all = [], from = 0; const page = 1000;
      for (;;) {
        let q = MW.sb.from('mw_records').select(REC_COLS).eq('app', app).order('updated_at', { ascending: false }).range(from, from + page - 1);
        if (kind) q = q.eq('kind', kind);
        const { data, error } = await q; if (error) throw error;
        all = all.concat(data); if (data.length < page) break; from += page;
      }
      // apply pending outbox ops so offline edits stay visible
      all = applyOutbox(all, app, kind);
      cache[key] = all; LS.set(cacheKeyLS(key), all);
      return all;
    } catch (e) {
      const c = LS.get(cacheKeyLS(key), null);
      if (c) { cache[key] = applyOutbox(c, app, kind); return cache[key]; }
      throw e;
    }
  },
  /** cached copy (sync) for instant render */
  peek(app, kind) { const key = ck(app, kind); if (MW.mode === 'local') return null; return cache[key] || LS.get(cacheKeyLS(key), null); },
  async get(id) {
    if (MW.mode === 'local') return localAll().find(r => r.id === id) || null;
    try {
      const { data, error } = await MW.sb.from('mw_records').select(REC_COLS).eq('id', id).maybeSingle();
      if (error) throw error; return data;
    } catch (e) {
      for (const k in cache) { const f = cache[k].find(r => r.id === id); if (f) return f; }
      throw e;
    }
  },
  async save(rec) {
    const now = new Date().toISOString();
    const r = Object.assign({ kind: 'item', status: '', amount: 0, data: {} }, rec);
    if (!r.id) { r.id = uid(); r.created_at = now; r.created_by = MW.user ? MW.user.id : null; }
    r.updated_at = now; r.updated_by = MW.user ? MW.user.id : null;
    if (MW.mode === 'local') {
      const all = localAll(); const i = all.findIndex(x => x.id === r.id);
      if (i >= 0) all[i] = Object.assign(all[i], r); else all.push(r);
      localPut(all); logLocal(i >= 0 ? 'update' : 'insert', r); emit({ type: 'save', rec: r }); return r;
    }
    const row = pick(r);
    updateCache(row);
    if (!MW.online) { queue({ op: 'upsert', row }); emit({ type: 'save', rec: row, queued: true }); return row; }
    const { data, error } = await MW.sb.from('mw_records').upsert(row).select(REC_COLS).single();
    if (error) { if (isNetErr(error)) { queue({ op: 'upsert', row }); return row; } throw error; }
    MW._mine.set(data.id, data.updated_at); updateCache(data); emit({ type: 'save', rec: data }); return data;
  },
  async remove(id) {
    if (MW.mode === 'local') {
      const all = localAll(); const r = all.find(x => x.id === id); localPut(all.filter(x => x.id !== id)); if (r) logLocal('delete', r); emit({ type: 'delete', id }); return;
    }
    MW._mineDel.add(id); for (const k in cache) cache[k] = cache[k].filter(r => r.id !== id);
    if (!MW.online) { queue({ op: 'delete', id }); emit({ type: 'delete', id }); return; }
    const { error } = await MW.sb.from('mw_records').delete().eq('id', id);
    if (error) { if (isNetErr(error)) { queue({ op: 'delete', id }); return; } throw error; }
    emit({ type: 'delete', id });
  },
  async removeMany(ids) { for (const id of ids) await DB.remove(id); },
  /** all records of all apps — for backup */
  async dumpAll() {
    if (MW.mode === 'local') return localAll();
    let all = [], from = 0;
    for (;;) { const { data, error } = await MW.sb.from('mw_records').select(REC_COLS).order('created_at').range(from, from + 999); if (error) throw error; all = all.concat(data); if (data.length < 1000) break; from += 1000; }
    return all;
  },
  async restoreAll(rows) {
    if (MW.mode === 'local') { const all = localAll(); const m = new Map(all.map(r => [r.id, r])); rows.forEach(r => m.set(r.id, r)); localPut([...m.values()]); return rows.length; }
    for (let i = 0; i < rows.length; i += 200) { const { error } = await MW.sb.from('mw_records').upsert(rows.slice(i, i + 200).map(pick)); if (error) throw error; }
    Object.keys(cache).forEach(k => delete cache[k]); return rows.length;
  },
  clearCache() { Object.keys(cache).forEach(k => delete cache[k]); Object.keys(localStorage).filter(k => k.startsWith('mw_cache_')).forEach(k => localStorage.removeItem(k)); }
};
function pick(r) { const o = {}; REC_COLS.split(',').forEach(c => { if (r[c] !== undefined) o[c] = r[c]; }); if (o.doc_date === '') o.doc_date = null; if (o.parent_id === '') o.parent_id = null; return o; }
function isNetErr(e) { return !navigator.onLine || /fetch|network|Failed to fetch|timeout/i.test((e && (e.message || e.details)) || ''); }
function updateCache(row) {
  for (const k in cache) {
    const [app, kind] = k.split('|');
    if (row.app === app && (kind === '*' || kind === row.kind)) {
      const i = cache[k].findIndex(x => x.id === row.id);
      if (i >= 0) cache[k][i] = Object.assign({}, cache[k][i], row); else cache[k].unshift(row);
      LS.set(cacheKeyLS(k), cache[k]);
    }
  }
}
/* ---------- offline outbox ---------- */
function queue(op) { const q = LS.get('outbox', []); q.push(op); LS.set('outbox', q); updateNetBadge(); }
function applyOutbox(arr, app, kind) {
  const q = LS.get('outbox', []); if (!q.length) return arr;
  const m = new Map(arr.map(r => [r.id, r]));
  q.forEach(o => { if (o.op === 'upsert' && o.row.app === app && (!kind || o.row.kind === kind)) m.set(o.row.id, Object.assign({}, m.get(o.row.id), o.row)); if (o.op === 'delete') m.delete(o.id); });
  return [...m.values()].sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
}
export async function flushOutbox() {
  if (MW.mode !== 'cloud' || !navigator.onLine) return;
  let q = LS.get('outbox', []); if (!q.length) return;
  const rest = [];
  for (const o of q) {
    try {
      if (o.op === 'upsert') { const { error } = await MW.sb.from('mw_records').upsert(o.row); if (error) throw error; }
      else if (o.op === 'delete') { const { error } = await MW.sb.from('mw_records').delete().eq('id', o.id); if (error) throw error; }
      else if (o.op === 'setting') { const { error } = await MW.sb.from('mw_settings').upsert(o.row); if (error) throw error; }
    } catch (e) { rest.push(o); }
  }
  LS.set('outbox', rest); updateNetBadge();
  if (q.length !== rest.length) toast(L('Offline changes synced', 'অফলাইনের পরিবর্তন সিঙ্ক হয়েছে'), 'ok');
}
export function pendingCount() { return LS.get('outbox', []).length; }
function updateNetBadge() { const b = document.getElementById('netBadge'); if (!b) return; const p = pendingCount(); b.className = 'net ' + (MW.online ? (p ? 'wait' : 'on') : 'off'); b.title = MW.online ? (p ? p + ' pending' : 'Online') : 'Offline'; b.textContent = MW.online ? (p ? '⟳ ' + p : '') : L('Offline', 'অফলাইন'); }
window.addEventListener('online', () => { MW.online = true; updateNetBadge(); flushOutbox(); });
window.addEventListener('offline', () => { MW.online = false; updateNetBadge(); });
export { updateNetBadge };

/* local activity log (local mode) */
function logLocal(action, r) { const a = LS.get('db_activity', []); a.unshift({ at: new Date().toISOString(), action, app: r.app, kind: r.kind, title: r.title || r.ref_no || '', user_name: (MW.profile && MW.profile.full_name) || 'Local' }); LS.set('db_activity', a.slice(0, 500)); }
export async function activity(limit = 200) {
  if (MW.mode === 'local') return LS.get('db_activity', []).slice(0, limit);
  const { data, error } = await MW.sb.from('mw_activity').select('*').order('at', { ascending: false }).limit(limit);
  if (error) throw error; return data;
}

/* realtime: অন্য ডিভাইসে পরিবর্তন হলে লাইভ আপডেট */
let rtChan = null;
/* রিয়েল-টাইম: অন্য যেকোনো ডিভাইস/ট্যাবে (নিজের অ্যাকাউন্ট হলেও) বদল হলে সাথে সাথে দেখাবে — রিফ্রেশ লাগবে না */
export function startRealtime() {
  if (MW.mode !== 'cloud' || rtChan) return;
  try {
    rtChan = MW.sb.channel('mw-live-' + uid().slice(0, 6)).on('postgres_changes', { event: '*', schema: 'public', table: 'mw_records' }, (p) => {
      if (p.eventType === 'DELETE') { const id = p.old && p.old.id; for (const k in cache) cache[k] = cache[k].filter(r => r.id !== id); emit({ type: 'delete', id, remote: !MW._mineDel.has(id) }); }
      else { const own = MW._mine.get(p.new.id) === p.new.updated_at; updateCache(p.new); emit({ type: 'save', rec: p.new, remote: !own }); }
    }).on('postgres_changes', { event: '*', schema: 'public', table: 'mw_settings' }, (p) => {
      if (p.new && p.new.key) { const own = MW._mineSet.get(p.new.key) === JSON.stringify(p.new.data); settingsCache[p.new.key] = p.new.data; LS.set('cache_settings', settingsCache); if (p.new.key === 'system') MW.sys = deepMerge(clone(SYS_DEFAULT), p.new.data); emit({ type: 'settings', key: p.new.key, remote: !own }); }
    }).on('postgres_changes', { event: '*', schema: 'public', table: 'mw_profiles' }, (p) => {
      const row = p.new && p.new.id ? p.new : null;
      if (row && MW.user && row.id === MW.user.id) {
        const changed = MW.profile && (MW.profile.role !== row.role || MW.profile.status !== row.status);
        MW.profile = Object.assign({}, MW.profile, row); emit({ type: 'profile', remote: true, access: changed });
      }
      emit({ type: 'profiles', remote: true });
    }).subscribe((st) => { MW.live = st === 'SUBSCRIBED'; updateNetBadge(); });
  } catch (e) { console.warn('realtime', e); }
}

/* =====================================================================
 *  SETTINGS  (mw_settings: key → data jsonb)
 *  'system' = সিস্টেম সেটিংস, 'app:<key>' = প্রতিটি অ্যাপের সেটিংস
 * ===================================================================== */
const settingsCache = {};
export async function loadSettings() {
  if (MW.mode === 'local') { Object.assign(settingsCache, LS.get('db_settings', {})); }
  else {
    Object.assign(settingsCache, LS.get('cache_settings', {}));
    try { const { data, error } = await MW.sb.from('mw_settings').select('key,data'); if (error) throw error; data.forEach(r => { settingsCache[r.key] = r.data; }); LS.set('cache_settings', settingsCache); }
    catch (e) { console.warn('settings', e); }
  }
  MW.sys = deepMerge(clone(SYS_DEFAULT), settingsCache.system || {});
  return MW.sys;
}
export function getSetting(key, def) { return deepMerge(clone(def || {}), settingsCache[key] || {}); }
export async function setSetting(key, data) {
  settingsCache[key] = data; MW._mineSet.set(key, JSON.stringify(data));
  if (key === 'system') MW.sys = deepMerge(clone(SYS_DEFAULT), data);
  if (MW.mode === 'local') { LS.set('db_settings', settingsCache); emit({ type: 'settings', key }); return; }
  LS.set('cache_settings', settingsCache);
  const row = { key, data, updated_at: new Date().toISOString(), updated_by: MW.user && MW.user.id };
  if (!MW.online) { queue({ op: 'setting', row }); emit({ type: 'settings', key }); return; }
  const { error } = await MW.sb.from('mw_settings').upsert(row);
  if (error) throw error; emit({ type: 'settings', key });
}
export function deepMerge(a, b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return b === undefined ? a : b;
  for (const k of Object.keys(b)) {
    if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) a[k] = deepMerge(a[k], b[k]);
    else a[k] = b[k];
  }
  return a;
}

/* =====================================================================
 *  FILE UPLOAD (ছবি) — Supabase Storage 'mw-media' বা লোকাল dataURL
 * ===================================================================== */
export function pickFile(accept = 'image/*') {
  return new Promise((res) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => res(i.files[0] || null); i.click(); });
}
/** resize an image file in the browser (মোবাইলের বড় ছবিও হালকা হয়) */
export function resizeImage(file, max = 1600, type = 'image/png', quality = 0.9, square = false) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      let w = img.naturalWidth, h = img.naturalHeight, sx = 0, sy = 0, sw = w, sh = h;
      if (square) { const m = Math.min(w, h); sx = (w - m) / 2; sy = (h - m) / 2; sw = sh = m; w = h = m; }
      const sc = Math.min(1, max / Math.max(w, h)); const cw = Math.round(w * sc), chh = Math.round(h * sc);
      const c = document.createElement('canvas'); c.width = cw; c.height = chh;
      const x = c.getContext('2d'); if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, cw, chh); }
      x.drawImage(img, sx, sy, sw, sh, 0, 0, cw, chh); URL.revokeObjectURL(url);
      c.toBlob(b => b ? res(b) : rej(new Error('resize failed')), type, quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error(L('Not an image', 'ছবি নয়'))); };
    img.src = url;
  });
}
const blobToDataURL = (b) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });
/** upload an image; returns a URL usable in <img> */
export async function uploadImage(file, folder = 'misc', opts = {}) {
  const { max = 1600, square = false, jpeg = false } = opts;
  const type = jpeg ? 'image/jpeg' : (file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png');
  const blob = file.type === 'image/svg+xml' ? file : await resizeImage(file, max, type, 0.88, square);
  if (MW.mode === 'local') return blobToDataURL(blob);
  const ext = blob.type === 'image/jpeg' ? 'jpg' : blob.type === 'image/svg+xml' ? 'svg' : 'png';
  const path = folder + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
  const { error } = await MW.sb.storage.from('mw-media').upload(path, blob, { contentType: blob.type, upsert: true, cacheControl: '31536000' });
  if (error) throw error;
  return MW.sb.storage.from('mw-media').getPublicUrl(path).data.publicUrl;
}

/* =====================================================================
 *  AUTH
 * ===================================================================== */
export const Auth = {
  async session() { if (MW.mode !== 'cloud') return null; const { data } = await MW.sb.auth.getSession(); return data.session; },
  async signIn(email, password) { const { data, error } = await MW.sb.auth.signInWithPassword({ email, password }); if (error) throw error; return data; },
  async signUp(email, password, full_name, phone) {
    const { data, error } = await MW.sb.auth.signUp({ email, password, options: { data: { full_name, phone }, emailRedirectTo: location.origin + location.pathname } });
    if (error) throw error; return data;
  },
  /* ইমেইলে কোড (OTP) — ইমেইল যায় আপনার নিজের SMTP দিয়ে (Supabase → Authentication → SMTP Settings) */
  async sendCode(email) { const { error } = await MW.sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false } }); if (error) throw error; },
  async verifyCode(email, token, type = 'email') { const { data, error } = await MW.sb.auth.verifyOtp({ email, token: String(token).replace(/\s+/g, ''), type }); if (error) throw error; return data; },
  async resendSignup(email) { const { error } = await MW.sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: location.origin + location.pathname } }); if (error) throw error; },
  async reset(email) { const { error } = await MW.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname + '#/reset' }); if (error) throw error; },
  async setPassword(pw) { const { error } = await MW.sb.auth.updateUser({ password: pw }); if (error) throw error; },
  async signOut() { if (MW.sb) await MW.sb.auth.signOut(); MW.user = null; MW.profile = null; DB.clearCache(); location.replace('./'); }
};
export async function loadProfile() {
  if (MW.mode === 'local') { MW.profile = Object.assign({ id: 'local', full_name: '', role: 'admin', status: 'active', avatar_url: '', email: '' }, LS.get('local_profile', {})); MW.user = { id: 'local', email: MW.profile.email }; return MW.profile; }
  const { data, error } = await MW.sb.from('mw_profiles').select('*').eq('id', MW.user.id).maybeSingle();
  if (error) throw error;
  MW.profile = data || { id: MW.user.id, email: MW.user.email, full_name: '', role: 'member', status: 'pending' };
  return MW.profile;
}
export async function saveProfile(p) {
  if (MW.mode === 'local') { MW.profile = Object.assign(MW.profile, p); LS.set('local_profile', MW.profile); emit({ type: 'profile' }); return MW.profile; }
  const row = { full_name: p.full_name, phone: p.phone, designation: p.designation, avatar_url: p.avatar_url, signature_url: p.signature_url, prefs: p.prefs || MW.profile.prefs || {} };
  const { data, error } = await MW.sb.from('mw_profiles').update(row).eq('id', MW.user.id).select('*').single();
  if (error) throw error; MW.profile = data; emit({ type: 'profile' }); return data;
}
export const isAdmin = () => !!MW.profile && (MW.profile.role === 'admin' || MW.mode === 'local');
/** এই অ্যাপ দেখার অনুমতি: সুপার অ্যাডমিন সব, সাধারণ ইউজার শুধু যা দেওয়া আছে (mw_profiles.apps) */
export const canApp = (key) => isAdmin() || (!!MW.profile && Array.isArray(MW.profile.apps) && MW.profile.apps.includes(key));

/* =====================================================================
 *  UI HELPERS
 * ===================================================================== */
export function toast(msg, type = '', ms = 2600) {
  let h = document.getElementById('toasts'); if (!h) { h = document.createElement('div'); h.id = 'toasts'; document.body.appendChild(h); }
  const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = msg; h.appendChild(t);
  requestAnimationFrame(() => t.classList.add('in'));
  setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, ms);
}
export function errMsg(e) { const m = (e && (e.message || e.error_description || e.details)) || String(e); if (/row-level security|permission denied/i.test(m)) return L('Permission denied (your account may need approval).', 'অনুমতি নেই (অ্যাকাউন্ট অনুমোদন লাগতে পারে)।'); if (/relation .* does not exist|schema cache/i.test(m)) return L('Database is not set up. Run supabase/schema.sql.', 'ডাটাবেস সেটআপ হয়নি। supabase/schema.sql রান করুন।'); return m; }
export function loading(on, text) {
  let el = document.getElementById('loadMask');
  if (!on) { if (el) el.classList.remove('on'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'loadMask'; el.innerHTML = '<div class="spin"></div><b></b>'; document.body.appendChild(el); }
  el.querySelector('b').textContent = text || ''; el.classList.add('on');
}

/** sheet: মোবাইলে নিচ থেকে ওঠা প্যানেল, ডেস্কটপে মাঝখানে ডায়ালগ */
export function sheet({ title = '', body = '', foot = '', wide = false, onOpen, onClose, cls = '' } = {}) {
  const wrap = document.createElement('div'); wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet ${wide ? 'wide' : ''} ${cls}" role="dialog" aria-modal="true"><div class="grab"></div><div class="sh-head"><b>${esc(title)}</b><button class="ibtn" data-close aria-label="Close">${ic('x')}</button></div><div class="sh-body">${body}</div>${foot ? `<div class="sh-foot">${foot}</div>` : ''}</div>`;
  document.body.appendChild(wrap); document.body.classList.add('noscroll');
  requestAnimationFrame(() => wrap.classList.add('in'));
  try { history.pushState({ mwSheet: 1 }, ''); } catch (e) { }
  const close = (v, fromPop) => {
    if (!wrap.isConnected || wrap.dataset.closing) return; wrap.dataset.closing = '1';
    wrap.classList.remove('in'); setTimeout(() => { wrap.remove(); if (!document.querySelector('.sheet-wrap')) document.body.classList.remove('noscroll'); }, 220);
    if (!fromPop && history.state && history.state.mwSheet) { MW._skipPop = (MW._skipPop || 0) + 1; history.back(); }
    onClose && onClose(v);
  };
  wrap._close = close;
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
  const onKey = (e) => { if (e.key === 'Escape' && wrap === [...document.querySelectorAll('.sheet-wrap')].pop()) { close(); } };
  document.addEventListener('keydown', onKey);
  const obs = new MutationObserver(() => { if (!wrap.isConnected) { document.removeEventListener('keydown', onKey); obs.disconnect(); } }); obs.observe(document.body, { childList: true });
  const api = { el: wrap.querySelector('.sheet'), body: wrap.querySelector('.sh-body'), close, $: (s) => wrap.querySelector(s), $$: (s) => [...wrap.querySelectorAll(s)] };
  onOpen && onOpen(api);
  return api;
}
export function confirmBox(msg, { ok = L('Yes', 'হ্যাঁ'), cancel = L('Cancel', 'বাতিল'), danger = false, title = L('Please confirm', 'নিশ্চিত করুন') } = {}) {
  return new Promise((res) => {
    let done = false;
    const s = sheet({ title, body: `<p class="lead">${esc(msg)}</p>`, foot: `<button class="btn ghost" data-v="0">${esc(cancel)}</button><button class="btn ${danger ? 'danger' : 'pri'}" data-v="1">${esc(ok)}</button>`, onClose: () => { if (!done) res(false); } });
    s.$$('[data-v]').forEach(b => b.onclick = () => { done = true; res(b.dataset.v === '1'); s.close(); });
  });
}
export function promptBox(label, value = '', { title = '', type = 'text', placeholder = '' } = {}) {
  return new Promise((res) => {
    let done = false;
    const s = sheet({ title: title || label, body: `<label class="fld"><span>${esc(label)}</span><input class="inp" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}"></label>`, foot: `<button class="btn ghost" data-v="0">${L('Cancel', 'বাতিল')}</button><button class="btn pri" data-v="1">${L('OK', 'ঠিক আছে')}</button>`, onClose: () => { if (!done) res(null); } });
    const inp = s.$('input'); setTimeout(() => { inp.focus(); inp.select(); }, 80);
    const ok = () => { done = true; res(inp.value); s.close(); };
    inp.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
    s.$$('[data-v]').forEach(b => b.onclick = () => b.dataset.v === '1' ? ok() : s.close());
  });
}
/** action menu (মোবাইলে নিচে, ডেস্কটপে পপআপ) */
export function menu(items, title = '') {
  return new Promise((res) => {
    let done = false;
    const s = sheet({ title, cls: 'menu-sheet', body: '<div class="mlist">' + items.filter(Boolean).map((it, i) => it === '-' ? '<hr>' : `<button class="mitem ${it.danger ? 'danger' : ''}" data-i="${i}">${it.icon ? ic(it.icon) : ''}<span>${esc(it.label)}</span>${it.hint ? `<small>${esc(it.hint)}</small>` : ''}</button>`).join('') + '</div>', onClose: () => { if (!done) res(null); } });
    const list = items.filter(Boolean);
    s.$$('.mitem').forEach(b => b.onclick = () => { done = true; s.close(); const it = list[+b.dataset.i]; res(it.value != null ? it.value : it); it.run && it.run(); });
  });
}

/* theme + accent + font scale */
export function applyTheme() {
  const sys = MW.sys || SYS_DEFAULT; const pref = LS.get('theme', null) || sys.theme || 'auto';
  const dark = pref === 'dark' || (pref === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const acc = LS.get('accent', null) || sys.accent || '#e5007d';
  document.documentElement.style.setProperty('--acc', acc);
  document.documentElement.style.setProperty('--acc-d', shade(acc, -0.15));
  document.documentElement.style.setProperty('--acc-soft', hexA(acc, dark ? 0.18 : 0.1));
  document.documentElement.style.setProperty('--fs', String(LS.get('fontScale', null) || sys.fontScale || 1));
  document.documentElement.dataset.density = LS.get('density', null) || sys.density || 'comfortable';
  document.documentElement.lang = MW.lang;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = acc;
}
export function shade(hex, p) { let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); const n = parseInt(c, 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const t = p < 0 ? 0 : 255, q = Math.abs(p); r = Math.round((t - r) * q + r); g = Math.round((t - g) * q + g); b = Math.round((t - b) * q + b); return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }
export function hexA(hex, a) { let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); const n = parseInt(c, 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; }
export function setLang(l) { MW.lang = l; LS.set('lang', l); document.documentElement.lang = l; }

/* download helpers */
export function download(name, content, type = 'application/json') {
  const b = content instanceof Blob ? content : new Blob([content], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
export function toCSV(rows) { return '﻿' + rows.map(r => r.map(v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\n'); }

/* avatar */
export function avatar(p, size = 36) {
  p = p || {}; const n = (p.full_name || p.email || '?').trim();
  if (p.avatar_url) return `<img class="av" style="width:${size}px;height:${size}px" src="${esc(p.avatar_url)}" alt="">`;
  const ini = n.split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
  if (!p.full_name && !p.email) return `<span class="av ini" style="width:${size}px;height:${size}px">${ic('user')}</span>`;
  return `<span class="av ini" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.4)}px">${esc(ini)}</span>`;
}

/* মোবাইলের Back বাটনে খোলা প্যানেল বন্ধ হয় */
window.addEventListener('popstate', () => {
  if (MW._skipPop) { MW._skipPop--; if (!MW._skipPop && MW._navQ) { const h = MW._navQ; MW._navQ = null; location.hash = h; } return; }
  const top = [...document.querySelectorAll('.sheet-wrap:not([data-closing])')].pop();
  if (top && top._close) top._close(undefined, true);
});

/** নেভিগেশন: খোলা প্যানেল বন্ধ হওয়ার পরে যায় (Back বাটনের সাথে গোলমাল হয় না) */
export function nav(h) { if (MW._skipPop) MW._navQ = h; else location.hash = h; }
MW.nav = nav;

/* print: A4 পেজ বা যেকোনো HTML প্রিন্ট (মোবাইলে Save as PDF) */
export function printHTML(html, { landscape = false, title = '' } = {}) {
  let root = document.getElementById('printRoot'); if (!root) { root = document.createElement('div'); root.id = 'printRoot'; document.body.appendChild(root); }
  let st = document.getElementById('printPageStyle'); if (!st) { st = document.createElement('style'); st.id = 'printPageStyle'; document.head.appendChild(st); }
  st.textContent = '@page{size:A4 ' + (landscape ? 'landscape' : 'portrait') + ';margin:' + (landscape || !/class="a4/.test(html) ? '10mm' : '0') + '}';
  root.innerHTML = html; const old = document.title; if (title) document.title = title;
  document.body.classList.add('printing');
  const imgs = [...root.querySelectorAll('img')].filter(i => !i.complete);
  Promise.all(imgs.map(i => new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 4000); }))).then(() => {
    setTimeout(() => { window.print(); setTimeout(() => { document.body.classList.remove('printing'); root.innerHTML = ''; document.title = old; }, 400); }, 60);
  });
}
