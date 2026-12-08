# My Workspace

একটা ওয়েব অ্যাপের ভেতরে সব অ্যাপ। মোবাইল আর ডেস্কটপ দুই জায়গাতেই ভালোভাবে চলে, ফোনে অ্যাপের মতো ইনস্টল করা যায় (PWA), আর ইন্টারনেট ছাড়াও কাজ করা যায়।
ডাটাবেস হিসেবে **Supabase** ব্যবহার হয়। ওয়েবসাইট শুধু সাধারণ ফাইল, কোনো build লাগে না, তাই **GitHub Pages** আর **Netlify** দুই জায়গাতেই রাখা যায়।

> 🚀 **ডিপ্লয়ের সংক্ষিপ্ত গাইড:** এখন GitHub Pages এ, পরে Netlify তে — দেখুন **`DEPLOY-GUIDE.md`**।

## কী কী আছে — একটাই অ্যাপ

কোটেশন, ওয়ার্ক অর্ডার, ওয়ার্কস্পেস (চিঠি/সাধারণ), বিল ও মেজারমেন্ট — সব টুল **একটা অ্যাপের ভেতরে**। নতুন ডকুমেন্ট খোলার সময় শুধু টাইপ বাছাই করবেন:

| টাইপ | নম্বর (ডিফল্ট) | বিশেষ |
|---|---|---|
| **কোটেশন** | `SCSQ202612-001` | টেবিল, ভ্যাট/এআইটি/ডিসকাউন্ট, কথায় টাকা, শর্তাবলী |
| **ওয়ার্ক অর্ডার** | `SCSWO No:2026-12-001` | ওয়ার্ক অর্ডার জমার ডকুমেন্ট |
| **বিল** | `SCSB202612-001` | প্রজেক্টের সাথে যুক্ত, Prepared/Checked/Approved স্বাক্ষর |
| **মেজারমেন্ট** | `SCSM202612-001` | No × দৈর্ঘ্য × প্রস্থ × উচ্চতা = পরিমাণ |
| **চিঠি / সাধারণ** | `SCSW202612-001` | চিঠি, নোটিশ, যেকোনো ডকুমেন্ট |

- **হেডার:** ডিফল্টভাবে কোনো হেডার নেই। ডকুমেন্টে “হেডার নিন” চাপলে প্রথমবার একটা **খালি হেডার** আসে, নিজে ডিজাইন করবেন (লোগো, নাম, স্লোগান, ঠিকানা, রং, লাইন, ফুটার) — অথবা ব্যানারের ছবি বা পুরো পেজ প্যাডের ছবি। একাধিক হেডার রাখা যায়, একটা ডিফল্ট; ডকুমেন্টে যেকোনোটা বাছা যায়। (ডকুমেন্ট → ⋮ → হেডার)
- **উপরে ডানে ⚙️** = গুরুত্বপূর্ণ সেটিংস (ডকুমেন্টের ভেতরে: টাইপ, হেডার, মার্জিন, ফন্ট; বাইরে: ভাষা, ডার্ক মোড, রং, হেডার, কোম্পানি, প্রোফাইল)। **⋮** = বাড়তি অপশন (PDF, শেয়ার, কপি, অন্য টাইপে কপি, টেমপ্লেট, ব্যাকআপ, ইউজার, সংযোগ…)।
- **প্রজেক্ট ও হিসাব:** লেবার, সাবকন্ট্রাক্টর, কেমিক্যাল, TA/DA, পরিবহন, বিল, কালেকশন, বাকি ও লাভ, ড্যাশবোর্ড; প্রজেক্টের ভেতর থেকে বিল/মেজারমেন্ট তৈরি।
- ডকুমেন্টে: প্রিন্ট, PDF ডাউনলোড, PDF শেয়ার (WhatsApp/ইমেইল), ফাইনাল করে লক, ডুপ্লিকেট, টেমপ্লেট, ফোল্ডার (কোম্পানি → প্রজেক্ট), খোঁজা ও ফিল্টার, কোটেশন থেকে বিল বানানো, এক্সেল থেকে সারি পেস্ট, আনডু/রিডু।
- **সিস্টেম সেটিংস:** প্রোফাইল ছবি, থিম, রং, ভাষা, কোম্পানি ও লোগো, সিল, স্বাক্ষরকারী, বাড়তি লিংক, ইউজার অনুমোদন, ব্যাকআপ/রিস্টোর, Supabase সংযোগ।

## A থেকে Z — পুরো সেটআপ (একবারই করতে হবে)

মোট ৫টা ধাপ: **(১) Supabase ডাটাবেস → (২) config.js এ চাবি বসানো → (৩) GitHub এ আপলোড → (৪) Netlify যুক্ত করা → (৫) Supabase এ দুই ঠিকানা বসিয়ে প্রথম অ্যাকাউন্ট খোলা।** এরপর থেকে শুধু GitHub এ ফাইল বদলালেই GitHub Pages আর Netlify দুটোই নিজে থেকে আপডেট হবে।

### ধাপ ১ — Supabase ডাটাবেস (একবার)

1. [supabase.com](https://supabase.com) এ লগইন → **New project** → নাম দিন (যেমন `my-workspace`), একটা ডাটাবেস পাসওয়ার্ড দিন, Region = **Singapore** (বাংলাদেশের কাছে) → **Create**। ১–২ মিনিট অপেক্ষা করুন।
2. বাম পাশে **SQL Editor → New query** → এই প্রজেক্টের `supabase/schema.sql` ফাইলটা Notepad এ খুলে **সবটুকু কপি** করে পেস্ট করুন → **Run**। নিচে *Success* দেখাবে।
   - এতে তৈরি হয়: ডাটার টেবিল, ইউজার/রোল, নিরাপত্তার নিয়ম (RLS), ছবির স্টোরেজ, আর **রিয়েল-টাইম**।
   - পরে আবার Run করলেও আগের ডাটা মুছবে না।
3. **Project Settings → API Keys** (বা **Data API**) থেকে কপি করুন:
   - **Project URL** — যেমন `https://abcd1234.supabase.co`
   - **Publishable key** — `sb_publishable_...` (পুরনো প্রজেক্টে নাম *anon public*)
   - ⚠️ **secret / service_role key কখনো কপি করে কোথাও বসাবেন না।**
4. রিয়েল-টাইম চালু আছে কিনা দেখুন: **Database → Publications → supabase_realtime** এ `mw_records`, `mw_settings`, `mw_profiles` তিনটা টিক দেওয়া থাকবে (SQL নিজেই দেয়)।

### ধাপ ২ — config.js এ চাবি বসানো

`assets/config.js` ফাইলটা Notepad/VS Code এ খুলে দুই লাইন বদলান:
```js
SUPABASE_URL: 'https://abcd1234.supabase.co',
SUPABASE_KEY: 'sb_publishable_xxxxxxxx',
```
সেভ করুন। (Publishable key ওয়েবসাইটে রাখা নিরাপদ — আসল সুরক্ষা ডাটাবেসের RLS নিয়মে।)

### ধাপ ৩ — GitHub এ আপলোড ও GitHub Pages

1. [github.com](https://github.com) → **New repository** → নাম `my-workspace` → **Public** (ফ্রি GitHub Pages এর জন্য) → **Create**।
2. **uploading an existing file** লিংকে চাপুন → `My Workspace` ফোল্ডারের **ভেতরের সব ফাইল ও ফোল্ডার** টেনে ছেড়ে দিন (ফোল্ডারটা নিজে না, তার ভেতরের জিনিসগুলো) → **Commit changes**।
   - `.nojekyll` ফাইলটাও যেন যায় (Windows এ দেখা না গেলে: File Explorer → View → Show → Hidden items)।
3. Repo → **Settings → Pages** → **Source = Deploy from a branch** → Branch = **main**, Folder = **/ (root)** → **Save**।
4. ১–২ মিনিট পর ঠিকানা দেখাবে: `https://<আপনার-username>.github.io/my-workspace/`। এখানেই অ্যাপ চলবে।
   - এই পদ্ধতিতে কোনো আলাদা workflow ফাইল লাগে না। প্রতিবার repo তে ফাইল বদলালে নিজে থেকেই সাইট আপডেট হয়।
   - (ঐচ্ছিক) GitHub Actions দিয়ে করতে চাইলে: repo তে **Add file → Create new file** → নাম লিখুন `.github/workflows/pages.yml` → `deploy/github-pages.yml` ফাইলের লেখা পেস্ট করুন → Commit, তারপর Settings → Pages → Source = **GitHub Actions**।

### ধাপ ৪ — Netlify (একই GitHub repo থেকে)

1. [netlify.com](https://app.netlify.com) এ **GitHub দিয়ে লগইন** → **Add new site → Import an existing project → GitHub** → `my-workspace` repo বাছুন।
2. Build command **ফাঁকা**, Publish directory **`.`** (এগুলো `netlify.toml` এ দেওয়া আছে) → **Deploy**।
3. ঠিকানা হবে `https://<নাম>.netlify.app` (Site configuration → Change site name দিয়ে নাম বদলানো যায়)।
4. এখন থেকে GitHub এ যেকোনো ফাইল বদলালে **GitHub Pages আর Netlify দুটোই নিজে থেকে আপডেট** হবে। দুই সাইট একই Supabase ব্যবহার করে, তাই ডাটা একই।

### প্রাইভেট GitHub repo হলে (কোড কেউ দেখতে পাবে না)

repo **Private** রাখলে নিচের যেকোনো একটা পথ বেছে নিন:

| পথ | GitHub প্ল্যান | কী করবেন |
|---|---|---|
| **A. GitHub Actions → Netlify** (সুপারিশ) | ফ্রি প্ল্যানেই চলে | `deploy/netlify-deploy.yml` |
| **B. Netlify নিজে repo পড়ে** | ফ্রি | ধাপ ৪ এর মতো Netlify → Import from GitHub → প্রাইভেট repo বাছুন (Netlify কে repo পড়ার অনুমতি দিন)। কোনো workflow লাগে না |
| **C. GitHub Pages** | **Pro / Team (পেইড)** লাগবে | `deploy/github-pages.yml` |

**পথ A — ধাপে ধাপে** (workflow টা এখন শুধু হাতে চালানো যায় — Actions → Run workflow; অটো চালাতে ফাইলের `push` লাইন দুটোর `#` মুছুন):
1. GitHub এ repo খুলুন **Private** হিসেবে, ফাইলগুলো আপলোড করুন (ধাপ ৩ এর ১–২)।
2. Netlify → **Add new site → Deploy manually** → এই ফোল্ডারটা একবার টেনে ছেড়ে দিন (শুধু সাইট তৈরির জন্য)। *(পথ A ব্যবহার করলে Netlify কে GitHub repo র সাথে যুক্ত করবেন না, নইলে দুইবার ডিপ্লয় হবে।)*
3. **Site ID** কপি করুন: Netlify → সাইট → **Site configuration → Site details → Site ID**।
4. **Token** বানান: Netlify → ডান উপরে প্রোফাইল → **User settings → Applications → Personal access tokens → New access token** → কপি করুন (একবারই দেখায়)।
5. GitHub repo → **Settings → Secrets and variables → Actions → New repository secret** → দুটো secret দিন:
   - `NETLIFY_AUTH_TOKEN` = ধাপ ৪ এর token
   - `NETLIFY_SITE_ID` = ধাপ ৩ এর Site ID
6. repo তে **Add file → Create new file** → নাম লিখুন `.github/workflows/netlify.yml` → `deploy/netlify-deploy.yml` ফাইলের পুরো লেখা পেস্ট → **Commit changes**।
   (অথবা কম্পিউটারে `My Workspace` এর ভেতরে `.github\workflows` ফোল্ডার বানিয়ে ফাইলটা কপি করে `netlify.yml` নাম দিন, তারপর GitHub Desktop দিয়ে push করুন।)
7. repo → **Actions** ট্যাবে “Deploy to Netlify” চলবে, সবুজ ✓ হলে সাইট লাইভ। এরপর `main` এ যেকোনো পরিবর্তন করলেই নিজে থেকে আপডেট হবে। হাতে চালাতে: Actions → Deploy to Netlify → **Run workflow**।

**পথ C (GitHub Pages, পেইড প্ল্যান):** `.github/workflows/pages.yml` নামে `deploy/github-pages.yml` এর লেখা দিয়ে ফাইল বানান → Settings → Pages → Source = **GitHub Actions**। মনে রাখবেন, repo প্রাইভেট হলেও Pages এর সাইটটা সবাই খুলতে পারে, তবে লগইন ছাড়া কোনো ডাটা দেখা যায় না।

> ⚠️ Netlify token আর Supabase এর secret key কখনো কোনো ফাইলে লিখবেন না — শুধু GitHub **Secrets** এ। `assets/config.js` এর Publishable key ফাইলে রাখা নিরাপদ।

### ধাপ ৫ — লগইনের ঠিকানা বসানো ও প্রথম অ্যাকাউন্ট (সুপার অ্যাডমিন)

1. Supabase → **Authentication → URL Configuration**:
   - **Site URL** = আপনার প্রধান ঠিকানা, যেমন `https://my-workspace.netlify.app`
   - **Redirect URLs** → **Add URL** দিয়ে দুটোই দিন:
     - `https://my-workspace.netlify.app/**`
     - `https://<username>.github.io/my-workspace/**`
2. **ইমেইল কোড ও নিজের SMTP:** অ্যাকাউন্ট যাচাই, কোড দিয়ে লগইন আর পাসওয়ার্ড রিসেটের কোড যায় ইমেইলে। নিজের SMTP (Gmail/Brevo/Zoho/নিজের ডোমেইন) বসানো আর ইমেইলের টেমপ্লেটে কোড বসানোর পুরো নিয়ম: **`supabase/EMAIL-SMTP-SETUP.md`**। (এটা না করলে Supabase এর নিজের মেইল ঘণ্টায় অল্প কয়েকটা পাঠায় আর কোডের বদলে শুধু লিংক যায়।)
3. (ঐচ্ছিক) ইমেইল যাচাই ছাড়াই সাথে সাথে ঢুকতে চাইলে: **Authentication → Sign In / Providers → Email → Confirm email** বন্ধ করুন। চালু রাখলে অ্যাকাউন্ট খোলার পর ইমেইলে আসা লিংকে ক্লিক করতে হবে।
4. যেকোনো একটা সাইট খুলুন → **নতুন অ্যাকাউন্ট** → নাম, ইমেইল, পাসওয়ার্ড দিন → তৈরি করুন → লগইন করুন।
   - **প্রথম যে অ্যাকাউন্ট খোলা হবে, সেটাই নিজে থেকে সুপার অ্যাডমিন** — সব কিছু করতে পারবেন।

### অ্যাকাউন্ট ও পারমিশন (সুপার অ্যাডমিন / ইউজার)

| রোল | কী করতে পারে |
|---|---|
| **সুপার অ্যাডমিন** | সব কাজ + সিস্টেম সেটিংস (কোম্পানি, ব্র্যান্ডিং, ইউজার, ব্যাকআপ, সংযোগ), ইউজার অনুমোদন, যেকোনো ইউজারকে সুপার অ্যাডমিন বা সাধারণ ইউজার বানানো, অ্যাক্সেস বন্ধ করা, ফাইনাল ডকুমেন্ট আনলক/মোছা |
| **ইউজার** | ডকুমেন্ট, প্রজেক্ট, হেডার ও ডকুমেন্ট সেটিংস নিয়ে কাজ; নিজের প্রোফাইল। সিস্টেম সেটিংস ও ইউজার ম্যানেজ করতে পারে না |

- নতুন কেউ লগইন পেজের **নতুন অ্যাকাউন্ট** থেকে খুলবে → তার অ্যাকাউন্ট **অপেক্ষমাণ** থাকবে।
- আপনি (সুপার অ্যাডমিন) **⋮ → ইউজার ও অনুমোদন** (বা সেটিংস → ইউজার) → তার পাশে ⋮ → **অনুমোদন / সক্রিয়**, **সুপার অ্যাডমিন করুন** বা **সাধারণ ইউজার করুন**, দরকারে **অ্যাক্সেস বন্ধ**।
- অনুমোদন দিলে তার স্ক্রিনে রিফ্রেশ ছাড়াই অ্যাপ খুলে যাবে। রোল বদলালে তার অ্যাপও সাথে সাথে বদলে যাবে।
- অনুমোদনের নিয়ম না চাইলে: সেটিংস → ইউজার → “নতুন অ্যাকাউন্টে অনুমোদন লাগবে” বন্ধ করুন।
- নিরাপত্তা: অন্তত একজন সক্রিয় সুপার অ্যাডমিন সবসময় থাকবে — শেষ সুপার অ্যাডমিনকে সাধারণ ইউজার বা বন্ধ করা যায় না। এই নিয়ম ডাটাবেসেই বসানো, তাই কেউ ঘুরিয়ে বদলাতে পারবে না।

### রিয়েল-টাইম (রিফ্রেশ ছাড়াই সব ডিভাইসে আপডেট)

- কোনো ডিভাইসে ডকুমেন্ট, প্রজেক্ট, হিসাব, হেডার, সেটিংস বা ইউজারের রোল বদলালে — যত ডিভাইসে অ্যাপ খোলা আছে (একই অ্যাকাউন্ট হোক বা অন্য অ্যাকাউন্ট), সবগুলোতে সাথে সাথে দেখা যাবে।
- কেউ একটা ডকুমেন্ট এডিট করছে আর অন্য ডিভাইসে সেটা খোলা থাকলে, সেখানে সেভ না-করা বদল না থাকলে লেখা নিজে থেকে বদলে যায়।
- ইন্টারনেট চলে গেলে কাজ থামে না: বদলগুলো জমা থাকে (টপ বারে ⟳ সংখ্যা), নেট ফিরলে নিজে থেকে যায় এবং অন্য ডিভাইসে পৌঁছে যায়।

> Supabase সংযোগ না দিলে অ্যাপ **লোকাল মোডে** চলে: অ্যাকাউন্ট/রিয়েল-টাইম থাকে না, ডাটা শুধু সেই ব্রাউজারে থাকে। পরে Supabase যুক্ত করলে **সেটিংস → ব্যাকআপ ও ডাটা → Upload to Supabase** দিয়ে লোকাল ডাটা পাঠানো যায়। `config.js` না বদলেও লগইন পেজের **সংযোগ** বাটন থেকে URL/key বসানো যায় (শুধু সেই ব্রাউজারে)।

## ফোনে ইনস্টল (PWA)

- **Android:** Chrome এ সাইট খুলুন → মেনু (⋮) → **Add to Home screen / Install app**।
- **iPhone:** Safari তে খুলুন → Share → **Add to Home Screen**।
- একবার খুললে অফলাইনেও খোলে।

## সমস্যা হলে

| সমস্যা | সমাধান |
|---|---|
| লগইন পেজে “লোকাল মোড” দেখায় | `assets/config.js` এ URL/key বসানো হয়নি, বা পুরনো ফাইল ক্যাশে আছে — ব্রাউজারে Ctrl+Shift+R |
| ইমেইলের লিংকে ক্লিক করলে ভুল সাইটে যায় | ধাপ ৫ এর Site URL / Redirect URLs ঠিক করুন |
| অ্যাকাউন্ট খোলার পর “অনুমোদনের অপেক্ষায়” | সুপার অ্যাডমিন সেটিংস → ইউজার থেকে অনুমোদন দেবেন |
| অন্য ডিভাইসে সাথে সাথে আপডেট আসে না | ধাপ ১.৪ — Publications এ তিনটা টেবিল টিক আছে কিনা দেখুন; `schema.sql` আবার Run করলেও ঠিক হয় |
| GitHub Pages এ সাদা পেজ | `.nojekyll` আপলোড হয়েছে কিনা, আর Pages এর Folder `/ (root)` কিনা দেখুন |

## নতুন ভার্সন আপলোড করলে

`index.html` আর `sw.js` এ ভার্সন নম্বর (যেমন `1.1.1`) বাড়িয়ে দিন, তাহলে সবার ফোন/কম্পিউটারে নতুন ফাইল আসবে।

## পরে নতুন অ্যাপ যোগ করা

1. `assets/js/registry.js` এ একটা লাইন যোগ করুন, যেমন:
   ```js
   { key: 'expense', module: 'expense', icon: 'cash', color: '#16a34a', en: 'Daily Expense', bn: 'দৈনিক খরচ', den: '…', dbn: '…' }
   ```
2. `assets/js/apps/expense.js` বানান, যেখান থেকে `export async function mount(el, ctx) { … }`।
   ডাটা রাখতে: `DB.list('expense')`, `DB.save({ app: 'expense', kind: 'entry', … , data: { … } })`, `DB.remove(id)`। নতুন টেবিল বা SQL লাগে না।
   অ্যাপের সেটিংস: `getSetting('app:expense', {…})` / `setSetting('app:expense', {…})`।
3. নতুন ডকুমেন্ট টাইপ (কোটেশনের মতো) লাগলে আলাদা অ্যাপ লাগবে না — `assets/js/apps/docs.js` এর `DTYPES` এ একটা লাইন যোগ করুন (আর `main.js` এর `DT_RAW` এ)।

## ফাইলের কাঠামো

```
index.html                 ← অ্যাপ (সব পেজ # দিয়ে চলে, তাই GitHub Pages/Netlify দুটোতেই কাজ করে)
manifest.webmanifest, sw.js← PWA (ইনস্টল ও অফলাইন)
404.html, .nojekyll        ← GitHub Pages
netlify.toml               ← Netlify
deploy/netlify-deploy.yml  ← প্রাইভেট repo → Netlify অটো ডিপ্লয় (GitHub Actions)
deploy/github-pages.yml    ← GitHub Actions → GitHub Pages
assets/config.js           ← Supabase URL ও Publishable key
assets/css/app.css         ← ডিজাইন
assets/js/core.js          ← ডাটা (Supabase/লোকাল/অফলাইন), লগইন, সেটিংস, UI
assets/js/main.js          ← হোম পেজ, নেভিগেশন, লগইন পেজ
assets/js/registry.js      ← অ্যাপের তালিকা
assets/js/lib.js           ← কথায় টাকা, টেবিল ফর্মুলা
assets/js/apps/docs.js     ← একটাই ডকুমেন্ট অ্যাপ (সব টাইপ + হেডার ডিজাইনার)
assets/js/apps/projects.js ← প্রজেক্ট ও হিসাব
assets/js/apps/settings.js ← সিস্টেম সেটিংস
assets/vendor/             ← Supabase, PDF লাইব্রেরি (অফলাইনেও কাজ করে)
supabase/schema.sql        ← পুরো ডাটাবেস
supabase/EMAIL-SMTP-SETUP.md ← নিজের SMTP ও ইমেইল কোডের সেটআপ
```
