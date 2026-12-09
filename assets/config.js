/* =====================================================================
 *  My Workspace — Supabase সংযোগ
 *  Supabase Dashboard → Project Settings → API থেকে দুটি মান এখানে বসান:
 *    SUPABASE_URL      = Project URL  (যেমন https://abcd1234.supabase.co)
 *    SUPABASE_KEY      = Publishable key (sb_publishable_...) অথবা anon public key
 *  ফাঁকা রাখলে অ্যাপ "লোকাল মোডে" চলে (ডাটা শুধু এই ব্রাউজারে থাকে)।
 *  ফাইল না বদলেও অ্যাপের ভেতরে: সেটিংস → সংযোগ (Supabase) থেকে বসানো যায়।
 *  ⚠️ service_role / secret key কখনো এখানে লিখবেন না।
 * ===================================================================== */
window.MW_CONFIG = {
  SUPABASE_URL: 'https://mbaaeznjfqoligwmwscz.supabase.co',
  SUPABASE_KEY: 'sb_publishable_VeLU7epP5tGvm-kLV6bi9w_M2ksH4ZS',
  APP_NAME: 'My Workspace',
  TIMEZONE: 'Asia/Dhaka'
};
