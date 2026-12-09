# BENNY ACADEMY

A free, responsive educational web app / installable Progressive Web App (PWA).

## Included features
- Six starter courses: Python, Java, HTML & CSS, Basic Science, Mathematics and English.
- Three short lessons and a three-question quiz in each course.
- Lesson completion tracking, quiz best scores and personal notes.
- Search courses.
- Responsive mobile and desktop layout.
- Offline caching after the first successful load.
- No account, paid API, server or database required.

## Important data note
Progress and notes are saved in the browser's local storage on the current device. They do not automatically sync to another phone or browser. Clearing browser data can remove them. This starter version does not include student accounts, cloud backups, video hosting or an admin dashboard.

## Run locally
1. Extract this ZIP.
2. Open the folder in a code editor.
3. For service-worker/offline testing, serve the folder through a local web server. Opening `index.html` directly still lets the lessons and quizzes work, but install/offline features require HTTPS or localhost.
4. With Python installed, open a terminal in this folder and run:
   `python -m http.server 8000`
5. Open `http://localhost:8000` in your browser.

## Publish free with GitHub Pages
1. Create/sign in to a GitHub account.
2. Create a new public repository named `benny-academy`.
3. Upload all files in this folder to the repository root (not the ZIP itself).
4. Open repository **Settings → Pages**.
5. Under Build and deployment, choose **Deploy from a branch**.
6. Select branch `main` and folder `/ (root)`, then Save.
7. Wait for GitHub Pages to publish. Your site will be available at:
   `https://YOUR-GITHUB-USERNAME.github.io/benny-academy/`
8. Open that HTTPS address on your phone.

## Install on Android
1. Open the published HTTPS website in Chrome.
2. Open Chrome's menu (⋮).
3. Tap **Install app** or **Add to Home screen**.
4. Confirm. BENNY ACADEMY will appear on your home screen and open in an app-like window.

## Install on iPhone
1. Open the HTTPS website in Safari.
2. Tap Share → Add to Home Screen.

## Customize
- Edit course data and lesson text in `app.js` in the `courses` array.
- Change colors, layout and typography in `styles.css`.
- Change app name/description/theme in `manifest.webmanifest` and `index.html`.
- If you change cached files, update the cache name in `sw.js` (for example `benny-academy-v2`) so browsers fetch the new version.

## Android APK
This starter project is a PWA, not a signed APK. It can be installed directly from Chrome on Android without paying a developer fee. If you later need a Play Store APK/AAB, you can wrap the web app with a free tool such as Capacitor and build it using Android Studio. Google Play developer registration has a separate fee.
