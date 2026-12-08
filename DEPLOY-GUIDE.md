# ডিপ্লয় গাইড — এখন GitHub Pages, পরে Netlify

**পরিকল্পনা:** অ্যাপ তৈরির সময় (ঘন ঘন আপডেট) → **GitHub Pages** (ফ্রি, যতবার খুশি আপডেট)।
সব ঠিক হয়ে গেলে → **Netlify** তে পাকাপাকি। Netlify এখন কোথাও যুক্ত নেই, তাই কোনো ক্রেডিট খরচ হবে না।

> Supabase (ডাটাবেস, লগইন) দুই জায়গায় একই — Netlify তে গেলে কোনো ডাটা সরাতে হবে না।

---

## পর্ব ১ — এখন: GitHub Pages (কোনো workflow লাগে না)

⚠️ ফ্রি GitHub এ Pages শুধু **Public** repo তে চলে (Private repo র জন্য Pro প্ল্যান লাগে)।
Public হলেও ভয় নেই: কোডে কোনো গোপন চাবি নেই (`config.js` এর Publishable key প্রকাশ্য রাখার জন্যই বানানো), আর **লগইন ছাড়া কেউ কোনো ডাটা দেখতে পারবে না** — ডাটাবেসের RLS নিয়ম পাহারা দেয়।

1. **config.js** — `assets/config.js` এ Supabase এর URL আর Publishable key বসান (README ধাপ ১–২)।
2. **Repo খুলুন** — github.com → **New repository** → নাম `my-workspace` → **Public** → Create।
3. **ফাইল আপলোড** — *uploading an existing file* → `My Workspace` ফোল্ডারের **ভেতরের সব কিছু** টেনে ছেড়ে দিন → **Commit changes**।
   `.nojekyll` ফাইলটাও যেন যায় (Windows: File Explorer → View → Show → Hidden items)।
4. **Pages চালু** — Repo → **Settings → Pages** → Source = **Deploy from a branch** → Branch = **main**, Folder = **/ (root)** → **Save**।
5. ১–২ মিনিট পর ঠিকানা: `https://<username>.github.io/my-workspace/`
6. **Supabase এ ঠিকানা বসান** — Authentication → URL Configuration:
   - Site URL = `https://<username>.github.io/my-workspace/`
   - Redirect URLs = `https://<username>.github.io/my-workspace/**`
7. সাইট খুলে **নতুন অ্যাকাউন্ট** খুলুন → প্রথম অ্যাকাউন্টই **সুপার অ্যাডমিন**।

### পরে আপডেট করার নিয়ম (যতবার খুশি)
1. ল্যাপটপে বদলানো ফাইলগুলো GitHub এ আবার আপলোড করুন (Add file → Upload files → একই জায়গায় টেনে দিন → Commit)। একই নামের ফাইল নিজে থেকে বদলে যায়।
2. `index.html` আর `sw.js` এ ভার্সন নম্বর বাড়ান (যেমন `1.1.1` → `1.1.2`) — তাহলে সবার ফোন/কম্পিউটারে নতুন ফাইল আসবে।
3. ১–২ মিনিট পর সাইট আপডেট হয়ে যায় (Repo → **Actions** ট্যাবে *pages build and deployment* সবুজ ✓ হলে)।

> সহজ করতে চাইলে **GitHub Desktop** ব্যবহার করুন: একবার repo টা ল্যাপটপের `My Workspace` ফোল্ডারে যুক্ত করলে, পরে শুধু **Commit → Push** চাপলেই আপডেট।

---

## পর্ব ২ — পরে: পাকাপাকি Netlify তে যাওয়া

দুটো উপায়, যেকোনো একটা:

### উপায় ক — Netlify নিজে GitHub থেকে নেবে (সবচেয়ে সহজ)
1. Netlify → **Add new site → Import an existing project → GitHub** → `my-workspace` repo বাছুন (Private repo ও চলে)।
2. Build command **ফাঁকা**, Publish directory **`.`** (এগুলো `netlify.toml` এ দেওয়া) → **Deploy**।
3. এরপর প্রতিবার GitHub এ push করলে Netlify নিজে থেকে আপডেট হবে (প্রতিটা ডিপ্লয়ে ক্রেডিট লাগে)।

### উপায় খ — GitHub Actions দিয়ে, শুধু যখন চাইবেন তখন ডিপ্লয়
`deploy/netlify-deploy.yml` এখন **শুধু হাতে চালানোর** মতো সেট করা — নিজে থেকে কখনো চলবে না, তাই ক্রেডিট বাঁচে।
1. Netlify → **Add new site → Deploy manually** → ফোল্ডারটা একবার টেনে দিন (সাইট তৈরির জন্য)।
2. Site ID (Site configuration → Site details) আর Personal access token (User settings → Applications) কপি করুন।
3. GitHub repo → **Settings → Secrets and variables → Actions** → `NETLIFY_AUTH_TOKEN` আর `NETLIFY_SITE_ID` দিন।
4. repo তে **Add file → Create new file** → নাম `.github/workflows/netlify.yml` → `deploy/netlify-deploy.yml` এর লেখা পেস্ট → Commit।
5. ডিপ্লয় করতে: **Actions → Deploy to Netlify → Run workflow**।
6. প্রতিবার push এ অটো ডিপ্লয় চাইলে: ফাইলে `# push:` আর `#   branches: [main]` লাইনের সামনের `#` মুছে দিন।

### Netlify তে যাওয়ার পর
- Supabase → Authentication → URL Configuration → Site URL = Netlify ঠিকানা, Redirect URLs এ Netlify ঠিকানা যোগ করুন (`https://<নাম>.netlify.app/**`)।
- GitHub Pages বন্ধ করতে চাইলে: Repo → Settings → Pages → **Unpublish site**। তারপর repo চাইলে **Private** করে দিতে পারেন (Settings → General → Danger Zone → Change visibility)।
- ব্যবহারকারীরা ফোনে আগের ঠিকানায় অ্যাপ ইনস্টল করে থাকলে নতুন ঠিকানা থেকে আবার ইনস্টল করতে হবে।

---

## কোন ফাইল কিসের জন্য

| ফাইল | কাজ |
|---|---|
| `.nojekyll`, `404.html` | GitHub Pages ঠিকমতো চলার জন্য |
| `netlify.toml` | Netlify সেটিং (build লাগে না) |
| `deploy/netlify-deploy.yml` | পরে Netlify তে ডিপ্লয়ের workflow (এখন বন্ধ/হাতে চালানো) |
| `deploy/github-pages.yml` | শুধু Private repo + GitHub Pro হলে লাগবে; সাধারণভাবে দরকার নেই |
| `assets/config.js` | Supabase URL + Publishable key |
| `supabase/schema.sql` | ডাটাবেস (Supabase SQL Editor এ একবার Run) |
| `supabase/EMAIL-SMTP-SETUP.md` | ইমেইল কোড ও নিজের SMTP |
