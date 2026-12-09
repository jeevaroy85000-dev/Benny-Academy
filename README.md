# BENNY ACADEMY V2

Responsive bilingual (English/Telugu) learning platform with Supabase-backed accounts, courses, PDF uploads, YouTube lessons, online MCQ exams, certificates and a leaderboard.

## Free-tier architecture
- Frontend: static HTML/CSS/JavaScript, hosted on GitHub Pages (free).
- Backend: Supabase Free project (database, authentication and PDF storage; free-tier quotas and inactivity limits apply).
- Student login: email/password and Google OAuth (Google provider setup is required).
- Certificate: generated as a printable browser document. It is not a government/accredited certificate.
- Video classes: add YouTube video URLs; video files are not hosted by this app.

## 1. Create Supabase project
1. Go to https://supabase.com/ and create a free account/project.
2. In Project Settings > API, copy the Project URL and anon/public key.
3. Open `config.js` and replace `YOUR-PROJECT` and `YOUR_SUPABASE_ANON_PUBLIC_KEY`.
4. Do not use the `service_role` key in `config.js` or expose it in the browser.

## 2. Create database and storage
1. In Supabase, open SQL Editor > New query.
2. Paste all of `supabase.sql` and run it.
3. The SQL creates tables, row-level security policies, a PDF storage bucket, a leaderboard view and server-side functions for lesson completion and exam grading. Correct answer keys are stored separately from student-readable questions.

## 3. Create your admin account
1. Deploy the site and sign up using your own email.
2. Confirm your email if Supabase asks.
3. In Supabase SQL Editor, run this query after replacing the email:
   ```sql
   update public.profiles p
   set role = 'admin'
   from auth.users u
   where p.id = u.id
     and u.email = 'YOUR_EMAIL@example.com';
   ```
4. Sign out and sign back in. The Admin panel should appear.
5. Never give your admin login to students.

## 4. Enable Google login (optional but selected)
1. In Google Cloud Console create a project and configure the OAuth consent screen.
2. Create an OAuth Client ID for a Web application.
3. Add the Supabase callback URL shown in Supabase Authentication > Providers > Google to the Google OAuth client's Authorized redirect URIs.
4. Add your deployed website URL to Supabase Authentication > URL Configuration > Site URL and Redirect URLs.
5. Enable Google provider in Supabase Authentication > Providers and enter the Google Client ID and secret.
6. Test Google login on the deployed HTTPS site. Provider setup screens can change; follow the current Supabase and Google console instructions.

## 5. Publish free with GitHub Pages
1. Sign in at https://github.com/ and create a public repository named `benny-academy`.
2. Upload every project file to the repository root: `index.html`, `styles.css`, `app.js`, `config.js`, `manifest.webmanifest`, `sw.js`, `icon.svg`, `supabase.sql`, `README.md`.
3. Open Settings > Pages.
4. Select Deploy from a branch, branch `main`, folder `/ (root)`, then Save.
5. Wait for the published HTTPS address, usually `https://YOUR-USERNAME.github.io/benny-academy/`.
6. In Supabase Authentication > URL Configuration, set the Site URL to that exact website URL and add it to Redirect URLs.

## 6. Install on Android
Open the published HTTPS site in Chrome > menu (⋮) > Install app or Add to Home screen.

## 7. Add learning content
1. Sign in as the admin.
2. Use Admin panel > Add a course.
3. Add lessons, paste a YouTube video link if wanted, and optionally upload a PDF (max 15 MB).
4. Add at least one MCQ question for each course. A passing score is 60%.
5. Students sign in, study lessons, mark lessons complete, and take course exams. A passed exam creates a certificate record and adds 25 points.

## Notes, limitations and safety
- This V2 starter uses Supabase for cloud accounts/content. Free-tier quotas can change; check current Supabase pricing and usage before launch.
- Public PDF bucket means anyone with the PDF URL can read course handouts. Upload only materials you own or are allowed to share; do not upload private student documents.
- Only the admin can upload PDFs and manage course content. Do not expose Supabase service-role keys.
- Email/password signup may require email confirmation. Configure SMTP for production-scale email delivery; Supabase's default email service has limits.
- Google login requires Google Cloud OAuth configuration; the code alone cannot activate Google sign-in.
- Exam score is checked by a database function. This is a starter MCQ exam, not a high-stakes proctoring system.
- Student leaderboard displays profile display names and points to signed-in users. Avoid collecting unnecessary personal data.
- Certificate is a printable completion certificate generated in the browser, not an accredited qualification.
- For privacy, publish a privacy notice and terms before inviting students. If serving minors, obtain appropriate parent/guardian consent and follow applicable privacy rules.
- Offline caching supports the app shell; Supabase login, online exams, video playback and cloud PDF access require internet.
- This project is a web app/PWA that can be installed on Android; it is not a Play Store APK. Play Store publication has separate requirements and possible fees.
