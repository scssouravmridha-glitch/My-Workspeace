/* =====================================================================
 *  My Workspace — হোম পেজের অ্যাপের তালিকা
 *  নাম বদলাতে: name / name_bn বদলান। নতুন অ্যাপ যোগ করতে: নিচে আরেকটা { ... } যোগ করুন
 *  (path = অ্যাপের ফোল্ডার, যেমন 'apps/my-app/'; বাইরের লিংক হলে 'https://...')।
 *  অ্যাপের ভেতর থেকেও (হোম → ＋ অ্যাপ / লিংক যোগ) লিংক যোগ করা যায়।
 * ===================================================================== */
window.MW_APPS = [
  {
    key: 'mydoc',
    name: 'My Doc',
    name_bn: 'My Doc',
    path: 'apps/documents/',
    icon: '📝',
    color: '#e91e63',
    desc: 'Applications, letters, CV and everyday documents',
    desc_bn: 'দরখাস্ত, অ্যাপ্লিকেশন, চিঠি, সিভি ও প্রতিদিনের ডকুমেন্ট'
  },
  {
    key: 'hisab',
    name: 'My Account',
    name_bn: 'মাই অ্যাকাউন্ট',
    path: 'apps/hisab/',
    icon: '💰',
    color: '#059669',
    desc: 'Separate ledgers for office, family and trips — see who owes whom',
    desc_bn: 'অফিস, বাড়ি, পিকনিক — আলাদা আলাদা খাতায় হিসাব, কে কত পাবে'
  },
  {
    key: 'image',
    name: 'Photo Maker',
    name_bn: 'ফটো মেকার',
    path: 'apps/image/',
    icon: '📸',
    color: '#7c3aed',
    desc: 'Passport photos, enhance, upscale to 16K, remove background, text, resize to KB/MB',
    desc_bn: 'পাসপোর্ট ছবি, ইনহ্যান্স, ১৬K আপস্কেল, ব্যাকগ্রাউন্ড রিমুভ, লেখা, KB/MB-তে সাইজ'
  },
  {
    key: 'calc',
    name: 'Calculator',
    name_bn: 'ক্যালকুলেটর',
    path: 'apps/calculator/',
    icon: '🧮',
    color: '#0ea5e9',
    desc: 'Scientific & general calculator, converter, graph, finance tools — works offline',
    desc_bn: 'সায়েন্টিফিক ও সাধারণ ক্যালকুলেটর, কনভার্টার, গ্রাফ, হিসাব — অফলাইনে চলে'
  },
  {
    key: 'notes',
    name: 'My Note',
    name_bn: 'মাই নোট',
    path: 'apps/notes/',
    icon: '📒',
    color: '#f59e0b',
    desc: 'Folders, colours, checklists, tables, PIN lock, templates — works offline',
    desc_bn: 'ফোল্ডার, রঙ, চেকলিস্ট, টেবিল, পিন-লক, টেমপ্লেট — অফলাইনে চলে'
  }
];
