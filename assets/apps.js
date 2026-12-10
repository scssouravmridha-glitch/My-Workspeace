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
    name: 'My Image',
    name_bn: 'মাই ইমেজ',
    path: 'apps/image/',
    icon: '🖼️',
    color: '#7c3aed',
    desc: 'Crop, enhance, upscale up to 16K, remove background, resize and save',
    desc_bn: 'ক্রপ, ইনহ্যান্স, ১৬K পর্যন্ত আপস্কেল, ব্যাকগ্রাউন্ড রিমুভ, রিসাইজ ও সেভ'
  }
];
