/* =====================================================================
 *  অ্যাপের ভেতরের অংশ (Registry) — সব একটাই অ্যাপ: My Workspace
 *  নতুন অ্যাপ যোগ করতে: এখানে একটা লাইন যোগ করুন + assets/js/apps/<module>.js বানান।
 *  module ফাইল থেকে export করতে হবে: mount(el, ctx)
 *  ডাটাবেসে নতুন টেবিল লাগে না — সব অ্যাপ mw_records টেবিল ব্যবহার করে (app = key)।
 * ===================================================================== */
export const APPS = [
  // href = আলাদা পেজ (নিজের এডিটর), module = এই অ্যাপের ভেতরের অংশ
  { key: 'documents', href: './documents/', icon: 'file', color: '#e5007d', en: 'Documents', bn: 'ডকুমেন্ট', den: 'Quotation, work order, bill, measurement, letter, CV — every tool in one editor', dbn: 'কোটেশন, ওয়ার্ক অর্ডার, বিল, মেজারমেন্ট, চিঠি, সিভি — সব টুল এক এডিটরে' },
  { key: 'projects', module: 'projects', icon: 'briefcase', color: '#059669', en: 'Projects & Accounts', bn: 'প্রজেক্ট ও হিসাব', den: 'Expenses, bills, collections, due & profit', dbn: 'খরচ, বিল, কালেকশন, বাকি ও লাভ' }
];
export const appByKey = (k) => APPS.find(a => a.key === k);
