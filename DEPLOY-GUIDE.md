# My Workspace — ডিপ্লয়মেন্ট গাইড (একটাই গাইড)

এই গাইডে তিনটা অংশ:
**ক) Supabase** — ডাটাবেস, লগইন আর ইমেইল (SMTP)। একবারই করবেন।
**খ) GitHub Pages** এ চালানো।
**গ) Netlify** তে চালানো।

> 📌 **SMTP একবারই বসাতে হয়, Supabase এ।** ইমেইল কোড পাঠায় Supabase, ওয়েবসাইট না।
> তাই GitHub Pages আর Netlify দুই জায়গাতেই SMTP একই থাকে।
> আলাদা শুধু একটা জিনিস: Supabase এ **সাইটের ঠিকানা (Site URL)**। খ আর গ অংশে সেটা দেখানো আছে।

লগইন শুধু **ইমেইল** দিয়ে:
- অ্যাকাউন্ট খুলুন → ইমেইলে কোড আসবে → কোড দিন।
- লগইন করুন পাসওয়ার্ড দিয়ে, অথবা ইমেইলে আসা কোড দিয়ে।
- পাসওয়ার্ড ভুলে গেলে ইমেইলে কোড আসবে।
- প্রথম অ্যাকাউন্টটা **Super admin** হয়। সে অন্যদের **Super admin** বা **User** বানাতে পারে।

---

## ক) Supabase — একবারই

### ১. প্রজেক্ট খোলা
1. [supabase.com](https://supabase.com) এ ঢুকে **New project** চাপুন।
2. নাম দিন `my-workspace`। Region বাছুন **Singapore**। তারপর **Create**।

### ২. ডাটাবেস (schema)
1. বাম পাশে **SQL Editor → New query** খুলুন।
2. প্রজেক্টের `supabase/schema.sql` ফাইলের **সবটুকু** কপি করে পেস্ট করুন। তারপর **Run**।
3. *Success* দেখালে কাজ হয়ে গেছে। পরে আবার Run করলেও ডাটা মুছবে না, তাই নতুন ভার্সন এলে আবার Run করবেন।

### ৩. চাবি বসানো
1. **Project Settings → API Keys** থেকে দুটো জিনিস কপি করুন:
   - **Project URL**
   - **Publishable key** (`sb_publishable_…`)
2. `assets/config.js` ফাইলে বসান:
   ```js
   SUPABASE_URL: 'https://xxxx.supabase.co',
   SUPABASE_KEY: 'sb_publishable_xxxx',
   ```
⚠️ **secret / service_role key কোনো ফাইলে লিখবেন না।**

### ৪. ইমেইল লগইন চালু
**Authentication → Sign In / Providers → Email** এ যান:
- **Enable Email provider** চালু করুন।
- **Confirm email** চালু করুন।
- **Email OTP Length** দিন `6`।

### ৫. SMTP (নিজের ইমেইল দিয়ে কোড পাঠানো)
প্রথমে একটা SMTP বাছুন। সবচেয়ে সহজ **Gmail**:

| সার্ভিস | Host | Port | Username | Password |
|---|---|---|---|---|
| Gmail | `smtp.gmail.com` | `465` | আপনার Gmail | **App Password** |
| Brevo (ফ্রি, দিনে ৩০০) | `smtp-relay.brevo.com` | `587` | Brevo এর SMTP login | Brevo এর SMTP key |

**Gmail এর App Password বানানো:**
1. Google Account → **Security** → **2-Step Verification** চালু করুন।
2. **App passwords** এ নাম দিন `Supabase` → **Create**।
3. যে ১৬ অক্ষরের পাসওয়ার্ড আসবে সেটা কপি করুন।

**Supabase এ বসানো:**
1. **Authentication → Emails → SMTP Settings** খুলে **Enable Custom SMTP** চালু করুন।
2. **Sender email** দিন আপনার Gmail। **Sender name** দিন `My Workspace`।
3. **Host, Port, Username, Password** উপরের টেবিল থেকে দিন। তারপর **Save**।
4. **Authentication → Rate Limits** এ ইমেইলের লিমিট ঘণ্টায় `30`–`100` করুন।

⚠️ SMTP পাসওয়ার্ড **শুধু Supabase এ** থাকবে, কোনো ফাইলে বা GitHub এ না।

### ৬. ইমেইলে কোড দেখানো (জরুরি)
**Authentication → Emails → Templates** খুলুন। নিচের তিনটা টেমপ্লেটের Body তে এই লাইনটা রাখুন। `{{ .Token }}` ই হলো কোড।
```html
<h2>My Workspace</h2><p>আপনার কোড:</p><p style="font-size:30px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
```
- **Confirm signup** এর Subject দিন `যাচাইয়ের কোড: {{ .Token }}`
- **Magic Link** এর Subject দিন `লগইন কোড: {{ .Token }}`
- **Reset Password** এর Subject দিন `পাসওয়ার্ড রিসেট কোড: {{ .Token }}`

### ৭. পরীক্ষা
1. সাইট খুলে **নতুন অ্যাকাউন্ট** খুলুন। ইমেইলে কোড আসবে (স্প্যাম ফোল্ডারও দেখুন)।
2. কোড না এলে **Logs → Auth** এ এরর দেখুন। সাধারণ কারণগুলো:
   - Gmail এ সাধারণ পাসওয়ার্ড দেওয়া হয়েছে, App Password না।
   - পোর্ট ভুল: `465` কাজ না করলে `587` দিন।

---

## খ) GitHub Pages এ চালানো

1. GitHub এ নতুন repo খুলুন (যেমন `my-workspace`)।
   - ফ্রি অ্যাকাউন্টে Pages চলে শুধু **Public** repo তে।
   - ফাইলে গোপন কিছু নেই; ডাটা লগইন ছাড়া কেউ দেখতে পায় না।
2. **Add file → Upload files** চাপুন। `My Workspace` ফোল্ডারের **ভেতরের সব ফাইল ও ফোল্ডার** টেনে দিন, তারপর **Commit**।
3. Repo → **Settings → Pages** এ যান:
   - **Source** দিন `Deploy from a branch`।
   - **Branch** দিন `main`, ফোল্ডার `/ (root)`। তারপর **Save**।
4. ১–২ মিনিট পরে সাইট চালু হবে: `https://আপনার-নাম.github.io/my-workspace/`
5. **Supabase → Authentication → URL Configuration** এ:
   - **Site URL** দিন `https://আপনার-নাম.github.io/my-workspace/`
   - **Redirect URLs** এ একই ঠিকানা যোগ করুন।

**আপডেট দিতে:** বদলানো ফাইলগুলো আবার **Upload files** দিয়ে দিন। ১–২ মিনিটে সাইট আপডেট হয়ে যাবে `schema.sql` বদলালে Supabase এ আবার Run করুন। ব্রাউজারে একবার **Ctrl+Shift+R** দিন।

---

## গ) Netlify তে চালানো

1. [app.netlify.com](https://app.netlify.com) এ **Add new site** চাপুন। দুটো উপায় আছে:
   - **সবচেয়ে সহজ:** *Deploy manually* বাছুন, তারপর `My Workspace` ফোল্ডারটা টেনে ছেড়ে দিন। যখন দেবেন শুধু তখনই ডিপ্লয় হবে, তাই ক্রেডিট বাঁচে।
   - **GitHub থেকে:** *Import from Git* দিয়ে repo বাছুন। Build command **ফাঁকা** রাখুন, Publish directory দিন `.`। (প্রতিবার GitHub এ আপডেট দিলে নিজে থেকে ডিপ্লয় হবে।)
2. সাইটের ঠিকানা আসবে, যেমন `https://my-workspace.netlify.app`। চাইলে **Site configuration → Change site name** থেকে নাম বদলান।
3. **Supabase → Authentication → URL Configuration** এ:
   - **Site URL** দিন `https://my-workspace.netlify.app`
   - **Redirect URLs** এ এটা যোগ করুন। GitHub Pages এর ঠিকানাও রেখে দিতে পারেন, তাহলে দুটোই চলবে।

**SMTP বদলানোর দরকার নেই**, কারণ সেটা Supabase এ আগেই বসানো।

---

## ফোল্ডারে কী আছে

| ফাইল / ফোল্ডার | কাজ |
|---|---|
| `index.html` | **My Workspace হোম পেজ**: লগইন, অ্যাকাউন্ট খোলা, অ্যাপের টাইল |
| `assets/apps.js` | হোমের অ্যাপের তালিকা। এখানে নাম বদলানো (যেমন My Doc) বা নতুন অ্যাপ যোগ করা যায় |
| `apps/` | **সব অ্যাপ এখানে, প্রতিটা আলাদা ফোল্ডারে** (বিস্তারিত `apps/README.md`) |
| `apps/documents/` | **My Doc**: দরখাস্ত, অ্যাপ্লিকেশন, চিঠি, সিভি, সব লেখার টুলসহ |
| `apps/hisab/` | **মাই অ্যাকাউন্ট** (পুরনো নাম হিসাব): আলাদা আলাদা খাতা, কে কত পাবে। একটাই ফাইল (`index.html`) |
| `supabase/hisab.sql` | মাই অ্যাকাউন্ট অ্যাপের গোপনীয়তা। Supabase এ একবার Run করুন, তাহলে হিসাব শুধু নিজে দেখবেন |
| `app.html` | সেটিংস: প্রোফাইল, ইউজার ও অনুমতি (কোন ইউজার কোন অ্যাপ দেখবে), অ্যাপ/লিংক, ডাটাবেস সংযোগ। সাধারণ ইউজার শুধু নিজের প্রোফাইল দেখে |
| `assets/config.js` | Supabase এর URL ও publishable key |
| `supabase/schema.sql` | ডাটাবেস (Run করার জন্য) |

**নতুন অ্যাপ যোগ করা:**
- লিংক হিসেবে: **সেটিংস → অ্যাপ / লিংক** থেকে। হোম পেজে যোগ করার বাটন নেই।
- নিজের অ্যাপ: `apps/` এর ভেতরে অ্যাপের ফোল্ডার রাখুন (যেমন `apps/my-app/`) আর `assets/apps.js` এ এক লাইন যোগ করুন।
