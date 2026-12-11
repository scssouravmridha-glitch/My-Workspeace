/* =====================================================================
 *  অ্যাপের ভেতরের অংশ (Registry) — সব একটাই অ্যাপ: My Workspace
 *  নতুন অ্যাপ যোগ করতে: এখানে একটা লাইন যোগ করুন + assets/js/apps/<module>.js বানান।
 *  module ফাইল থেকে export করতে হবে: mount(el, ctx)
 *  ডাটাবেসে নতুন টেবিল লাগে না — সব অ্যাপ mw_records টেবিল ব্যবহার করে (app = key)।
 * ===================================================================== */
export const APPS = [
  // হোম পেজের অ্যাপ (হোম পেজ নিজে পড়ে assets/apps.js থেকে; এখানে শুধু সেটিংস → অ্যাপ এর জন্য)
  { key: 'mydoc', href: './apps/documents/', icon: 'file', color: '#e91e63', en: 'My Doc', bn: 'My Doc', den: 'Applications, letters, CV and everyday documents', dbn: 'দরখাস্ত, অ্যাপ্লিকেশন, চিঠি, সিভি ও প্রতিদিনের ডকুমেন্ট' },
  { key: 'hisab', href: './apps/hisab/', icon: 'cash', color: '#059669', en: 'My Account', bn: 'মাই অ্যাকাউন্ট', den: 'Separate ledgers for office, family and trips — see who owes whom', dbn: 'অফিস, বাড়ি, পিকনিক — আলাদা আলাদা খাতায় হিসাব, কে কত পাবে' },
  { key: 'image', href: './apps/image/', icon: 'image', color: '#7c3aed', en: 'Photo Maker', bn: 'ফটো মেকার', den: 'Passport photos, enhance, upscale to 16K, remove background, text, resize to KB/MB', dbn: 'পাসপোর্ট ছবি, ইনহ্যান্স, ১৬K আপস্কেল, ব্যাকগ্রাউন্ড রিমুভ, লেখা, KB/MB-তে সাইজ' },
  { key: 'calc', href: './apps/calculator/', icon: 'chart', color: '#0ea5e9', en: 'Calculator', bn: 'ক্যালকুলেটর', den: 'Scientific & general calculator, converter, graph, finance tools — works offline', dbn: 'সায়েন্টিফিক ও সাধারণ ক্যালকুলেটর, কনভার্টার, গ্রাফ, হিসাব — অফলাইনে চলে' },
  { key: 'notes', href: './apps/notes/', icon: 'file', color: '#f59e0b', en: 'My Note', bn: 'মাই নোট', den: 'Folders, colours, checklists, tables, PIN lock — works offline', dbn: 'ফোল্ডার, রঙ, চেকলিস্ট, টেবিল, পিন-লক — অফলাইনে চলে' }
];
export const appByKey = (k) => APPS.find(a => a.key === k);
