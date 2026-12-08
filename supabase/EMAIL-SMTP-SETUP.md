# ইমেইল কোড (OTP) ও নিজের SMTP — সেটআপ গাইড

My Workspace এ এখন ইমেইলে কোড আসে:
- **নতুন অ্যাকাউন্ট খুললে** → ইমেইলে যাচাইয়ের কোড → কোড দিলেই ঢুকে যাবে।
- **লগইন পেজ → “ইমেইলে কোড নিয়ে লগইন”** → পাসওয়ার্ড ছাড়াই কোড দিয়ে লগইন।
- **পাসওয়ার্ড ভুলে গেলে** → ইমেইলে কোড → কোড + নতুন পাসওয়ার্ড দিন।

ইমেইলগুলো যাবে **আপনার নিজের SMTP** দিয়ে, Supabase এর সেটিং থেকে।
⚠️ SMTP এর পাসওয়ার্ড **কোনো প্রজেক্ট ফাইলে লিখবেন না** — শুধু Supabase ড্যাশবোর্ডে বসাবেন। (ফাইলে লিখলে GitHub এ সবাই দেখতে পাবে।)

---

## ধাপ ১ — SMTP সার্ভিস বাছাই ও তথ্য নেওয়া

যেকোনো একটা ব্যবহার করতে পারেন:

| সার্ভিস | Host | Port | Username | Password |
|---|---|---|---|---|
| **Gmail / Google Workspace** | `smtp.gmail.com` | `465` | আপনার পুরো Gmail | **App Password** (নিচে দেখুন) — সাধারণ পাসওয়ার্ড না |
| **Brevo (Sendinblue)** — ফ্রি দিনে ৩০০ | `smtp-relay.brevo.com` | `587` | Brevo এর SMTP login | Brevo → SMTP & API → SMTP key |
| **Zoho Mail** | `smtp.zoho.com` | `465` | আপনার Zoho ইমেইল | Zoho App Password |
| **নিজের ডোমেইন (cPanel / হোস্টিং)** | `mail.আপনার-ডোমেইন.com` | `465` | `noreply@আপনার-ডোমেইন.com` | ঐ মেইলবক্সের পাসওয়ার্ড |
| Resend / SendGrid / Mailgun / Amazon SES | তাদের ড্যাশবোর্ডে দেওয়া | 465/587 | তাদের দেওয়া | তাদের দেওয়া API/SMTP key |

**Gmail App Password বানানো:** Google Account → Security → **2-Step Verification চালু** → তারপর Security → **App passwords** → নাম দিন “Supabase” → Create → ১৬ অক্ষরের পাসওয়ার্ডটা কপি করুন।

> ভালো ডেলিভারির জন্য নিজের ডোমেইনের ইমেইল (যেমন `noreply@scs.com.bd`) আর সেই ডোমেইনে SPF/DKIM রেকর্ড দেওয়া সবচেয়ে ভালো। Brevo/Resend তাদের ড্যাশবোর্ডে কোন DNS রেকর্ড দিতে হবে দেখিয়ে দেয়।

## ধাপ ২ — Supabase এ SMTP বসানো

Supabase → আপনার প্রজেক্ট → **Authentication → Emails → SMTP Settings** (কোথাও নাম *Project Settings → Authentication → SMTP Settings*):

1. **Enable Custom SMTP** চালু করুন।
2. পূরণ করুন:
   - **Sender email** = যে ঠিকানা থেকে যাবে (যেমন `noreply@আপনার-ডোমেইন.com` বা Gmail)
   - **Sender name** = `My Workspace` (বা কোম্পানির নাম)
   - **Host**, **Port**, **Username**, **Password** = ধাপ ১ এর টেবিল থেকে
   - **Minimum interval** = 30 (সেকেন্ড)
3. **Save**।
4. **Authentication → Rate Limits** → *Rate limit for sending emails* বাড়িয়ে দিন (যেমন ঘণ্টায় 100)। কাস্টম SMTP ছাড়া Supabase ঘণ্টায় মাত্র কয়েকটা ইমেইল পাঠায়।

## ধাপ ৩ — ইমেইলের লেখায় কোড বসানো (জরুরি)

Supabase → **Authentication → Emails → Templates**। নিচের তিনটা টেমপ্লেটে লেখা বদলান। **`{{ .Token }}` থাকতেই হবে** — ওটাই কোড।

### Confirm signup (নতুন অ্যাকাউন্ট)
Subject: `আপনার যাচাইয়ের কোড: {{ .Token }}`
```html
<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px">
  <h2 style="margin:0 0 8px">My Workspace</h2>
  <p>আপনার অ্যাকাউন্ট যাচাইয়ের কোড:</p>
  <p style="font-size:32px;font-weight:bold;letter-spacing:8px;margin:16px 0">{{ .Token }}</p>
  <p>অ্যাপে এই কোডটা দিন। অথবা <a href="{{ .ConfirmationURL }}">এখানে ক্লিক করুন</a>।</p>
  <p style="color:#888;font-size:12px">আপনি অ্যাকাউন্ট না খুলে থাকলে এই ইমেইল উপেক্ষা করুন।</p>
</div>
```

### Magic Link (কোড দিয়ে লগইন)
Subject: `লগইন কোড: {{ .Token }}`
```html
<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px">
  <h2 style="margin:0 0 8px">My Workspace</h2>
  <p>আপনার লগইন কোড:</p>
  <p style="font-size:32px;font-weight:bold;letter-spacing:8px;margin:16px 0">{{ .Token }}</p>
  <p>কোডটা কিছুক্ষণ পর মেয়াদ শেষ হয়ে যাবে। কাউকে এই কোড দেবেন না।</p>
</div>
```

### Reset Password (পাসওয়ার্ড ভুলে গেলে)
Subject: `পাসওয়ার্ড রিসেট কোড: {{ .Token }}`
```html
<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px">
  <h2 style="margin:0 0 8px">My Workspace</h2>
  <p>পাসওয়ার্ড রিসেটের কোড:</p>
  <p style="font-size:32px;font-weight:bold;letter-spacing:8px;margin:16px 0">{{ .Token }}</p>
  <p>অ্যাপে কোড আর নতুন পাসওয়ার্ড দিন। অথবা <a href="{{ .ConfirmationURL }}">এখানে ক্লিক করুন</a>।</p>
</div>
```

## ধাপ ৪ — অন্যান্য সেটিং

- **Authentication → Sign In / Providers → Email**:
  - **Enable Email provider** = চালু
  - **Confirm email** = চালু রাখুন (তাহলে নতুন অ্যাকাউন্টে কোড যাবে)
  - **Email OTP Expiration** = 600 (১০ মিনিট) যথেষ্ট
  - **Email OTP Length** = 6
- **Authentication → URL Configuration** এ আপনার দুই সাইটের ঠিকানা (README ধাপ ৫) — ইমেইলের লিংকও যেন কাজ করে।

## ধাপ ৫ — পরীক্ষা

1. সাইট খুলুন → **নতুন অ্যাকাউন্ট** → ইমেইলে কোড আসছে কিনা দেখুন (স্প্যামও দেখুন)।
2. কোড না এলে: Supabase → **Logs → Auth** এ SMTP এরর দেখুন। সাধারণ কারণ — ভুল পাসওয়ার্ড (Gmail এ App Password লাগে), ভুল পোর্ট (465 না হলে 587 দিয়ে দেখুন), Sender email আর Username মেলে না।

---

## মোবাইলে SMS কোড সম্পর্কে

SMTP দিয়ে শুধু **ইমেইল** পাঠানো যায়, SMS না। SMS কোডের জন্য আলাদা SMS প্রোভাইডার লাগে — Supabase সরাসরি সমর্থন করে **Twilio, MessageBird, Vonage, Textlocal**। বাংলাদেশি SMS গেটওয়ে (যেমন SSL Wireless, BulkSMSBD) ব্যবহার করতে হলে Supabase এর **Send SMS Hook** দিয়ে আলাদা সংযোগ বানাতে হবে। কোন প্রোভাইডার ব্যবহার করবেন জানালে সেটা যুক্ত করে দেওয়া যাবে।
