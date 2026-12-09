/* =====================================================================
 *  SYSTEM SETTINGS — প্রোফাইল, দেখতে কেমন, ব্র্যান্ডিং (লোগো, প্যাড, সিল,
 *  স্বাক্ষর), অ্যাপ সাজানো, ফরম্যাট, ইউজার, ব্যাকআপ, সংযোগ
 * ===================================================================== */
import { MW, $, $$, esc, ic, L, uid, num, clone, today, fmtTime, toast, errMsg, sheet, menu, confirmBox, promptBox, DB, getSetting, setSetting, pickFile, uploadImage, saveProfile, Auth, isAdmin, applyTheme, setLang, avatar, download, activity, loading, connConfig, LS, SYS_DEFAULT, deepMerge, onData } from '../core.js';
import { APPS } from '../registry.js';

const SECTIONS = [
  ['profile', 'user', 'My profile', 'আমার প্রোফাইল', false],
  ['appearance', 'palette', 'Appearance', 'দেখতে কেমন', false],
  ['branding', 'building', 'Company & branding', 'কোম্পানি ও ব্র্যান্ডিং', true],
  ['apps', 'grid', 'Apps', 'অ্যাপ সাজানো', true],
  ['formats', 'cash', 'Numbers & dates', 'সংখ্যা ও তারিখ', true],
  ['users', 'users', 'Users', 'ইউজার', true],
  ['data', 'db', 'Backup & activity', 'ব্যাকআপ ও অ্যাক্টিভিটি', true],
  ['connection', 'cloud', 'Connection (Supabase)', 'সংযোগ (Supabase)', true],
  ['about', 'info', 'About & help', 'সম্পর্কে ও সাহায্য', true]
];

export async function mount(el, ctx) {
  const sec = ctx.params[0] || (matchMedia('(min-width: 900px)').matches ? 'profile' : '');
  ctx.setTop({ title: isAdmin() ? L('System Settings', 'সিস্টেম সেটিংস') : L('My account', 'আমার অ্যাকাউন্ট'), sub: sec ? L(...SECTIONS.find(s => s[0] === sec).slice(2, 4)) : '', back: sec && !matchMedia('(min-width: 900px)').matches ? '#/settings' : '#/' });
  const nav = SECTIONS.filter(s => !s[4] || isAdmin()).map(s => `<a href="#/settings/${s[0]}" class="${s[0] === sec ? 'on' : ''}">${ic(s[1])}<span>${L(s[2], s[3])}</span>${ic('next', 'chev')}</a>`).join('');
  el.innerHTML = `<div class="set-wrap ${sec ? 'has-sec' : ''}"><nav class="set-nav">${!sec ? `<div class="set-me">${avatar(MW.profile, 56)}<div><b>${esc(MW.profile.full_name || L('My profile', 'আমার প্রোফাইল'))}</b><small>${esc(MW.profile.email || (MW.mode === 'local' ? L('Local mode', 'লোকাল মোড') : ''))} · ${MW.profile.role === 'admin' ? L('Admin', 'অ্যাডমিন') : L('Member', 'সদস্য')}</small></div></div>` : ''}${nav}
    ${MW.mode === 'cloud' ? `<a href="#" id="sOut" class="danger">${ic('logout')}<span>${L('Sign out', 'লগআউট')}</span></a>` : ''}</nav><div class="set-body" id="setBody"></div></div>`;
  const o = $('#sOut', el); if (o) o.onclick = (e) => { e.preventDefault(); Auth.signOut(); };
  if (!sec) return;
  const body = $('#setBody', el);
  const fn = { profile, appearance, branding, apps, formats, users, data, connection, about }[sec];
  if (!fn) { body.innerHTML = ''; return; }
  if (SECTIONS.find(s => s[0] === sec)[4] && !isAdmin()) { body.innerHTML = `<div class="empty">${ic('lock')}<b>${L('Super admins only', 'শুধু সুপার অ্যাডমিনের জন্য')}</b></div>`; return; }
  await fn(body, ctx);
}

const fld = (label, html, cls = '') => `<label class="fld ${cls}"><span>${label}</span>${html}</label>`;
const inp = (name, v, type = 'text', extra = '') => `<input class="inp" name="${name}" type="${type}" value="${esc(v == null ? '' : v)}" ${extra}>`;
async function saveSys(patch, msg = true) {
  const cur = getSetting('system', {}); const next = deepMerge(cur, patch);
  await setSetting('system', next); applyTheme(); MW.renderShell && MW.renderShell(); if (msg) toast(L('Saved', 'সেভ হয়েছে'), 'ok');
}
async function withLoad(fn, text) { try { loading(true, text); return await fn(); } catch (e) { toast(errMsg(e), 'er', 5000); } finally { loading(false); } }

/* ---------------- PROFILE ---------------- */
async function profile(body) {
  const p = MW.profile;
  body.innerHTML = `<form class="settings-form" id="pf">
    <section class="card prof-card"><div class="prof-av">${avatar(p, 96)}<div class="row gap wrap"><button type="button" class="btn sm" id="avUp">${ic('image')} ${L('Change photo', 'ছবি বদলান')}</button>${p.avatar_url ? `<button type="button" class="btn sm ghost" id="avDel">${ic('trash')}</button>` : ''}</div></div>
      <div class="grid2">${fld(L('Full name', 'পূর্ণ নাম'), inp('full_name', p.full_name))}${fld(L('Mobile', 'মোবাইল'), inp('phone', p.phone, 'tel'))}
      ${fld(L('Designation', 'পদবী'), inp('designation', p.designation))}${fld(L('Email', 'ইমেইল'), inp('email', p.email, 'email', MW.mode === 'cloud' ? 'disabled' : ''))}</div></section>
    <section class="card"><h3>${ic('pen')} ${L('My signature', 'আমার স্বাক্ষর')}</h3><p class="muted small">${L('Upload a photo of your signature (white paper). It can be used in documents.', 'সাদা কাগজে স্বাক্ষরের ছবি আপলোড করুন। ডকুমেন্টে ব্যবহার করা যাবে।')}</p>
      <div class="row gap wrap">${p.signature_url ? `<img src="${esc(p.signature_url)}" class="thumb lg">` : ''}<button type="button" class="btn sm" id="sgUp">${ic('upload')} ${L('Upload signature', 'স্বাক্ষর আপলোড')}</button></div></section>
    ${MW.mode === 'cloud' ? `<section class="card"><h3>${ic('lock')} ${L('Change password', 'পাসওয়ার্ড বদলান')}</h3><div class="grid2">${fld(L('New password', 'নতুন পাসওয়ার্ড'), inp('pw1', '', 'password', 'autocomplete="new-password" minlength="6"'))}${fld(L('Confirm', 'আবার লিখুন'), inp('pw2', '', 'password', 'autocomplete="new-password"'))}</div><button type="button" class="btn sm" id="pwBtn">${L('Change password', 'পাসওয়ার্ড বদলান')}</button></section>` : ''}
    <div class="savebar"><button class="btn pri" type="submit">${ic('save')} ${L('Save profile', 'প্রোফাইল সেভ')}</button></div></form>`;
  const F = $('#pf', body);
  $('#avUp', body).onclick = async () => { const f = await pickFile(); if (!f) return; await withLoad(async () => { const url = await uploadImage(f, 'avatars', { max: 400, square: true, jpeg: true }); await saveProfile(Object.assign({}, MW.profile, { avatar_url: url })); toast(L('Photo updated', 'ছবি বদলানো হয়েছে'), 'ok'); profile(body); }, L('Uploading…', 'আপলোড হচ্ছে…')); };
  const ad = $('#avDel', body); if (ad) ad.onclick = async () => { await saveProfile(Object.assign({}, MW.profile, { avatar_url: '' })); profile(body); };
  $('#sgUp', body).onclick = async () => { const f = await pickFile(); if (!f) return; await withLoad(async () => { const url = await uploadImage(f, 'signatures', { max: 800 }); await saveProfile(Object.assign({}, MW.profile, { signature_url: url })); profile(body); }, L('Uploading…', 'আপলোড হচ্ছে…')); };
  const pw = $('#pwBtn', body); if (pw) pw.onclick = async () => { if (F.pw1.value.length < 6) return toast(L('At least 6 characters', 'কমপক্ষে ৬ অক্ষর'), 'er'); if (F.pw1.value !== F.pw2.value) return toast(L('Passwords do not match', 'পাসওয়ার্ড মেলেনি'), 'er'); await withLoad(async () => { await Auth.setPassword(F.pw1.value); F.pw1.value = F.pw2.value = ''; toast(L('Password changed', 'পাসওয়ার্ড বদলানো হয়েছে'), 'ok'); }); };
  F.onsubmit = async (e) => { e.preventDefault(); await withLoad(async () => { await saveProfile(Object.assign({}, MW.profile, { full_name: F.full_name.value.trim(), phone: F.phone.value.trim(), designation: F.designation.value.trim(), email: MW.mode === 'local' ? F.email.value.trim() : MW.profile.email })); toast(L('Profile saved', 'প্রোফাইল সেভ হয়েছে'), 'ok'); }); };
}

/* ---------------- APPEARANCE ---------------- */
const ACCENTS = ['#e5007d', '#db2777', '#e11d48', '#ea580c', '#d97706', '#16a34a', '#059669', '#0891b2', '#2563eb', '#4f46e5', '#7c3aed', '#475569'];
async function appearance(body) {
  const sys = MW.sys; const devTheme = LS.get('theme', null), devAcc = LS.get('accent', null), devFs = LS.get('fontScale', null), devDen = LS.get('density', null);
  const theme = devTheme || sys.theme, acc = devAcc || sys.accent, fs = devFs || sys.fontScale, den = devDen || sys.density;
  body.innerHTML = `<div class="settings-form">
    <section class="card"><h3>${ic('sun')} ${L('Theme', 'থিম')}</h3><div class="seg">${[['auto', L('Auto', 'অটো')], ['light', L('Light', 'লাইট')], ['dark', L('Dark', 'ডার্ক')]].map(x => `<button data-theme="${x[0]}" class="${theme === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div></section>
    <section class="card"><h3>${ic('palette')} ${L('Accent colour', 'মূল রং')}</h3><div class="swatches">${ACCENTS.map(c => `<button class="sw ${c === acc ? 'on' : ''}" data-acc="${c}" style="--c:${c}"></button>`).join('')}<label class="sw custom" title="Custom"><input type="color" id="accC" value="${esc(acc)}"></label></div></section>
    <section class="card"><h3>${ic('text')} ${L('Text size', 'লেখার সাইজ')}</h3><div class="row gap"><span class="small">A</span><input type="range" id="fsR" min="0.85" max="1.3" step="0.05" value="${fs}"><span style="font-size:1.3em">A</span><b id="fsV">${Math.round(fs * 100)}%</b></div></section>
    <section class="card"><h3>${ic('layers')} ${L('Density', 'ঘনত্ব')}</h3><div class="seg">${[['comfortable', L('Comfortable', 'আরামদায়ক')], ['compact', L('Compact', 'কমপ্যাক্ট')]].map(x => `<button data-den="${x[0]}" class="${den === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div></section>
    <section class="card"><h3>${ic('words')} ${L('Language', 'ভাষা')}</h3><div class="seg"><button data-lang="bn" class="${MW.lang === 'bn' ? 'on' : ''}">বাংলা</button><button data-lang="en" class="${MW.lang === 'en' ? 'on' : ''}">English</button></div></section>
    <p class="muted small">${L('These apply to this device.', 'এগুলো এই ডিভাইসে প্রযোজ্য।')} ${isAdmin() ? L('Use the button below to make them the default for everyone.', 'সবার জন্য ডিফল্ট করতে নিচের বাটন চাপুন।') : ''}</p>
    ${isAdmin() ? `<div class="savebar"><button class="btn" id="resetDev">${L('Use system default', 'সিস্টেম ডিফল্ট ব্যবহার')}</button><button class="btn pri" id="mkDef">${ic('users')} ${L('Make default for everyone', 'সবার জন্য ডিফল্ট করুন')}</button></div>` : ''}</div>`;
  const re = () => { applyTheme(); MW.renderShell(); appearance(body); };
  $$('[data-theme]', body).forEach(b => b.onclick = () => { LS.set('theme', b.dataset.theme); re(); });
  $$('[data-acc]', body).forEach(b => b.onclick = () => { LS.set('accent', b.dataset.acc); re(); });
  $('#accC', body).onchange = (e) => { LS.set('accent', e.target.value); re(); };
  $('#fsR', body).oninput = (e) => { LS.set('fontScale', +e.target.value); $('#fsV', body).textContent = Math.round(e.target.value * 100) + '%'; applyTheme(); };
  $$('[data-den]', body).forEach(b => b.onclick = () => { LS.set('density', b.dataset.den); re(); });
  $$('[data-lang]', body).forEach(b => b.onclick = async () => { setLang(b.dataset.lang); if (MW.mode === 'cloud') saveProfile(Object.assign({}, MW.profile, { prefs: Object.assign({}, MW.profile.prefs, { lang: b.dataset.lang }) })).catch(() => { }); MW.route(); });
  const md = $('#mkDef', body); if (md) md.onclick = async () => { await withLoad(() => saveSys({ theme: LS.get('theme', null) || sys.theme, accent: LS.get('accent', null) || sys.accent, fontScale: LS.get('fontScale', null) || sys.fontScale, density: LS.get('density', null) || sys.density })); };
  const rd = $('#resetDev', body); if (rd) rd.onclick = () => { ['theme', 'accent', 'fontScale', 'density'].forEach(k => LS.del(k)); re(); };
}

/* ---------------- BRANDING ---------------- */
async function branding(body) {
  const sys = MW.sys, c = sys.company;
  body.innerHTML = `<form class="settings-form" id="bf">
    <section class="card"><h3>${ic('grid')} ${L('App', 'অ্যাপ')}</h3><div class="grid2">${fld(L('App name', 'অ্যাপের নাম'), inp('appName', sys.appName))}${fld(L('Tagline', 'ট্যাগলাইন'), inp('tagline', sys.tagline))}
      <div class="span2">${`<label class="tog"><input type="checkbox" name="showGreeting" ${sys.showGreeting !== false ? 'checked' : ''}><span></span>${L('Show greeting card on home page', 'হোম পেজে শুভেচ্ছা কার্ড দেখান')}</label>`}</div></div></section>
    <section class="card"><h3>${ic('building')} ${L('Company', 'কোম্পানি')}</h3>
      <div class="row gap wrap logo-row"><div class="logo-prev">${c.logo ? `<img src="${esc(c.logo)}">` : ic('image')}</div><button type="button" class="btn sm" id="lgUp">${ic('upload')} ${L('Upload logo', 'লোগো আপলোড')}</button>${c.logo ? `<button type="button" class="btn sm ghost" id="lgDel">${ic('trash')}</button>` : ''}</div>
      <div class="grid2">${fld(L('Company name', 'কোম্পানির নাম'), inp('c_name', c.name))}${fld(L('Short name', 'সংক্ষিপ্ত নাম'), inp('c_short', c.short))}
      ${fld(L('Slogan', 'স্লোগান'), inp('c_slogan', c.slogan), 'span2')}${fld(L('Address', 'ঠিকানা'), inp('c_address', c.address), 'span2')}
      ${fld(L('Phone', 'ফোন'), inp('c_phone', c.phone))}${fld(L('Email', 'ইমেইল'), inp('c_email', c.email))}${fld(L('Website', 'ওয়েবসাইট'), inp('c_website', c.website), 'span2')}</div></section>
    <section class="card"><h3>${ic('text')} ${L('Document headers, numbering & signatures', 'ডকুমেন্টের হেডার, নম্বর ও স্বাক্ষর')}</h3><p class="muted small">${L('These are set inside the Documents app → Admin (header designer, letterhead pads, seals, signatories, numbering, VAT, margins).', 'এগুলো Documents অ্যাপ → অ্যাডমিন থেকে সেট হয় (হেডার ডিজাইনার, লেটারহেড প্যাড, সিল, স্বাক্ষরকারী, নম্বর, ভ্যাট, মার্জিন)।')}</p><a class="btn sm" href="./apps/documents/">${ic('edit')} ${L('Open Documents', 'Documents খুলুন')}</a></section>
    <section class="card"><h3>${ic('stamp')} ${L('Seals & stamps', 'সিল ও স্ট্যাম্প')}</h3><p class="muted small">${L('PNG with transparent background works best.', 'স্বচ্ছ ব্যাকগ্রাউন্ডের PNG সবচেয়ে ভালো।')}</p>
      <div class="media-list">${sys.seals.map((p, i) => `<div class="media seal"><img src="${esc(p.url)}"><input class="inp sm" data-seal="${i}" value="${esc(p.name || '')}" placeholder="${L('Name', 'নাম')}"><button type="button" class="ibtn sm" data-sealDel="${i}">${ic('trash')}</button></div>`).join('')}</div>
      <button type="button" class="btn sm" id="sealUp">${ic('upload')} ${L('Upload seal', 'সিল আপলোড')}</button></section>
    <section class="card"><h3>${ic('pen')} ${L('Default signatories', 'ডিফল্ট স্বাক্ষরকারী')}</h3>
      <div id="sigs">${sys.signatories.map((s, i) => sigRow(s, i)).join('')}</div><button type="button" class="btn sm" id="sigAdd">${ic('plus')} ${L('Add', 'যোগ')}</button></section>
    <div class="savebar"><button class="btn pri" type="submit">${ic('save')} ${L('Save', 'সেভ')}</button></div></form>`;
  const F = $('#bf', body);
  const S = { logo: c.logo, seals: clone(sys.seals) };
  const collect = () => {
    $$('[data-seal]', body).forEach(x => { S.seals[+x.dataset.seal].name = x.value; });
    const sigs = $$('.sigrow', body).map(r => ({ label: $('[data-s=label]', r).value, name: $('[data-s=name]', r).value, des: $('[data-s=des]', r).value, company: $('[data-s=company]', r).value, img: r.dataset.img || '' }));
    return { appName: F.appName.value.trim() || 'My Workspace', tagline: F.tagline.value, showGreeting: F.showGreeting.checked, company: { name: F.c_name.value, short: F.c_short.value, slogan: F.c_slogan.value, address: F.c_address.value, phone: F.c_phone.value, email: F.c_email.value, website: F.c_website.value, logo: S.logo }, seals: S.seals, signatories: sigs };
  };
  const saveNow = async (msg = true) => { const d = collect(); const cur = getSetting('system', {}); Object.assign(cur, d); await setSetting('system', cur); applyTheme(); MW.renderShell(); if (msg) toast(L('Saved', 'সেভ হয়েছে'), 'ok'); };
  $('#lgUp', body).onclick = async () => { const f = await pickFile(); if (!f) return; await withLoad(async () => { S.logo = await uploadImage(f, 'branding', { max: 600 }); await saveNow(false); branding(body); }, L('Uploading…', 'আপলোড হচ্ছে…')); };
  const ld = $('#lgDel', body); if (ld) ld.onclick = async () => { S.logo = ''; await saveNow(false); branding(body); };
  $('#sealUp', body).onclick = async () => { const f = await pickFile(); if (!f) return; await withLoad(async () => { const url = await uploadImage(f, 'seals', { max: 800 }); collect(); S.seals.push({ id: uid(), name: 'Seal ' + (S.seals.length + 1), url }); await saveNow(false); branding(body); }, L('Uploading…', 'আপলোড হচ্ছে…')); };
  $$('[data-sealDel]', body).forEach(b => b.onclick = async () => { if (!(await confirmBox(L('Remove this seal?', 'সিলটি সরাবেন?'), { danger: true }))) return; collect(); S.seals.splice(+b.dataset.sealdel, 1); await saveNow(false); branding(body); });
  $('#sigAdd', body).onclick = () => { $('#sigs', body).insertAdjacentHTML('beforeend', sigRow({ label: '', name: '', des: '', company: F.c_name.value }, $$('.sigrow', body).length)); bindSig(); };
  const bindSig = () => {
    $$('[data-sigDel]', body).forEach(b => b.onclick = () => b.closest('.sigrow').remove());
    $$('[data-sigImg]', body).forEach(b => b.onclick = async () => { const f = await pickFile(); if (!f) return; await withLoad(async () => { const url = await uploadImage(f, 'signatures', { max: 800 }); const r = b.closest('.sigrow'); r.dataset.img = url; const im = $('img', r); if (im) im.src = url; else b.insertAdjacentHTML('beforebegin', `<img class="thumb" src="${esc(url)}">`); }); });
  };
  bindSig();
  F.onsubmit = async (e) => { e.preventDefault(); await withLoad(() => saveNow()); };
}
function sigRow(s, i) { return `<div class="sigrow subcard" data-img="${esc(s.img || '')}"><div class="grid2">${fld(L('Heading', 'হেডিং'), `<input class="inp" data-s="label" value="${esc(s.label || '')}" placeholder="e.g. Signature">`)}${fld(L('Name', 'নাম'), `<input class="inp" data-s="name" value="${esc(s.name || '')}">`)}${fld(L('Designation', 'পদবী'), `<input class="inp" data-s="des" value="${esc(s.des || '')}">`)}${fld(L('Company', 'কোম্পানি'), `<input class="inp" data-s="company" value="${esc(s.company || '')}">`)}</div><div class="row gap">${s.img ? `<img class="thumb" src="${esc(s.img)}">` : ''}<button type="button" class="btn sm" data-sigImg="${i}">${ic('upload')} ${L('Signature image', 'স্বাক্ষরের ছবি')}</button><button type="button" class="btn sm ghost" data-sigDel="${i}">${ic('trash')}</button></div></div>`; }

/* ---------------- APPS ---------------- */
async function apps(body) {
  const list = MW.appList({ all: true });
  body.innerHTML = `<div class="settings-form"><section class="card"><h3>${ic('grid')} ${L('Apps on the home page', 'হোম পেজের অ্যাপ')}</h3><p class="muted small">${L('Show/hide, rename, change colour or icon, and reorder.', 'দেখান/লুকান, নাম বদলান, রং বা আইকন বদলান, ক্রম সাজান।')}</p>
    <div class="applist">${list.map((a, i) => `<div class="arow ${a.hidden ? 'off' : ''}" data-k="${esc(a.key)}">${MW.appIcon(a, 40)}<div class="ar-t"><b>${esc(a.name)}</b><small>${a.link ? esc(a.link) : esc(a.key)}</small></div>
      <button class="ibtn sm" data-mv="-1" ${i === 0 ? 'disabled' : ''}>${ic('up')}</button><button class="ibtn sm" data-mv="1" ${i === list.length - 1 ? 'disabled' : ''}>${ic('down')}</button>
      <button class="ibtn sm" data-ed>${ic('edit')}</button>${a.link ? '' : `<a class="ibtn sm" href="#/app/${a.key}/settings" title="${L('App settings', 'অ্যাপ সেটিংস')}">${ic('gear')}</a>`}<label class="tog sm"><input type="checkbox" data-vis ${a.hidden ? '' : 'checked'}><span></span></label></div>`).join('')}</div>
    <button class="btn sm" id="addLink">${ic('link')} ${L('Add a website link as an app', 'ওয়েবসাইটের লিংক অ্যাপ হিসেবে যোগ')}</button></section>
    <section class="card"><h3>${ic('info')} ${L('Adding new apps later', 'পরে নতুন অ্যাপ যোগ করা')}</h3><p class="muted small">${L('New built-in apps are added in assets/js/registry.js (see README). They appear here automatically.', 'নতুন অ্যাপ assets/js/registry.js এ যোগ করা হয় (README দেখুন)। যোগ করলে এখানে নিজে থেকেই দেখাবে।')}</p></section></div>`;
  const order = () => $$('.arow', body).map(r => r.dataset.k);
  const persist = async (mut) => {
    const sys = getSetting('system', {}); sys.apps = sys.apps || {}; sys.links = sys.links || clone(MW.sys.links || []);
    mut(sys); order().forEach((k, i) => { if (k.startsWith('link:')) { const l = sys.links.find(x => 'link:' + x.id === k); if (l) l.order = i; } else { sys.apps[k] = Object.assign({}, sys.apps[k], { order: i }); } });
    await setSetting('system', sys); MW.renderShell();
  };
  $$('[data-mv]', body).forEach(b => b.onclick = async () => { const r = b.closest('.arow'); const d = +b.dataset.mv; if (d < 0 && r.previousElementSibling) r.parentNode.insertBefore(r, r.previousElementSibling); if (d > 0 && r.nextElementSibling) r.parentNode.insertBefore(r.nextElementSibling, r); await withLoad(() => persist(() => { })); apps(body); });
  $$('[data-vis]', body).forEach(c => c.onchange = async () => { const k = c.closest('.arow').dataset.k; await withLoad(() => persist((sys) => { if (k.startsWith('link:')) { const l = sys.links.find(x => 'link:' + x.id === k); if (l) l.hidden = !c.checked; } else sys.apps[k] = Object.assign({}, sys.apps[k], { hidden: !c.checked }); })); c.closest('.arow').classList.toggle('off', !c.checked); });
  $$('[data-ed]', body).forEach(b => b.onclick = () => editApp(list.find(a => a.key === b.closest('.arow').dataset.k), persist, () => apps(body)));
  $('#addLink', body).onclick = () => editApp(null, persist, () => apps(body));
}
const ICONS = ['file', 'receipt', 'clipboard', 'briefcase', 'cash', 'ruler', 'chart', 'users', 'folder', 'table', 'layers', 'link', 'building', 'clock', 'bell', 'stamp'];
function editApp(a, persist, done) {
  const isLink = !a || a.link;
  const s = sheet({
    title: a ? a.name : L('Add link app', 'লিংক অ্যাপ যোগ'),
    body: `<div class="grid2">${fld(L('Name', 'নাম'), `<input class="inp" id="eaN" value="${esc(a ? a.name : '')}">`, 'span2')}
      ${isLink ? fld('URL', `<input class="inp" id="eaU" placeholder="https://…" value="${esc(a ? a.link : '')}">`, 'span2') : ''}
      ${fld(L('Colour', 'রং'), `<input type="color" class="inp color" id="eaC" value="${esc(a ? a.color : '#475569')}">`)}${fld(L('Emoji (optional)', 'ইমোজি (ঐচ্ছিক)'), `<input class="inp" id="eaE" maxlength="4" value="${esc(a ? a.emoji : '')}">`)}</div>
      <div class="iconpick">${ICONS.map(i => `<button class="ibtn ${a && a.icon === i ? 'on' : ''}" data-ic="${i}">${ic(i)}</button>`).join('')}</div>`,
    foot: `${a && a.link ? `<button class="btn danger ghost" id="eaDel">${ic('trash')}</button>` : ''}${a && !a.link ? `<button class="btn ghost" id="eaRst">${L('Reset', 'রিসেট')}</button>` : ''}<button class="btn pri" id="eaOk">${L('Save', 'সেভ')}</button>`
  });
  let icon = a ? a.icon : 'link';
  s.$$('[data-ic]').forEach(b => b.onclick = () => { icon = b.dataset.ic; s.$$('[data-ic]').forEach(x => x.classList.toggle('on', x === b)); });
  s.$('#eaOk').onclick = async () => {
    const name = s.$('#eaN').value.trim(), color = s.$('#eaC').value, emoji = s.$('#eaE').value.trim();
    if (isLink) { const url = s.$('#eaU').value.trim(); if (!/^https?:\/\//.test(url)) return toast('URL must start with https://', 'er'); if (!name) return toast(L('Name required', 'নাম দিন'), 'er');
      await withLoad(() => persist((sys) => { if (a) { const l = sys.links.find(x => 'link:' + x.id === a.key); Object.assign(l, { name, url, color, emoji, icon }); } else sys.links.push({ id: uid().slice(0, 8), name, url, color, emoji, icon, order: 999 }); }));
    } else await withLoad(() => persist((sys) => { sys.apps[a.key] = Object.assign({}, sys.apps[a.key], { name: name || undefined, color, emoji, icon }); }));
    s.close(); done();
  };
  const d = s.$('#eaDel'); if (d) d.onclick = async () => { await withLoad(() => persist((sys) => { sys.links = sys.links.filter(x => 'link:' + x.id !== a.key); })); s.close(); done(); };
  const r = s.$('#eaRst'); if (r) r.onclick = async () => { await withLoad(() => persist((sys) => { const o = sys.apps[a.key] || {}; sys.apps[a.key] = { hidden: o.hidden, order: o.order }; })); s.close(); done(); };
}

/* ---------------- FORMATS ---------------- */
async function formats(body) {
  const s = MW.sys;
  body.innerHTML = `<form class="settings-form" id="ff"><section class="card"><h3>${ic('cash')} ${L('Numbers & money', 'সংখ্যা ও টাকা')}</h3><div class="grid2">
    ${fld(L('Number grouping', 'সংখ্যার গ্রুপিং'), `<select class="inp" name="grouping"><option value="bd">1,00,000 (Lakh)</option><option value="intl">100,000</option></select>`)}
    ${fld(L('Currency word', 'মুদ্রার শব্দ'), inp('currency', s.currency))}${fld(L('Currency symbol', 'মুদ্রার চিহ্ন'), inp('currencySymbol', s.currencySymbol))}</div></section>
    <section class="card"><h3>${ic('clock')} ${L('Dates', 'তারিখ')}</h3>${fld(L('Date format', 'তারিখের ফরম্যাট'), `<select class="inp" name="dateFormat"><option value="dd.mm.yyyy">31.12.2026</option><option value="dd/mm/yyyy">31/12/2026</option><option value="yyyy-mm-dd">2026-12-31</option><option value="long">31 December 2026</option></select>`)}</section>
    <div class="savebar"><button class="btn pri" type="submit">${ic('save')} ${L('Save', 'সেভ')}</button></div></form>`;
  const F = $('#ff', body); F.grouping.value = s.grouping; F.dateFormat.value = s.dateFormat;
  F.onsubmit = async (e) => { e.preventDefault(); await withLoad(() => saveSys({ grouping: F.grouping.value, currency: F.currency.value, currencySymbol: F.currencySymbol.value, dateFormat: F.dateFormat.value })); };
}

/* ---------------- USERS ---------------- */
async function users(body) {
  if (MW.mode !== 'cloud') { body.innerHTML = `<div class="card"><p>${L('Users are available after connecting Supabase.', 'Supabase যুক্ত করলে ইউজার ম্যানেজ করা যাবে।')}</p><a class="btn pri" href="#/settings/connection">${L('Connect', 'যুক্ত করুন')}</a></div>`; return; }
  body.innerHTML = '<div class="skel"></div><div class="skel"></div>';
  if (!body._live) body._live = onData((ev) => { if (ev.type === 'profiles' && body.isConnected && body.querySelector('.ulist')) users(body); });
  const { data, error } = await MW.sb.from('mw_profiles').select('*').order('created_at');
  if (error) { body.innerHTML = `<div class="empty">${esc(errMsg(error))}</div>`; return; }
  const sys = MW.sys, allApps = MW.appList({ all: true });
  body.innerHTML = `<style>.urow{flex-wrap:wrap}.uapps{flex:1 1 100%;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;padding:6px 0 2px 52px}.uap{display:inline-flex;gap:6px;align-items:center;font-size:13px;cursor:pointer}.uap input{width:17px;height:17px;accent-color:var(--acc,#e5007d)}@media(max-width:600px){.uapps{padding-left:0}}</style><div class="settings-form"><section class="card"><h3>${ic('users')} ${L('Users', 'ইউজার')} (${data.length})</h3>
    <label class="tog"><input type="checkbox" id="reqAp" ${sys.requireApproval !== false ? 'checked' : ''}><span></span>${L('New accounts need admin approval', 'নতুন অ্যাকাউন্টে অ্যাডমিনের অনুমোদন লাগবে')}</label>
    <div class="ulist">${data.map(u => `<div class="urow" data-id="${u.id}">${avatar(u, 42)}<div class="ur-t"><b>${esc(u.full_name || '—')}</b><small>${esc([u.email, u.phone, u.designation].filter(Boolean).join(' · '))}</small></div>
      <span class="chip sm ${u.status === 'active' ? 'ok' : u.status === 'pending' ? 'warn' : ''}">${u.status === 'active' ? L('Active', 'সক্রিয়') : u.status === 'pending' ? L('Pending', 'অপেক্ষমাণ') : L('Disabled', 'বন্ধ')}</span>
      <span class="chip sm ${u.role === 'admin' ? 'info' : ''}">${u.role === 'admin' ? L('Super admin', 'সুপার অ্যাডমিন') : L('User', 'ইউজার')}</span>
      ${u.id !== MW.user.id ? `<button class="ibtn sm" data-um>${ic('more')}</button>` : `<small class="muted">${L('You', 'আপনি')}</small>`}
      <div class="uapps">${u.role === 'admin' ? `<small class="muted">${L('Super admin sees all apps and settings.', 'সুপার অ্যাডমিন সব অ্যাপ ও সেটিংস দেখে।')}</small>` :
        `<small class="muted">${L('Apps this user can open:', 'এই ইউজার যে অ্যাপ খুলতে পারবে:')}</small>${allApps.map(a => `<label class="uap"><input type="checkbox" data-uapp="${esc(a.key)}" ${(u.apps || []).includes(a.key) ? 'checked' : ''}><span>${esc(a.name)}</span></label>`).join('') || '—'}`}</div></div>`).join('')}</div></section>
    <p class="muted small">${L('New people sign up from the login page with “Create account”. Approve them here.', 'নতুনরা লগইন পেজের “নতুন অ্যাকাউন্ট” থেকে খুলবেন, এখান থেকে অনুমোদন দিন।')}</p></div>`;
  $('#reqAp', body).onchange = async (e) => { await withLoad(async () => { await saveSys({ requireApproval: e.target.checked }); const { error: er } = await MW.sb.rpc('mw_set_require_approval', { v: e.target.checked }); if (er) console.warn(er); }); };
  $$('[data-uapp]', body).forEach(c => c.onchange = async () => {
    const r = c.closest('.urow'), id = r.dataset.id;
    const apps = $$('[data-uapp]', r).filter(x => x.checked).map(x => x.dataset.uapp);
    await withLoad(async () => { const { error: er } = await MW.sb.from('mw_profiles').update({ apps }).eq('id', id); if (er) throw er; toast(L('Permission saved', 'অনুমতি সেভ হয়েছে'), 'ok'); });
  });
  $$('[data-um]', body).forEach(b => b.onclick = async () => {
    const u = data.find(x => x.id === b.closest('.urow').dataset.id);
    const v = await menu([
      u.status !== 'active' ? { icon: 'check', label: L('Approve / activate', 'অনুমোদন / সক্রিয়'), value: { status: 'active' } } : { icon: 'lock', label: L('Disable access', 'অ্যাক্সেস বন্ধ'), value: { status: 'disabled' } },
      u.role !== 'admin' ? { icon: 'users', label: L('Make super admin', 'সুপার অ্যাডমিন করুন'), value: { role: 'admin' } } : { icon: 'user', label: L('Make normal user', 'সাধারণ ইউজার করুন'), value: { role: 'member' } }
    ], u.full_name || u.email);
    if (!v) return;
    await withLoad(async () => { const { error: er } = await MW.sb.from('mw_profiles').update(v).eq('id', u.id); if (er) throw er; toast(L('Updated', 'আপডেট হয়েছে'), 'ok'); users(body); });
  });
}

/* ---------------- DATA ---------------- */
async function data(body) {
  const localCount = (LS.get('db_records', []) || []).length;
  body.innerHTML = `<div class="settings-form">
    <section class="card"><h3>${ic('download')} ${L('Backup', 'ব্যাকআপ')}</h3><p class="muted small">${L('Download everything (all apps + settings) as one JSON file. Keep it safe.', 'সব অ্যাপের সব ডাটা + সেটিংস একটা JSON ফাইলে ডাউনলোড করুন। নিরাপদে রাখুন।')}</p>
      <div class="row gap wrap"><button class="btn pri" id="bkDl">${ic('download')} ${L('Download backup', 'ব্যাকআপ ডাউনলোড')}</button><button class="btn" id="bkUp">${ic('upload')} ${L('Restore from file', 'ফাইল থেকে রিস্টোর')}</button></div></section>
    ${MW.mode === 'cloud' && localCount ? `<section class="card"><h3>${ic('cloud')} ${L('Local data found', 'লোকাল ডাটা পাওয়া গেছে')}</h3><p class="muted small">${localCount} ${L('records were created in local mode on this browser. Upload them to Supabase?', 'টি রেকর্ড এই ব্রাউজারে লোকাল মোডে তৈরি হয়েছিল। Supabase এ পাঠাবেন?')}</p><button class="btn pri" id="upLocal">${ic('upload')} ${L('Upload to Supabase', 'Supabase এ পাঠান')}</button></section>` : ''}
    <section class="card"><h3>${ic('clock')} ${L('Activity log', 'অ্যাক্টিভিটি লগ')}</h3><div id="actl" class="actl"><div class="skel"></div></div></section>
    <section class="card"><h3>${ic('refresh')} ${L('This device', 'এই ডিভাইস')}</h3><button class="btn" id="clrC">${L('Clear cached data & reload', 'ক্যাশ মুছে রিলোড')}</button></section></div>`;
  $('#bkDl', body).onclick = () => withLoad(async () => {
    const rows = await DB.dumpAll(); let settings = {};
    if (MW.mode === 'cloud') { const { data: s, error } = await MW.sb.from('mw_settings').select('key,data'); if (error) throw error; s.forEach(r => settings[r.key] = r.data); } else settings = LS.get('db_settings', {});
    download('my-workspace-backup-' + today() + '.json', JSON.stringify({ app: 'my-workspace', version: 1, at: new Date().toISOString(), records: rows, settings }, null, 1));
    toast(rows.length + ' ' + L('records backed up', 'টি রেকর্ড ব্যাকআপ হয়েছে'), 'ok');
  }, L('Preparing…', 'তৈরি হচ্ছে…'));
  $('#bkUp', body).onclick = async () => {
    const f = await pickFile('.json,application/json'); if (!f) return;
    let j; try { j = JSON.parse(await f.text()); } catch (e) { return toast(L('Not a valid backup file', 'সঠিক ব্যাকআপ ফাইল নয়'), 'er'); }
    if (j.app !== 'my-workspace' || !Array.isArray(j.records)) return toast(L('Not a My Workspace backup', 'এটা My Workspace এর ব্যাকআপ নয়'), 'er');
    if (!(await confirmBox(L(`Restore ${j.records.length} records? Existing items with the same ID will be overwritten.`, `${j.records.length}টি রেকর্ড রিস্টোর করবেন? একই আইডির আগের ডাটা বদলে যাবে।`)))) return;
    await withLoad(async () => { const n = await DB.restoreAll(j.records); for (const k of Object.keys(j.settings || {})) await setSetting(k, j.settings[k]); toast(n + ' ' + L('records restored', 'টি রেকর্ড রিস্টোর হয়েছে'), 'ok'); setTimeout(() => location.reload(), 900); }, L('Restoring…', 'রিস্টোর হচ্ছে…'));
  };
  const ul = $('#upLocal', body); if (ul) ul.onclick = () => withLoad(async () => { const rows = LS.get('db_records', []).map(r => Object.assign({}, r, { created_by: MW.user.id, updated_by: MW.user.id })); await DB.restoreAll(rows); const st = LS.get('db_settings', {}); for (const k of Object.keys(st)) if (!getSetting(k, null) || !Object.keys(getSetting(k, {})).length) await setSetting(k, st[k]); LS.set('db_records_uploaded', LS.get('db_records', [])); LS.del('db_records'); toast(L('Uploaded', 'পাঠানো হয়েছে'), 'ok'); data(body); }, L('Uploading…', 'পাঠানো হচ্ছে…'));
  $('#clrC', body).onclick = () => { DB.clearCache(); LS.del('cache_settings'); location.reload(); };
  try {
    const a = await activity(150);
    const names = {}; MW.appList({ all: true }).forEach(x => names[x.key] = x.name);
    $('#actl', body).innerHTML = a.length ? a.map(x => `<div class="arow2"><span class="dot ${x.action}"></span><div><b>${esc(x.user_name || '')}</b> ${x.action === 'insert' ? L('created', 'তৈরি করেছেন') : x.action === 'delete' ? L('deleted', 'মুছেছেন') : L('updated', 'আপডেট করেছেন')} <i>${esc(x.title || '')}</i><small>${esc(names[x.app] || x.app)} · ${fmtTime(x.at)}</small></div></div>`).join('') : `<p class="muted">${L('No activity yet', 'এখনো কোনো অ্যাক্টিভিটি নেই')}</p>`;
  } catch (e) { $('#actl', body).innerHTML = `<p class="muted">${esc(errMsg(e))}</p>`; }
}

/* ---------------- CONNECTION ---------------- */
async function connection(body) {
  const c = connConfig();
  body.innerHTML = `<div class="settings-form"><section class="card"><h3>${ic('cloud')} Supabase</h3>
    <div class="kv"><span>${L('Mode', 'মোড')}</span><b>${MW.mode === 'cloud' ? L('Cloud (Supabase)', 'ক্লাউড (Supabase)') : L('Local (this browser only)', 'লোকাল (শুধু এই ব্রাউজার)')}</b></div>
    <div class="kv"><span>Project URL</span><b class="mono small">${esc(c.url || '—')}</b></div>
    <div class="kv"><span>${L('Key source', 'কী কোথা থেকে')}</span><b>${c.override ? L('Saved in this browser', 'এই ব্রাউজারে সেভ') : c.fromFile ? 'assets/config.js' : '—'}</b></div>
    <div class="row gap wrap mt"><button class="btn pri" id="cEdit">${ic('edit')} ${L('Change connection', 'সংযোগ বদলান')}</button>${MW.mode === 'cloud' ? `<button class="btn" id="cTest">${ic('wifi')} ${L('Test', 'পরীক্ষা')}</button>` : ''}</div><p id="cRes" class="small"></p></section>
    <section class="card"><h3>${ic('info')} ${L('How to connect', 'কীভাবে যুক্ত করবেন')}</h3><ol class="steps">
      <li>${L('Create a project at supabase.com.', 'supabase.com এ নতুন প্রজেক্ট খুলুন।')}</li>
      <li>${L('SQL Editor → New query → paste the whole file supabase/schema.sql → Run.', 'SQL Editor → New query → supabase/schema.sql ফাইলের সবটুকু পেস্ট → Run।')}</li>
      <li>${L('Project Settings → API: copy Project URL and Publishable key.', 'Project Settings → API থেকে Project URL আর Publishable key কপি করুন।')}</li>
      <li>${L('Put them in assets/config.js (for everyone) or press “Change connection” (this browser).', 'assets/config.js এ বসান (সবার জন্য) অথবা “সংযোগ বদলান” চাপুন (শুধু এই ব্রাউজার)।')}</li>
      <li>${L('Create your account — the first account becomes Admin automatically.', 'নিজের অ্যাকাউন্ট খুলুন — প্রথম অ্যাকাউন্ট নিজে থেকেই অ্যাডমিন হবে।')}</li></ol></section></div>`;
  $('#cEdit', body).onclick = () => MW.connSheet();
  const t = $('#cTest', body); if (t) t.onclick = async () => { const r = $('#cRes', body); r.textContent = '…'; const t0 = performance.now(); const { error } = await MW.sb.from('mw_settings').select('key').limit(1); r.className = 'small ' + (error ? 'c-red' : 'c-green'); r.textContent = error ? errMsg(error) : L('Connected ✓', 'সংযুক্ত ✓') + ' (' + Math.round(performance.now() - t0) + ' ms)'; };
}

/* ---------------- ABOUT ---------------- */
async function about(body) {
  body.innerHTML = `<div class="settings-form"><section class="card about"><img src="./assets/img/icon-192.png" width="64" height="64" alt=""><div><h3>${esc(MW.sys.appName || 'My Workspace')}</h3><p class="muted">${L('Version', 'ভার্সন')} ${esc(window.MW_VERSION || '1')}</p></div></section>
    <section class="card"><h3>${ic('info')} ${L('Tips', 'টিপস')}</h3><ul class="steps">
      <li>${L('Install on your phone: open the site in Chrome → menu → “Add to Home screen” (iPhone: Safari → Share → Add to Home Screen).', 'ফোনে ইনস্টল: Chrome এ সাইট খুলে মেনু → “Add to Home screen” (iPhone: Safari → Share → Add to Home Screen)।')}</li>
      <li>${L('Works offline: changes made without internet are saved and synced automatically when you are back online.', 'ইন্টারনেট ছাড়াও চলে: অফলাইনের পরিবর্তন সেভ থাকে, নেট এলে নিজে থেকে সিঙ্ক হয়।')}</li>
      <li>${L('In documents: tap any part of the preview to jump to its editor. Ctrl+S saves, Ctrl+P prints.', 'ডকুমেন্টে: প্রিভিউর যেকোনো অংশে ট্যাপ করলে তার এডিটর খোলে। Ctrl+S সেভ, Ctrl+P প্রিন্ট।')}</li>
      <li>${L('Table formulas: =D2*E2, =SUM(F2:F9), =F10*15%.', 'টেবিলের ফর্মুলা: =D2*E2, =SUM(F2:F9), =F10*15%।')}</li></ul></section></div>`;
}
